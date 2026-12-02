<?php
/**
 * DOCK 71 CANTÙ - API AUTENTICAZIONE ADMIN (SESSIONE + 2FA TOTP RFC 6238 + CSRF)
 * Usata dal pannello React AdminDashboard per verificare le credenziali lato server.
 */

require_once __DIR__ . '/db.php';

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

dock71StartSecureSession();
$pdo = getDbConnection();

$rawInput = file_get_contents('php://input');
$jsonBody = !empty($rawInput) ? json_decode($rawInput, true) : null;
$body = is_array($jsonBody) ? $jsonBody : $_POST;

$action = (string)($body['action'] ?? $_GET['action'] ?? 'status');

if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'status') {
    $isAuth = dock71IsAdminAuthenticated();
    $step = $isAuth
        ? 'logged_in'
        : (!empty($_SESSION['2fa_step']) && !empty($_SESSION['2fa_pending_user']) ? 'totp' : 'credentials');

    echo json_encode([
        'success'       => true,
        'authenticated' => $isAuth,
        'step'          => $step,
        'user'          => $isAuth ? ($_SESSION['admin_user'] ?? null) : null,
        'csrf_token'    => dock71GetCsrfToken(),
    ]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Metodo non consentito.']);
    exit;
}

$providedCsrf = is_string($body['csrf_token'] ?? null) ? $body['csrf_token'] : null;
dock71RequireCsrf(true, $providedCsrf);

$clientIp = dock71GetClientIp();

if ($action === 'login') {
    if (!dock71CheckRateLimit('admin_login_' . $clientIp, 5, 900)) {
        http_response_code(429);
        echo json_encode(['success' => false, 'error' => 'Troppi tentativi falliti. Riprova tra 15 minuti.']);
        exit;
    }

    $username = trim((string)($body['username'] ?? ''));
    $password = (string)($body['password'] ?? '');

    $account = dock71VerifyAdminPassword($username, $password, $pdo);
    if (!$account) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Credenziali non valide o configurazione admin mancante sul server.']);
        exit;
    }

    if (empty($account['totp_secret']) || $account['totp_secret'] === 'YOUR_TOTP_SECRET_BASE32') {
        http_response_code(503);
        echo json_encode(['success' => false, 'error' => 'Segreto 2FA TOTP non configurato in config.php sul server.']);
        exit;
    }

    session_regenerate_id(true);
    $_SESSION['2fa_step'] = true;
    $_SESSION['2fa_pending_user'] = $account['username'];
    $_SESSION['2fa_totp_secret'] = $account['totp_secret'];
    unset($_SESSION['admin_logged_in'], $_SESSION['admin_user']);

    echo json_encode([
        'success'    => true,
        'step'       => 'totp',
        'csrf_token' => dock71GetCsrfToken(),
    ]);
    exit;
}

if ($action === 'verify_totp') {
    if (!dock71CheckRateLimit('admin_totp_' . $clientIp, 6, 900)) {
        http_response_code(429);
        echo json_encode(['success' => false, 'error' => 'Troppi codici 2FA errati. Riprova tra 15 minuti.']);
        exit;
    }

    if (empty($_SESSION['2fa_step']) || $_SESSION['2fa_step'] !== true || empty($_SESSION['2fa_pending_user']) || empty($_SESSION['2fa_totp_secret'])) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Sessione 2FA non valida. Ripeti il login dalle credenziali.']);
        exit;
    }

    $code = trim((string)($body['totp_code'] ?? ''));
    if (!dock71VerifyTotp((string)$_SESSION['2fa_totp_secret'], $code)) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Codice TOTP 2FA non valido o scaduto.']);
        exit;
    }

    $adminUser = (string)$_SESSION['2fa_pending_user'];
    unset($_SESSION['2fa_pending_user'], $_SESSION['2fa_step'], $_SESSION['2fa_totp_secret']);

    session_regenerate_id(true);
    $_SESSION['admin_logged_in'] = true;
    $_SESSION['admin_user'] = $adminUser;
    $_SESSION['last_activity'] = time();
    $newCsrf = dock71RotateCsrfToken();

    if ($pdo) {
        try {
            $stmt = $pdo->prepare('UPDATE `admin_users` SET `last_login` = NOW() WHERE LOWER(`username`) = :u');
            $stmt->execute([':u' => strtolower($adminUser)]);
        } catch (\Throwable $e) {
            // Opzionale se admin gestito da config.php
        }
    }

    echo json_encode([
        'success'       => true,
        'authenticated' => true,
        'step'          => 'logged_in',
        'user'          => $adminUser,
        'csrf_token'    => $newCsrf,
    ]);
    exit;
}

if ($action === 'logout') {
    dock71DestroySession();
    dock71StartSecureSession();
    echo json_encode([
        'success'       => true,
        'authenticated' => false,
        'step'          => 'credentials',
        'csrf_token'    => dock71GetCsrfToken(),
    ]);
    exit;
}

http_response_code(400);
echo json_encode(['success' => false, 'error' => 'Azione non supportata.']);
