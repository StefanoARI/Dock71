<?php
/**
 * DOCK 71 CANTÙ - AUTHENTICATED SMTP MAILER CON PHPMAILER
 *
 * Nessuna password hardcoded: usa solo SMTP_PASS da config.php o variabili d'ambiente.
 * Sanitizza tutti gli header e verifica i certificati TLS sugli host remoti.
 */

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Accesso diretto non consentito.');
}

if (!defined('DOCK71_APP')) {
    define('DOCK71_APP', true);
}

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\SMTP;
use PHPMailer\PHPMailer\Exception;

$phpMailerBase = __DIR__ . '/PHPMailer/src';
if (file_exists($phpMailerBase . '/Exception.php')) {
    require_once $phpMailerBase . '/Exception.php';
    require_once $phpMailerBase . '/PHPMailer.php';
    require_once $phpMailerBase . '/SMTP.php';
} elseif (file_exists(__DIR__ . '/vendor/autoload.php')) {
    require_once __DIR__ . '/vendor/autoload.php';
}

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

if (file_exists(__DIR__ . '/security.php')) {
    require_once __DIR__ . '/security.php';
}

if (!defined('SMTP_HOST')) {
    define('SMTP_HOST', getenv('SMTP_HOST') ?: 'mailserver15.vhosting-it.com');
}
if (!defined('SMTP_PORT')) {
    define('SMTP_PORT', (int)(getenv('SMTP_PORT') ?: 465));
}
if (!defined('SMTP_USER')) {
    define('SMTP_USER', getenv('SMTP_USER') ?: 'info@dock71birreria.it');
}
if (!defined('SMTP_PASS')) {
    define('SMTP_PASS', getenv('SMTP_PASS') ?: '');
}
if (!defined('SMTP_FROM_EMAIL')) {
    define('SMTP_FROM_EMAIL', getenv('SMTP_FROM_EMAIL') ?: 'info@dock71birreria.it');
}
if (!defined('SMTP_FROM_NAME')) {
    define('SMTP_FROM_NAME', getenv('SMTP_FROM_NAME') ?: 'Dock 71 Cantù');
}
if (!defined('COMPANY_NOTIFICATION_EMAIL')) {
    define('COMPANY_NOTIFICATION_EMAIL', getenv('COMPANY_NOTIFICATION_EMAIL') ?: 'info@dock71birreria.it');
}

if (!function_exists('sendSmtpEmail')) {
    function sendSmtpEmail(
        string $toEmail,
        string $toName,
        string $subject,
        string $htmlBody,
        string $replyTo = '',
        ?string &$errorOut = null,
        ?string &$transportUsed = null
    ): bool {
        $strip = function_exists('dock71StripCrlf')
            ? 'dock71StripCrlf'
            : static fn(string $v): string => trim(str_replace(["\r", "\n", "\0"], ' ', $v));

        $toEmail = $strip($toEmail);
        $toName  = $strip($toName);
        $subject = $strip($subject);
        $replyTo = $strip($replyTo);

        if ($toEmail === '' || !filter_var($toEmail, FILTER_VALIDATE_EMAIL)) {
            $errorOut = 'Indirizzo email destinatario non valido';
            return false;
        }

        if (SMTP_USER === '' || SMTP_PASS === '' || SMTP_PASS === 'YOUR_SMTP_PASSWORD_HERE') {
            $errorOut = 'Configurazione SMTP non completa sul server';
            error_log('SMTP_PASS non configurato in config.php');
            return false;
        }

        if (!class_exists(PHPMailer::class)) {
            $errorOut = 'Servizio di posta temporaneamente non disponibile';
            error_log('Libreria PHPMailer non trovata in ' . __DIR__ . '/PHPMailer/src');
            return false;
        }

        $replyToEmail = ($replyTo !== '' && filter_var($replyTo, FILTER_VALIDATE_EMAIL))
            ? $replyTo
            : SMTP_FROM_EMAIL;
        $replyToName = ($replyToEmail === SMTP_FROM_EMAIL) ? SMTP_FROM_NAME : '';

        $altBody = trim(strip_tags(str_replace(['<br>', '<br/>', '<br />', '</p>', '</tr>'], "\n", $htmlBody)));

        static $preferredKey = null;

        $attempts = [
            'primary_465'   => ['mode' => 'smtp', 'host' => SMTP_HOST,   'port' => (int)SMTP_PORT, 'secure' => PHPMailer::ENCRYPTION_SMTPS,    'auth' => true,  'autoTls' => true,  'timeout' => 4],
            'primary_587'   => ['mode' => 'smtp', 'host' => SMTP_HOST,   'port' => 587,            'secure' => PHPMailer::ENCRYPTION_STARTTLS, 'auth' => true,  'autoTls' => true,  'timeout' => 4],
            'local_465'     => ['mode' => 'smtp', 'host' => 'localhost', 'port' => 465,            'secure' => PHPMailer::ENCRYPTION_SMTPS,    'auth' => true,  'autoTls' => true,  'timeout' => 3],
            'loopback_465'  => ['mode' => 'smtp', 'host' => '127.0.0.1', 'port' => 465,            'secure' => PHPMailer::ENCRYPTION_SMTPS,    'auth' => true,  'autoTls' => true,  'timeout' => 3],
            'local_587'     => ['mode' => 'smtp', 'host' => 'localhost', 'port' => 587,            'secure' => PHPMailer::ENCRYPTION_STARTTLS, 'auth' => true,  'autoTls' => true,  'timeout' => 3],
            'loopback_587'  => ['mode' => 'smtp', 'host' => '127.0.0.1', 'port' => 587,            'secure' => PHPMailer::ENCRYPTION_STARTTLS, 'auth' => true,  'autoTls' => true,  'timeout' => 3],
            'local_25'      => ['mode' => 'smtp', 'host' => 'localhost', 'port' => 25,             'secure' => '',                             'auth' => false, 'autoTls' => false, 'timeout' => 4],
            'local_sendmail'=> ['mode' => 'sendmail', 'host' => 'local-sendmail', 'port' => 0,     'secure' => '',                             'auth' => false, 'autoTls' => false, 'timeout' => 5],
        ];

        if ($preferredKey !== null && isset($attempts[$preferredKey])) {
            $first = [$preferredKey => $attempts[$preferredKey]];
            unset($attempts[$preferredKey]);
            $attempts = $first + $attempts;
        }

        foreach ($attempts as $key => $cfg) {
            $mail = new PHPMailer(true);
            $debugTranscript = [];

            try {
                if ($cfg['mode'] === 'smtp') {
                    $mail->isSMTP();
                    $mail->Host       = $cfg['host'];
                    $mail->Port       = $cfg['port'];
                    $mail->SMTPAuth   = $cfg['auth'];
                    if ($cfg['auth']) {
                        $mail->Username = SMTP_USER;
                        $mail->Password = SMTP_PASS;
                    }
                    $mail->SMTPSecure  = $cfg['secure'];
                    $mail->SMTPAutoTLS = $cfg['autoTls'];
                    $mail->Timeout     = $cfg['timeout'];
                    $mail->SMTPDebug   = SMTP::DEBUG_CONNECTION;
                    $mail->Debugoutput = static function ($str) use (&$debugTranscript): void {
                        $line = trim((string)$str);
                        if ($line !== '') {
                            $debugTranscript[] = $line;
                        }
                    };

                    // Verifica TLS rigorosa sugli host remoti; tollera certificato locale solo su loopback
                    $isLoopback = in_array($cfg['host'], ['localhost', '127.0.0.1'], true);
                    $mail->SMTPOptions = [
                        'ssl' => [
                            'verify_peer'       => !$isLoopback,
                            'verify_peer_name'  => !$isLoopback,
                            'allow_self_signed' => $isLoopback,
                        ],
                    ];
                } else {
                    $mail->isSendmail();
                }

                $mail->Sender = SMTP_FROM_EMAIL;
                $mail->setFrom(SMTP_FROM_EMAIL, SMTP_FROM_NAME);
                $mail->addAddress($toEmail, $toName !== '' ? $toName : $toEmail);
                $mail->addReplyTo($replyToEmail, $replyToName);

                $mail->isHTML(true);
                $mail->CharSet  = PHPMailer::CHARSET_UTF8;
                $mail->Encoding = PHPMailer::ENCODING_BASE64;
                $mail->Subject  = $subject;
                $mail->Body     = $htmlBody;
                $mail->AltBody  = $altBody;

                if ($mail->send()) {
                    $preferredKey = $key;
                    $transportUsed = 'smtp';
                    $errorOut = null;
                    return true;
                }
            } catch (Exception $e) {
                $msg = $mail->ErrorInfo ?: $e->getMessage();
                $tail = !empty($debugTranscript) ? ' [' . implode(' | ', array_slice($debugTranscript, -3)) . ']' : '';
                error_log("Errore invio PHPMailer ({$cfg['host']}:{$cfg['port']} => {$msg}{$tail})");

                $fullDiag = $msg . ' ' . $tail;
                if ($cfg['auth'] && (stripos($fullDiag, '535') !== false || stripos($fullDiag, 'Incorrect authentication') !== false || stripos($fullDiag, 'Could not authenticate') !== false)) {
                    $errorOut = 'Autenticazione SMTP non riuscita';
                    return false;
                }
            } catch (\Throwable $t) {
                error_log("Errore critico PHPMailer ({$cfg['host']}:{$cfg['port']} => " . $t->getMessage() . ')');
            }
        }

        $errorOut = 'Invio email SMTP non riuscito';
        return false;
    }
}

if (!function_exists('sendDock71SmtpEmail')) {
    function sendDock71SmtpEmail(string $toEmail, string $toName, string $subject, string $htmlBody, string $replyTo = '', ?string &$errorOut = null): bool {
        return sendSmtpEmail($toEmail, $toName, $subject, $htmlBody, $replyTo, $errorOut);
    }
}

if (!function_exists('buildDock71EmailHtml')) {
    function buildDock71EmailHtml(string $badgeText, string $badgeColor, string $headline, string $customerName, string $bodyHtml, array $details = []): string {
        $safeBadgeColor = preg_match('/^#[0-9a-fA-F]{3,8}$/', $badgeColor) ? $badgeColor : '#7B2039';
        $rowsHtml = '';
        foreach ($details as $label => $val) {
            if ($val === '' || $val === null) {
                continue;
            }
            $safeLabel = htmlspecialchars((string)$label, ENT_QUOTES, 'UTF-8');
            $safeVal   = htmlspecialchars((string)$val, ENT_QUOTES, 'UTF-8');
            $rowsHtml .= "
            <tr>
                <td style='padding:10px 14px;border-bottom:1px solid #E8E2D4;font-size:12px;color:#7A7265;font-weight:bold;text-transform:uppercase;'>{$safeLabel}</td>
                <td style='padding:10px 14px;border-bottom:1px solid #E8E2D4;font-size:13px;color:#1D1C13;font-weight:bold;text-align:right;'>{$safeVal}</td>
            </tr>";
        }

        $detailsTable = !empty($rowsHtml) ? "
        <table width='100%' cellpadding='0' cellspacing='0' style='background:#FAF7F2;border:1px solid #E8E2D4;border-radius:10px;margin:18px 0;overflow:hidden;'>
            {$rowsHtml}
        </table>" : '';

        $safeName     = htmlspecialchars($customerName ?: 'Cliente', ENT_QUOTES, 'UTF-8');
        $safeHeadline = htmlspecialchars($headline, ENT_QUOTES, 'UTF-8');
        $safeBadge    = htmlspecialchars($badgeText, ENT_QUOTES, 'UTF-8');

        return "<!DOCTYPE html>
<html lang='it'>
<head><meta charset='UTF-8'></head>
<body style='margin:0;padding:24px;background-color:#FAF7F2;font-family:Arial,Helvetica,sans-serif;color:#1D1C13;'>
    <div style='max-width:600px;margin:0 auto;background-color:#FFF9EB;border:3px solid #7B2039;border-radius:16px;overflow:hidden;box-shadow:0 8px 24px rgba(29,28,19,0.12);'>
        <div style='background-color:#7B2039;padding:22px 24px;text-align:center;border-bottom:4px solid #E0A93B;'>
            <div style='display:inline-block;padding:5px 14px;background-color:{$safeBadgeColor};color:#FFFFFF;border-radius:20px;font-size:11px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;margin-bottom:8px;'>
                {$safeBadge}
            </div>
            <h1 style='margin:0;color:#FFF9EB;font-size:22px;text-transform:uppercase;letter-spacing:0.5px;'>DOCK 71 • BIRRERIA &amp; PUB INDUSTRIAL</h1>
            <p style='margin:4px 0 0;color:#E0A93B;font-size:12px;font-weight:bold;'>Via Milano 71, 22063 Cantù (CO) • Griglia, Malto e Farina</p>
        </div>
        <div style='padding:26px 24px;'>
            <h2 style='margin-top:0;color:#7B2039;font-size:19px;'>{$safeHeadline}</h2>
            <p style='font-size:14px;line-height:1.6;color:#1D1C13;'>Ciao <strong>{$safeName}</strong>,</p>
            <div style='font-size:14px;line-height:1.6;color:#554245;'>{$bodyHtml}</div>
            {$detailsTable}
            <p style='font-size:12px;color:#7A7265;margin-top:22px;line-height:1.5;'>Per qualsiasi necessità puoi contattarci telefonicamente al <strong>+39 031 712063</strong> oppure rispondere direttamente a questa email (<a href='mailto:info@dock71birreria.it' style='color:#7B2039;font-weight:bold;'>info@dock71birreria.it</a>).</p>
        </div>
        <div style='background-color:#F3EDDF;padding:14px 24px;text-align:center;border-top:1px solid #E8E2D4;font-size:11px;color:#7A7265;'>
            © " . date('Y') . " Dock 71 Cantù • Via Milano 71, 22063 Cantù (CO)
        </div>
    </div>
</body>
</html>";
    }
}
