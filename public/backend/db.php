<?php
/**
 * DOCK 71 CANTÙ - DATABASE CONFIGURATION & PDO WRAPPER
 * Legge esclusivamente le credenziali da config.php (fuori Git) o variabili d'ambiente.
 */

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Accesso diretto non consentito.');
}

if (!defined('DOCK71_APP')) {
    define('DOCK71_APP', true);
}

// Carica config.php personalizzato (escluso dai deploy Git in .cpanel.yml)
foreach ([
    __DIR__ . '/config.php',
    dirname(__DIR__) . '/config.php',
    dirname(__DIR__, 2) . '/config.php',
    dirname(__DIR__, 3) . '/config.php',
] as $customConfigPath) {
    if (file_exists($customConfigPath)) {
        require_once $customConfigPath;
        break;
    }
}

// Credenziali Database MySQL (nessuna password hardcoded nel repository)
if (!defined('DB_HOST')) define('DB_HOST', getenv('DB_HOST') ?: 'localhost');
if (!defined('DB_NAME')) define('DB_NAME', getenv('DB_NAME') ?: '');
if (!defined('DB_USER')) define('DB_USER', getenv('DB_USER') ?: '');
if (!defined('DB_PASS')) define('DB_PASS', getenv('DB_PASSWORD') ?: getenv('DB_PASS') ?: '');
if (!defined('DB_CHARSET')) define('DB_CHARSET', 'utf8mb4');

// Configurazione SMTP (nessuna password hardcoded nel repository)
if (!defined('SMTP_HOST')) define('SMTP_HOST', getenv('SMTP_HOST') ?: 'mailserver15.vhosting-it.com');
if (!defined('SMTP_PORT')) define('SMTP_PORT', (int)(getenv('SMTP_PORT') ?: 465));
if (!defined('SMTP_USER')) define('SMTP_USER', getenv('SMTP_USER') ?: 'info@dock71birreria.it');
if (!defined('SMTP_PASS')) define('SMTP_PASS', getenv('SMTP_PASS') ?: '');
if (!defined('SMTP_FROM_EMAIL')) define('SMTP_FROM_EMAIL', getenv('SMTP_FROM_EMAIL') ?: 'info@dock71birreria.it');
if (!defined('SMTP_FROM_NAME')) define('SMTP_FROM_NAME', getenv('SMTP_FROM_NAME') ?: 'Dock 71 Cantù');
if (!defined('COMPANY_NOTIFICATION_EMAIL')) define('COMPANY_NOTIFICATION_EMAIL', getenv('COMPANY_NOTIFICATION_EMAIL') ?: 'info@dock71birreria.it');

// Configurazione Meta Pixel & Conversions API (Server-Side)
if (!defined('META_PIXEL_ID')) define('META_PIXEL_ID', getenv('META_PIXEL_ID') ?: '1091351930345742');
if (!defined('META_CAPI_TOKEN')) define('META_CAPI_TOKEN', getenv('META_CAPI_TOKEN') ?: '');
if (!defined('META_CAPI_TEST_EVENT_CODE')) define('META_CAPI_TEST_EVENT_CODE', getenv('META_CAPI_TEST_EVENT_CODE') ?: '');

if (file_exists(__DIR__ . '/security.php')) {
    require_once __DIR__ . '/security.php';
}

/**
 * Connessione PDO MySQL fail-closed se le credenziali non sono configurate.
 */
function getDbConnection(): ?PDO {
    static $pdo = null;
    if ($pdo === null) {
        if (DB_NAME === '' || DB_USER === '' || DB_PASS === '' || DB_PASS === 'YOUR_DATABASE_PASSWORD_HERE') {
            error_log('Database non configurato: imposta DB_NAME, DB_USER e DB_PASS in config.php.');
            return null;
        }
        $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=' . DB_CHARSET;
        $options = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ];
        try {
            $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        } catch (PDOException $e) {
            error_log('Database connection error: ' . $e->getMessage());
            return null;
        }
    }
    return $pdo;
}

if (file_exists(__DIR__ . '/smtp-mailer.php')) {
    require_once __DIR__ . '/smtp-mailer.php';
}
