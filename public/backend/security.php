<?php
/**
 * DOCK 71 CANTÙ - MODULO DI SICUREZZA CENTRALIZZATO
 *
 * Fornisce:
 * - Protezione accesso diretto ai file interni
 * - Sessioni sicure (HttpOnly, SameSite=Lax, Secure su HTTPS, timeout inattività)
 * - Protezione CSRF con token crittografici e verifica constant-time
 * - Rate limiting file-based per prevenire brute-force e spam
 * - Verifica credenziali admin (password_verify) e 2FA TOTP RFC 6238 reale
 * - Sanitizzazione input (CRLF / Email Header Injection, CSV Formula Injection)
 */

if (!defined('DOCK71_APP')) {
    http_response_code(403);
    exit('Accesso diretto non consentito.');
}

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Accesso diretto non consentito.');
}

/**
 * Determina se la richiesta corrente avviene su HTTPS (inclusi proxy/LiteSpeed).
 */
function dock71IsHttps(): bool {
    if (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off') {
        return true;
    }
    if ((int)($_SERVER['SERVER_PORT'] ?? 0) === 443) {
        return true;
    }
    $proto = strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? ''));
    return $proto === 'https';
}

/**
 * Restituisce l'indirizzo IP del client (REMOTE_ADDR affidabile).
 */
function dock71GetClientIp(): string {
    $ip = trim((string)($_SERVER['REMOTE_ADDR'] ?? '127.0.0.1'));
    return filter_var($ip, FILTER_VALIDATE_IP) ? $ip : '127.0.0.1';
}

/**
 * Avvia la sessione PHP con parametri cookie protetti e gestisce il token CSRF.
 */
function dock71StartSecureSession(): void {
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    @ini_set('session.use_strict_mode', '1');
    @ini_set('session.use_only_cookies', '1');
    @ini_set('session.cookie_httponly', '1');

    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'secure'   => dock71IsHttps(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);

    session_start();

    if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }

    // Timeout di inattività sessione amministratore (30 minuti)
    if (!empty($_SESSION['admin_logged_in']) && $_SESSION['admin_logged_in'] === true) {
        $lastActivity = (int)($_SESSION['last_activity'] ?? 0);
        if ($lastActivity > 0 && (time() - $lastActivity) > 1800) {
            dock71DestroySession();
            session_start();
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
            return;
        }
        $_SESSION['last_activity'] = time();
    }
}

/**
 * Distrugge completamente la sessione corrente e invalida il cookie.
 */
function dock71DestroySession(): void {
    if (session_status() !== PHP_SESSION_ACTIVE) {
        return;
    }
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires'  => time() - 42000,
            'path'     => $params['path'] ?? '/',
            'domain'   => $params['domain'] ?? '',
            'secure'   => (bool)($params['secure'] ?? dock71IsHttps()),
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
    }
    session_destroy();
}

/**
 * Restituisce il token CSRF corrente della sessione.
 */
function dock71GetCsrfToken(): string {
    dock71StartSecureSession();
    return (string)($_SESSION['csrf_token'] ?? '');
}

/**
 * Rigenera il token CSRF (da chiamare dopo il completamento del login).
 */
function dock71RotateCsrfToken(): string {
    dock71StartSecureSession();
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    return $_SESSION['csrf_token'];
}

/**
 * Verifica il token CSRF inviato via header X-CSRF-Token oppure campo POST csrf_token.
 */
function dock71VerifyCsrf(?string $provided = null): bool {
    dock71StartSecureSession();
    $sessionToken = (string)($_SESSION['csrf_token'] ?? '');
    if ($sessionToken === '') {
        return false;
    }

    $token = $provided
        ?? ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null)
        ?? ($_POST['csrf_token'] ?? null);

    if (!is_string($token) || $token === '') {
        return false;
    }

    return hash_equals($sessionToken, trim($token));
}

/**
 * Richiede un token CSRF valido, terminando con 403 se mancante o invalido.
 */
function dock71RequireCsrf(bool $jsonResponse = true, ?string $provided = null): void {
    if (!dock71VerifyCsrf($provided)) {
        http_response_code(403);
        if ($jsonResponse) {
            header('Content-Type: application/json; charset=UTF-8');
            echo json_encode(['success' => false, 'error' => 'Token CSRF non valido o scaduto. Ricarica la pagina.']);
        } else {
            echo 'Violazione CSRF rilevata. Ricarica la pagina e riprova.';
        }
        exit;
    }
}

/**
 * Verifica se la sessione corrente è autenticata come amministratore.
 */
function dock71IsAdminAuthenticated(): bool {
    dock71StartSecureSession();
    return !empty($_SESSION['admin_logged_in']) && $_SESSION['admin_logged_in'] === true;
}

/**
 * Blocca le richieste non autenticate alle API/pagine riservate.
 */
function dock71RequireAdminAuth(bool $jsonResponse = true): void {
    if (!dock71IsAdminAuthenticated()) {
        http_response_code(401);
        if ($jsonResponse) {
            header('Content-Type: application/json; charset=UTF-8');
            echo json_encode(['success' => false, 'error' => 'Autenticazione amministratore richiesta.']);
        } else {
            header('Location: /backend/login-segreto-custom.php');
        }
        exit;
    }
}

/**
 * Rate limiter leggero su filesystem temporaneo (con lock esclusivo).
 * Restituisce true se la richiesta è consentita, false se il limite è stato superato.
 */
function dock71CheckRateLimit(string $bucket, int $maxAttempts, int $windowSeconds): bool {
    $dir = rtrim(sys_get_temp_dir(), '/\\') . DIRECTORY_SEPARATOR . 'dock71_rl';
    if (!is_dir($dir)) {
        @mkdir($dir, 0700, true);
    }
    if (!is_dir($dir)) {
        return true;
    }

    $file = $dir . DIRECTORY_SEPARATOR . hash('sha256', $bucket) . '.json';
    $now = time();

    $fp = @fopen($file, 'c+');
    if (!$fp) {
        return true;
    }

    $allowed = true;
    if (flock($fp, LOCK_EX)) {
        $raw = stream_get_contents($fp);
        $timestamps = json_decode($raw ?: '[]', true);
        if (!is_array($timestamps)) {
            $timestamps = [];
        }

        $timestamps = array_values(array_filter(
            $timestamps,
            static fn($ts): bool => is_int($ts) && ($now - $ts) < $windowSeconds
        ));

        if (count($timestamps) >= $maxAttempts) {
            $allowed = false;
        } else {
            $timestamps[] = $now;
            ftruncate($fp, 0);
            rewind($fp);
            fwrite($fp, json_encode($timestamps));
            fflush($fp);
        }

        flock($fp, LOCK_UN);
    }
    fclose($fp);

    return $allowed;
}

/**
 * Rimuove caratteri di controllo e CR/LF per prevenire Email Header Injection.
 */
function dock71StripCrlf(string $value): string {
    return trim(str_replace(["\r", "\n", "\0"], ' ', $value));
}

/**
 * Limita la lunghezza massima di una stringa in ingresso in modo sicuro per UTF-8.
 */
function dock71Truncate(string $value, int $maxLength): string {
    if ($maxLength <= 0) {
        return '';
    }
    return mb_substr($value, 0, $maxLength, 'UTF-8');
}

/**
 * Verifica che un'email sia sintatticamente valida e non appartenga a domini interni usati come placeholder.
 */
function dock71IsAllowedRecipientEmail(string $email): bool {
    $clean = dock71StripCrlf($email);
    if ($clean === '' || !filter_var($clean, FILTER_VALIDATE_EMAIL)) {
        return false;
    }
    $lower = strtolower($clean);
    if (in_array($lower, ['info@dock71.it', 'info@dock71birreria.it'], true) || preg_match('/@dock71\.it$/i', $lower)) {
        return false;
    }
    return true;
}

/**
 * Previene CSV Formula Injection (DDE / Excel / Calc) prefissando con apice singolo.
 */
function dock71SanitizeCsvCell($value): string {
    $str = (string)($value ?? '');
    if ($str !== '' && preg_match('/^[=+\-@\t\r]/', $str)) {
        return "'" . $str;
    }
    return $str;
}

/**
 * Decodifica una stringa Base32 (RFC 4648) per il segreto TOTP.
 */
function dock71Base32Decode(string $secret): string {
    $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    $clean = strtoupper(preg_replace('/[^A-Z2-7]/i', '', $secret) ?? '');
    if ($clean === '') {
        return '';
    }

    $binary = '';
    $len = strlen($clean);
    for ($i = 0; $i < $len; $i++) {
        $pos = strpos($alphabet, $clean[$i]);
        if ($pos === false) {
            return '';
        }
        $binary .= str_pad(decbin($pos), 5, '0', STR_PAD_LEFT);
    }

    $out = '';
    foreach (str_split($binary, 8) as $byteBits) {
        if (strlen($byteBits) === 8) {
            $out .= chr(bindec($byteBits));
        }
    }
    return $out;
}

/**
 * Calcola il codice TOTP a 6 cifre (RFC 6238, SHA1, periodo 30s) per uno specifico time slice.
 */
function dock71GenerateTotpCode(string $base32Secret, int $timeSlice): string {
    $secretKey = dock71Base32Decode($base32Secret);
    if ($secretKey === '') {
        return '';
    }

    $timeBytes = pack('N*', 0) . pack('N*', $timeSlice);
    $hash = hash_hmac('sha1', $timeBytes, $secretKey, true);
    $offset = ord(substr($hash, -1)) & 0x0F;
    $truncated = substr($hash, $offset, 4);
    $value = unpack('N', $truncated)[1] & 0x7FFFFFFF;
    return str_pad((string)($value % 1000000), 6, '0', STR_PAD_LEFT);
}

/**
 * Verifica un codice TOTP a 6 cifre con finestra di tolleranza (±30s) e protezione anti-replay.
 */
function dock71VerifyTotp(string $base32Secret, string $code, int $window = 1): bool {
    $cleanCode = trim($code);
    if (!preg_match('/^[0-9]{6}$/', $cleanCode)) {
        return false;
    }

    $secretKey = dock71Base32Decode($base32Secret);
    if (strlen($secretKey) < 10) {
        return false;
    }

    $currentSlice = (int)floor(time() / 30);
    $lastUsedSlice = (int)($_SESSION['totp_last_used_slice'] ?? 0);

    for ($offset = -$window; $offset <= $window; $offset++) {
        $slice = $currentSlice + $offset;
        if ($slice <= $lastUsedSlice) {
            continue;
        }
        $expected = dock71GenerateTotpCode($base32Secret, $slice);
        if ($expected !== '' && hash_equals($expected, $cleanCode)) {
            $_SESSION['totp_last_used_slice'] = $slice;
            return true;
        }
    }

    return false;
}

/**
 * Risolve l'account amministratore da config.php / env o dalla tabella MySQL `admin_users`.
 * Restituisce null se non trovato o se le credenziali non sono state configurate.
 */
function dock71ResolveAdminAccount(string $username, ?PDO $pdo = null): ?array {
    $cleanUser = strtolower(trim($username));
    if ($cleanUser === '') {
        return null;
    }

    $cfgUser = defined('ADMIN_DEFAULT_USER') ? strtolower(trim((string)ADMIN_DEFAULT_USER)) : strtolower(trim((string)(getenv('ADMIN_USER') ?: '')));
    $cfgHash = defined('ADMIN_DEFAULT_PASS_HASH') ? trim((string)ADMIN_DEFAULT_PASS_HASH) : trim((string)(getenv('ADMIN_PASS_HASH') ?: ''));
    $cfgTotp = defined('ADMIN_TOTP_SECRET') ? trim((string)ADMIN_TOTP_SECRET) : trim((string)(getenv('ADMIN_TOTP_SECRET') ?: ''));

    if ($cfgUser !== '' && $cfgHash !== '' && $cfgHash !== 'YOUR_BCRYPT_HASH_HERE' && hash_equals($cfgUser, $cleanUser)) {
        return [
            'username'      => $cfgUser,
            'password_hash' => $cfgHash,
            'totp_secret'   => $cfgTotp,
            'source'        => 'config',
        ];
    }

    if ($pdo instanceof PDO) {
        try {
            $stmt = $pdo->prepare('SELECT `username`, `password_hash`, `totp_secret`, `is_2fa_enabled` FROM `admin_users` WHERE LOWER(`username`) = :u LIMIT 1');
            $stmt->execute([':u' => $cleanUser]);
            $row = $stmt->fetch();
            if ($row && !empty($row['password_hash'])) {
                return [
                    'username'      => strtolower(trim((string)$row['username'])),
                    'password_hash' => (string)$row['password_hash'],
                    'totp_secret'   => (string)($row['totp_secret'] ?? $cfgTotp),
                    'source'        => 'db',
                ];
            }
        } catch (\Throwable $e) {
            error_log('Admin user lookup error: ' . $e->getMessage());
        }
    }

    return null;
}

/**
 * Verifica email/username e password amministratore con password_verify (fail-closed).
 */
function dock71VerifyAdminPassword(string $username, string $password, ?PDO $pdo = null): ?array {
    if ($password === '') {
        return null;
    }
    $account = dock71ResolveAdminAccount($username, $pdo);
    if (!$account) {
        // Previene timing oracle eseguendo un password_verify fittizio
        password_verify($password, '$2y$12$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ01234');
        return null;
    }
    if (!password_verify($password, $account['password_hash'])) {
        return null;
    }
    return $account;
}
