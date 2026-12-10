<?php
/**
 * DOCK 71 CANTÙ - CONFIGURAZIONE ESEMPIO (TEMPLATE GITHUB)
 *
 * Copia questo file come `config.php` nella root di `public_html/` (o nella directory padre `/home/<utente>/config.php`)
 * sul server di produzione cPanel (escluso dai deploy Git) e inserisci le tue credenziali reali.
 * Questo file NON contiene password o segreti reali.
 */

// Database Host
define('DB_HOST', 'localhost');

// Database Name
define('DB_NAME', 'dock71b1_birreria');

// Database Username
define('DB_USER', 'dock71b1_birra');

// Database Password (RUOTARE SEMPRE SU CPANEL)
define('DB_PASS', 'YOUR_DATABASE_PASSWORD_HERE');

define('DB_CHARSET', 'utf8mb4');

// Configurazione SMTP per invio email
define('SMTP_HOST', 'mailserver15.vhosting-it.com');
define('SMTP_PORT', 465);
define('SMTP_USER', 'info@dock71birreria.it');
define('SMTP_PASS', 'YOUR_SMTP_PASSWORD_HERE');
define('SMTP_FROM_EMAIL', 'info@dock71birreria.it');
define('SMTP_FROM_NAME', 'Dock 71 Cantù');
define('COMPANY_NOTIFICATION_EMAIL', 'info@dock71birreria.it');

// Credenziali Admin e 2FA TOTP RFC-6238
// Genera l'hash bcrypt sul server con: php -r "echo password_hash('LA_TUA_NUOVA_PASSWORD', PASSWORD_BCRYPT);"
define('ADMIN_DEFAULT_USER', 'YOUR_ADMIN_EMAIL_HERE');
define('ADMIN_DEFAULT_PASS_HASH', 'YOUR_BCRYPT_HASH_HERE');
define('ADMIN_TOTP_SECRET', 'YOUR_TOTP_SECRET_BASE32');

// Meta Pixel & Conversions API (Server-Side)
define('META_PIXEL_ID', '1091351930345742');
define('META_CAPI_TOKEN', 'YOUR_META_CAPI_ACCESS_TOKEN_HERE');
define('META_CAPI_TEST_EVENT_CODE', '');
