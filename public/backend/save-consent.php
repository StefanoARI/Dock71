<?php
/**
 * DOCK 71 CANTÙ - SAVE CONSENT SCRIPT (GDPR PROOF OF CONSENT)
 * Ricezione e salvataggio sicuro in PDO con prepared statements, rate limiting e anonimizzazione IP.
 */

header('Content-Type: application/json; charset=UTF-8');

require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$rawIp = dock71GetClientIp();
if (!dock71CheckRateLimit('consent_' . $rawIp, 30, 600)) {
    http_response_code(429);
    echo json_encode(['error' => 'Too many requests']);
    exit;
}

$rawInput = file_get_contents('php://input', false, null, 0, 8192);
$data = json_decode((string)$rawInput, true);

if (!is_array($data) || !isset($data['consents_given']) || !is_array($data['consents_given'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid consent payload']);
    exit;
}

$consentId = !empty($data['consent_id'])
    ? substr((string)preg_replace('/[^a-zA-Z0-9_\-]/', '', (string)$data['consent_id']), 0, 64)
    : bin2hex(random_bytes(16));
if ($consentId === '') {
    $consentId = bin2hex(random_bytes(16));
}

// Anonimizzazione Indirizzo IP (ultimo ottetto IPv4 o hextet IPv6)
$anonymizedIp = $rawIp;
if (filter_var($rawIp, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) {
    $parts = explode('.', $rawIp);
    if (count($parts) === 4) {
        $parts[3] = '0';
        $anonymizedIp = implode('.', $parts);
    }
} elseif (filter_var($rawIp, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6)) {
    $parts = explode(':', $rawIp);
    if (count($parts) > 2) {
        $anonymizedIp = $parts[0] . ':' . $parts[1] . ':*:*';
    }
}

$allowedSources = ['Cookie Banner', 'Form Prenotazione', 'Form Contatti'];
$sourceRaw = isset($data['source']) && is_string($data['source']) ? trim($data['source']) : '';
$source = in_array($sourceRaw, $allowedSources, true) ? $sourceRaw : 'Cookie Banner';

$purposes = [];
if (isset($data['purposes']) && is_array($data['purposes'])) {
    foreach (array_slice($data['purposes'], 0, 8) as $p) {
        if (is_string($p)) {
            $cleanP = substr(trim($p), 0, 60);
            if ($cleanP !== '') {
                $purposes[] = $cleanP;
            }
        }
    }
}

$sanitizedConsents = [
    'necessary' => (bool)($data['consents_given']['necessary'] ?? true),
    'analytics' => (bool)($data['consents_given']['analytics'] ?? false),
    'marketing' => (bool)($data['consents_given']['marketing'] ?? false),
    'source'    => $source,
    ...(!empty($purposes) ? ['purposes' => $purposes] : []),
];

$userAgent = substr((string)($_SERVER['HTTP_USER_AGENT'] ?? 'Unknown'), 0, 500);
$consentsJson = json_encode($sanitizedConsents, JSON_UNESCAPED_UNICODE);

try {
    $pdo = getDbConnection();
    if (!$pdo) {
        http_response_code(503);
        echo json_encode(['error' => 'Database unavailable']);
        exit;
    }

    $stmt = $pdo->prepare("
        INSERT INTO `cookie_consent_logs` (`consent_id`, `ip_address`, `consents_given`, `user_agent`)
        VALUES (:cid, :ip, :consents, :ua)
        ON DUPLICATE KEY UPDATE `consents_given` = VALUES(`consents_given`), `timestamp` = CURRENT_TIMESTAMP
    ");

    $stmt->execute([
        ':cid'      => $consentId,
        ':ip'       => $anonymizedIp,
        ':consents' => $consentsJson,
        ':ua'       => $userAgent,
    ]);

    setcookie('dock71_cid', $consentId, [
        'expires'  => time() + (365 * 24 * 60 * 60),
        'path'     => '/',
        'secure'   => dock71IsHttps(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);

    echo json_encode([
        'success'    => true,
        'consent_id' => $consentId,
        'message'    => 'Proof of consent registered successfully',
    ]);
} catch (Exception $e) {
    error_log('Error saving consent log: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Database operation failed']);
}
