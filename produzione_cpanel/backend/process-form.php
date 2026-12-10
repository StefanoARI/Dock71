<?php
/**
 * DOCK 71 CANTÙ - PROCESS FORM & CRM API HANDLER (PHPMailer SMTP & MySQL DATABASE)
 *
 * Sicurezza applicata:
 * - Azioni CRM riservate (list_crm_data, update_booking_status, reply_contact, delete_records, test_smtp)
 *   protette da autenticazione sessione admin + token CSRF.
 * - Form pubblici (contact, booking) protetti da rate limiting, honeypot, sanitizzazione CRLF e limiti lunghezza.
 * - Nessuna esposizione di credenziali o transcript SMTP nei payload pubblici.
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/smtp-mailer.php';
require_once __DIR__ . '/meta-capi-helper.php';

@set_time_limit(60);

dock71StartSecureSession();

function processFormSendSmtp(string $toEmail, string $toName, string $subject, string $htmlBody, string $replyTo = '', ?string &$errorOut = null, ?string &$transportOut = null): bool {
    return sendSmtpEmail($toEmail, $toName, $subject, $htmlBody, $replyTo, $errorOut, $transportOut);
}

function dock71EnsureBookingsMealPeriodColumn(PDO $pdo): bool {
    static $checked = false;
    static $hasColumn = false;
    if ($checked) {
        return $hasColumn;
    }
    $checked = true;
    try {
        $st = $pdo->query("SHOW COLUMNS FROM `bookings` LIKE 'meal_period'");
        if ($st && $st->fetch()) {
            $hasColumn = true;
            return true;
        }
        $pdo->exec("ALTER TABLE `bookings` ADD COLUMN `meal_period` VARCHAR(40) DEFAULT NULL AFTER `booking_date`");
        $hasColumn = true;
        return true;
    } catch (\Exception $e) {
        error_log('bookings.meal_period check/alter skipped: ' . $e->getMessage());
        $hasColumn = false;
        return false;
    }
}

// Lettura sicura eventuale payload JSON (max 128 KB)
$rawInput = file_get_contents('php://input', false, null, 0, 131072);
$jsonBody = !empty($rawInput) ? json_decode($rawInput, true) : null;
$inputData = is_array($jsonBody) ? array_merge($_POST, $jsonBody) : $_POST;

$action = (string)($inputData['action'] ?? $_GET['action'] ?? 'booking');
$isAjax = !empty($inputData['ajax']) || !empty($_GET['ajax']) || is_array($jsonBody) ||
          (isset($_SERVER['HTTP_ACCEPT']) && strpos((string)$_SERVER['HTTP_ACCEPT'], 'application/json') !== false);

$pdo = getDbConnection();

// ============================================================================
// PROTEZIONE ENDPOINT CRM RISERVATI (Richiede Sessione Admin + CSRF su POST)
// ============================================================================
$adminActions = ['list_crm_data', 'update_booking_status', 'reply_contact', 'delete_records', 'test_smtp'];
if (in_array($action, $adminActions, true)) {
    header('Content-Type: application/json; charset=UTF-8');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    dock71RequireAdminAuth(true);

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $providedCsrf = is_string($inputData['csrf_token'] ?? null) ? $inputData['csrf_token'] : null;
        dock71RequireCsrf(true, $providedCsrf);
    }
}

// ============================================================================
// 0. LETTURA DATI DAL DATABASE PER IL GESTIONALE REACT (action = list_crm_data)
// ============================================================================
if ($action === 'list_crm_data') {
    if (!$pdo) {
        echo json_encode(['success' => false, 'error' => 'Database non connesso']);
        exit;
    }
    try {
        $bookings = $pdo->query("SELECT * FROM `bookings` ORDER BY id DESC LIMIT 250")->fetchAll();
        $contacts = $pdo->query("SELECT * FROM `contacts` ORDER BY id DESC LIMIT 250")->fetchAll();
        $consents = $pdo->query("SELECT * FROM `cookie_consent_logs` ORDER BY id DESC LIMIT 250")->fetchAll();
        echo json_encode([
            'success'  => true,
            'bookings' => $bookings,
            'contacts' => $contacts,
            'consents' => $consents,
        ]);
    } catch (\Exception $e) {
        error_log('list_crm_data error: ' . $e->getMessage());
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Errore lettura dati CRM']);
    }
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    if ($isAjax) {
        http_response_code(405);
        header('Content-Type: application/json; charset=UTF-8');
        echo json_encode(['success' => false, 'error' => 'Metodo non consentito']);
        exit;
    }
    header('Location: /');
    exit;
}

// Protezione Honeypot anti-spam
if (!empty($inputData['website_url_hp'])) {
    if ($isAjax) {
        header('Content-Type: application/json; charset=UTF-8');
        echo json_encode(['success' => true]);
        exit;
    }
    header('Location: /');
    exit;
}

$clientIp = dock71GetClientIp();

// ============================================================================
// 1. GESTIONE FORM CONTATTO (PUBBLICO - Rate Limited)
// ============================================================================
if ($action === 'contact') {
    if (!dock71CheckRateLimit('public_contact_' . $clientIp, 10, 600)) {
        if ($isAjax) {
            http_response_code(429);
            header('Content-Type: application/json; charset=UTF-8');
            echo json_encode(['success' => false, 'error' => 'Troppe richieste inviate. Riprova tra qualche minuto.']);
            exit;
        }
        header('Location: /contatti?error=rate_limit');
        exit;
    }

    $name    = dock71Truncate(dock71StripCrlf(strip_tags((string)($inputData['name'] ?? ''))), 120);
    $email   = dock71Truncate(dock71StripCrlf((string)filter_var((string)($inputData['email'] ?? ''), FILTER_SANITIZE_EMAIL)), 160);
    $phone   = dock71Truncate(dock71StripCrlf(strip_tags((string)($inputData['phone'] ?? ''))), 40);
    $subject = dock71Truncate(dock71StripCrlf(strip_tags((string)($inputData['subject'] ?? 'Richiesta Contatto Dock 71'))), 160);
    $message = dock71Truncate(trim(strip_tags((string)($inputData['message'] ?? ''))), 3000);

    if ($name === '' || ($email === '' && $phone === '') || $message === '') {
        if ($isAjax) {
            http_response_code(400);
            header('Content-Type: application/json; charset=UTF-8');
            echo json_encode(['success' => false, 'error' => 'Campi obbligatori mancanti']);
            exit;
        }
        header('Location: /contatti?error=missing_fields');
        exit;
    }

    if (!dock71IsAllowedRecipientEmail($email)) {
        $email = '';
    }

    $insertedId = 0;
    if ($pdo) {
        try {
            $stmt = $pdo->prepare("
                INSERT INTO `contacts` (`name`, `email`, `phone`, `subject`, `message`, `ip_address`, `status`)
                VALUES (:name, :email, :phone, :subject, :message, :ip, 'Nuovo')
            ");
            $stmt->execute([
                ':name'    => $name,
                ':email'   => $email,
                ':phone'   => $phone,
                ':subject' => $subject,
                ':message' => $message,
                ':ip'      => $clientIp,
            ]);
            $insertedId = (int)$pdo->lastInsertId();
        } catch (\Exception $e) {
            error_log('DB Contact Insert Error: ' . $e->getMessage());
        }
    }

    $clientSmtpError = null;
    $adminSmtpError  = null;
    $transportUsed   = null;

    $safeMsgAdmin = nl2br(htmlspecialchars($message, ENT_QUOTES, 'UTF-8'));
    $adminHtml = buildDock71EmailHtml(
        'NUOVO MESSAGGIO DAL SITO',
        '#7B2039',
        "Nuova richiesta contatto da {$name}",
        'Staff Dock 71',
        "<p>È stato appena inviato un nuovo messaggio dal modulo contatti del sito web:</p>
         <div style='padding:14px;background:#FFFFFF;border:1px solid #E8E2D4;border-radius:8px;margin-top:12px;'>{$safeMsgAdmin}</div>",
        [
            'Nome Cliente' => $name,
            'Email'        => $email ?: '-',
            'Telefono'     => $phone ?: '-',
            'Oggetto'      => $subject,
            'Data/Ora'     => date('d/m/Y H:i'),
        ]
    );
    $adminSent = processFormSendSmtp(
        COMPANY_NOTIFICATION_EMAIL,
        'Dock 71 Admin',
        "Nuovo Messaggio da {$name} - Dock 71 Cantù",
        $adminHtml,
        $email ?: COMPANY_NOTIFICATION_EMAIL,
        $adminSmtpError,
        $transportUsed
    );

    $clientSent = false;
    if ($email !== '') {
        $safeMsg = nl2br(htmlspecialchars($message, ENT_QUOTES, 'UTF-8'));
        $clientHtml = buildDock71EmailHtml(
            'MESSAGGIO RICEVUTO',
            '#336859',
            'Abbiamo ricevuto la tua richiesta!',
            $name,
            "<p>Grazie per aver contattato <strong>Dock 71 Cantù</strong>. Il nostro staff ha preso in carico il tuo messaggio e ti risponderà al più presto.</p>
             <div style='padding:14px;background:#FFFFFF;border:1px solid #E8E2D4;border-radius:8px;margin-top:12px;font-style:italic;'>\"{$safeMsg}\"</div>",
            [
                'Oggetto'  => $subject,
                'Telefono' => $phone ?: '-',
                'Email'    => $email,
            ]
        );
        $clientSent = processFormSendSmtp(
            $email,
            $name,
            'Dock 71 Cantù - Riepilogo del tuo messaggio',
            $clientHtml,
            COMPANY_NOTIFICATION_EMAIL,
            $clientSmtpError,
            $transportUsed
        );
    }

    if ($adminSmtpError || $clientSmtpError) {
        error_log('Contact SMTP warning: ' . implode(' | ', array_filter([$adminSmtpError, $clientSmtpError])));
    }

    // Meta Conversions API (Server-Side) - Evento Lead con deduplicazione 1:1
    $metaEventId = preg_replace('/[^a-zA-Z0-9_\-.]/', '', (string)($inputData['meta_event_id'] ?? ''));
    if (!is_string($metaEventId) || $metaEventId === '') {
        $metaEventId = 'lead_ct_' . ($insertedId > 0 ? (string)$insertedId : bin2hex(random_bytes(6)));
    }
    $capiResult = dock71SendMetaCapiEvent([
        'event_name'       => 'Lead',
        'event_id'         => $metaEventId,
        'event_source_url' => (string)($inputData['event_source_url'] ?? 'https://www.dock71birreria.it/contatti'),
        'fbp'              => (string)($inputData['meta_fbp'] ?? ''),
        'fbc'              => (string)($inputData['meta_fbc'] ?? ''),
        'email'            => $email,
        'phone'            => $phone,
        'name'             => $name,
        'custom_data'      => [
            'content_name'     => $subject ?: 'Richiesta Contatto',
            'content_category' => 'contact',
            'status'           => 'submitted',
        ],
    ]);

    if ($isAjax) {
        header('Content-Type: application/json; charset=UTF-8');
        echo json_encode([
            'success'          => true,
            'id'               => $insertedId,
            'client_mail_sent' => $clientSent,
            'admin_mail_sent'  => $adminSent,
            'meta_capi'        => [
                'sent'     => !empty($capiResult['sent']),
                'event_id' => $capiResult['event_id'] ?? $metaEventId,
            ],
        ]);
        exit;
    }

    header('Location: /grazie-contatto');
    exit;
}

// ============================================================================
// 2. GESTIONE FORM PRENOTAZIONE TAVOLO (PUBBLICO - Rate Limited)
// ============================================================================
if ($action === 'booking') {
    if (!dock71CheckRateLimit('public_booking_' . $clientIp, 10, 600)) {
        if ($isAjax) {
            http_response_code(429);
            header('Content-Type: application/json; charset=UTF-8');
            echo json_encode(['success' => false, 'error' => 'Troppe richieste inviate. Riprova tra qualche minuto.']);
            exit;
        }
        header('Location: /prenota?error=rate_limit');
        exit;
    }

    $name        = dock71Truncate(dock71StripCrlf(strip_tags((string)($inputData['name'] ?? ''))), 120);
    $email       = dock71Truncate(dock71StripCrlf((string)filter_var((string)($inputData['email'] ?? ''), FILTER_SANITIZE_EMAIL)), 160);
    $phone       = dock71Truncate(dock71StripCrlf(strip_tags((string)($inputData['phone'] ?? ''))), 40);
    $date        = dock71Truncate(dock71StripCrlf(strip_tags((string)($inputData['booking_date'] ?? $inputData['date'] ?? date('Y-m-d')))), 20);
    $mealPeriod  = dock71Truncate(dock71StripCrlf(strip_tags((string)($inputData['meal_period'] ?? $inputData['mealPeriod'] ?? ''))), 40);
    $timeSlot    = dock71Truncate(dock71StripCrlf(strip_tags((string)($inputData['time_slot'] ?? $inputData['timeSlot'] ?? '20:30'))), 20);
    $guests      = max(1, min(60, (int)($inputData['guests'] ?? 2)));
    $area        = dock71Truncate(dock71StripCrlf(strip_tags((string)($inputData['area'] ?? $inputData['room'] ?? 'Tavolo Standard'))), 80);
    $notes       = dock71Truncate(trim(strip_tags((string)($inputData['notes'] ?? ''))), 1500);
    $rawCode     = dock71StripCrlf(strip_tags((string)($inputData['booking_code'] ?? $inputData['bookingCode'] ?? '')));
    $bookingCode = preg_match('/^[A-Z0-9\-]{4,24}$/', $rawCode) ? $rawCode : ('DK71-' . random_int(1000, 9999));

    if ($name === '' || $phone === '') {
        if ($isAjax) {
            http_response_code(400);
            header('Content-Type: application/json; charset=UTF-8');
            echo json_encode(['success' => false, 'error' => 'Nome e Telefono sono obbligatori']);
            exit;
        }
        header('Location: /prenota?error=missing_fields');
        exit;
    }

    if (!dock71IsAllowedRecipientEmail($email)) {
        $email = '';
    }

    $insertedId = 0;
    if ($pdo) {
        try {
            $hasMealPeriodCol = dock71EnsureBookingsMealPeriodColumn($pdo);
            if ($hasMealPeriodCol) {
                $stmt = $pdo->prepare("
                    INSERT INTO `bookings` (`booking_code`, `name`, `email`, `phone`, `booking_date`, `meal_period`, `time_slot`, `guests`, `room_area`, `notes`, `status`)
                    VALUES (:code, :name, :email, :phone, :bdate, :meal, :slot, :guests, :area, :notes, 'In Attesa')
                ");
                $stmt->execute([
                    ':code'   => $bookingCode,
                    ':name'   => $name,
                    ':email'  => $email,
                    ':phone'  => $phone,
                    ':bdate'  => $date,
                    ':meal'   => $mealPeriod !== '' ? $mealPeriod : null,
                    ':slot'   => $timeSlot,
                    ':guests' => $guests,
                    ':area'   => $area,
                    ':notes'  => $notes,
                ]);
            } else {
                $fallbackNotes = $mealPeriod !== '' ? trim("[Fascia: {$mealPeriod}] {$notes}") : $notes;
                $stmt = $pdo->prepare("
                    INSERT INTO `bookings` (`booking_code`, `name`, `email`, `phone`, `booking_date`, `time_slot`, `guests`, `room_area`, `notes`, `status`)
                    VALUES (:code, :name, :email, :phone, :bdate, :slot, :guests, :area, :notes, 'In Attesa')
                ");
                $stmt->execute([
                    ':code'   => $bookingCode,
                    ':name'   => $name,
                    ':email'  => $email,
                    ':phone'  => $phone,
                    ':bdate'  => $date,
                    ':slot'   => $timeSlot,
                    ':guests' => $guests,
                    ':area'   => $area,
                    ':notes'  => $fallbackNotes,
                ]);
            }
            $insertedId = (int)$pdo->lastInsertId();
        } catch (\Exception $e) {
            error_log('DB Booking Insert Error: ' . $e->getMessage());
        }
    }

    $clientSmtpError = null;
    $adminSmtpError  = null;
    $transportUsed   = null;

    $adminSubjectSuffix = $mealPeriod !== '' ? " • {$mealPeriod}" : '';
    $adminBookingHtml = buildDock71EmailHtml(
        'NUOVA PRENOTAZIONE TAVOLO',
        '#7B2039',
        "Nuova Richiesta Tavolo #{$bookingCode} ({$guests} pax)",
        'Staff Dock 71',
        "<p>È arrivata una nuova richiesta di prenotazione tavolo dal sito web. Accedi al Gestionale CRM per <strong>Confermare</strong> o <strong>Rifiutare</strong> la richiesta con un clic.</p>",
        [
            'Codice Prenotazione' => '#' . $bookingCode,
            'Cliente'             => $name,
            'Telefono / WhatsApp' => $phone,
            'Email Cliente'       => $email ?: 'Non indicata',
            'Servizio / Fascia'   => $mealPeriod ?: 'Non specificata',
            'Data e Orario'       => $date . ' • Ore ' . $timeSlot,
            'Coperti'             => $guests . ' pax',
            'Zona / Sala'         => $area ?: 'Tavolo Standard',
            'Note Cliente'        => $notes ?: '-',
        ]
    );
    $adminSent = processFormSendSmtp(
        COMPANY_NOTIFICATION_EMAIL,
        'Dock 71 Prenotazioni',
        "Nuova Prenotazione [#{$bookingCode}] - {$name} ({$guests} pax - {$date} {$timeSlot}{$adminSubjectSuffix})",
        $adminBookingHtml,
        $email ?: COMPANY_NOTIFICATION_EMAIL,
        $adminSmtpError,
        $transportUsed
    );

    $clientSent = false;
    if ($email !== '') {
        $clientDetails = [
            'Codice Prenotazione' => '#' . $bookingCode,
        ];
        if ($mealPeriod !== '') {
            $clientDetails['Servizio / Fascia'] = $mealPeriod;
        }
        $clientDetails['Data e Orario']       = $date . ' • Ore ' . $timeSlot;
        $clientDetails['Numero Ospiti']       = $guests . ($guests === 1 ? ' Persona' : ' Persone');
        $clientDetails['Recapito Telefonico'] = $phone;
        $clientDetails['Note / Richieste']    = $notes ?: 'Nessuna nota particolare';

        $clientBookingHtml = buildDock71EmailHtml(
            'RICHIESTA PRENOTAZIONE RICEVUTA',
            '#E0A93B',
            "Riepilogo Richiesta Tavolo #{$bookingCode}",
            $name,
            "<p>Grazie per aver scelto <strong>Dock 71 Cantù</strong>! Abbiamo ricevuto la tua richiesta di prenotazione tavolo.</p>
             <p>La tua prenotazione è attualmente <strong>IN ATTESA DI CONFERMA</strong> da parte del nostro staff: riceverai a breve una seconda email di conferma definitiva.</p>",
            $clientDetails
        );
        $clientSent = processFormSendSmtp(
            $email,
            $name,
            "Dock 71 Cantù - Riepilogo Richiesta Prenotazione #{$bookingCode}",
            $clientBookingHtml,
            COMPANY_NOTIFICATION_EMAIL,
            $clientSmtpError,
            $transportUsed
        );
    }

    if ($adminSmtpError || $clientSmtpError) {
        error_log('Booking SMTP warning: ' . implode(' | ', array_filter([$adminSmtpError, $clientSmtpError])));
    }

    // Meta Conversions API (Server-Side) - Evento Lead con deduplicazione 1:1
    $metaEventId = preg_replace('/[^a-zA-Z0-9_\-.]/', '', (string)($inputData['meta_event_id'] ?? ''));
    if (!is_string($metaEventId) || $metaEventId === '') {
        $metaEventId = 'lead_bk_' . strtolower(preg_replace('/[^a-zA-Z0-9\-]/', '', $bookingCode));
    }
    $capiResult = dock71SendMetaCapiEvent([
        'event_name'       => 'Lead',
        'event_id'         => $metaEventId,
        'event_source_url' => (string)($inputData['event_source_url'] ?? 'https://www.dock71birreria.it/prenota'),
        'fbp'              => (string)($inputData['meta_fbp'] ?? ''),
        'fbc'              => (string)($inputData['meta_fbc'] ?? ''),
        'email'            => $email,
        'phone'            => $phone,
        'name'             => $name,
        'custom_data'      => [
            'content_name'     => 'Prenotazione Tavolo',
            'content_category' => 'booking',
            'booking_code'     => $bookingCode,
            'num_guests'       => $guests,
            'status'           => 'submitted',
        ],
    ]);

    if ($isAjax) {
        header('Content-Type: application/json; charset=UTF-8');
        echo json_encode([
            'success'          => true,
            'id'               => $insertedId,
            'booking_code'     => $bookingCode,
            'client_mail_sent' => $clientSent,
            'admin_mail_sent'  => $adminSent,
            'meta_capi'        => [
                'sent'     => !empty($capiResult['sent']),
                'event_id' => $capiResult['event_id'] ?? $metaEventId,
            ],
        ]);
        exit;
    }

    header('Location: /grazie-prenotazione?code=' . urlencode($bookingCode));
    exit;
}

// ============================================================================
// 3. CONFERMA O RIFIUTO PRENOTAZIONE DAL GESTIONALE (RISERVATO ADMIN)
// ============================================================================
if ($action === 'update_booking_status') {
    $bookingId       = (int)($inputData['booking_id'] ?? 0);
    $bookingCode     = dock71Truncate(dock71StripCrlf(strip_tags((string)($inputData['booking_code'] ?? ''))), 30);
    $newStatus       = trim(strip_tags((string)($inputData['new_status'] ?? 'Confermato')));
    $rejectionReason = dock71Truncate(trim(strip_tags((string)($inputData['rejection_reason'] ?? ''))), 1000);

    if (!in_array($newStatus, ['In Attesa', 'Confermato', 'Rifiutato', 'confirmed', 'cancelled'], true)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Stato prenotazione non valido']);
        exit;
    }

    $customerName  = '';
    $customerEmail = '';
    $bookingDate   = '';
    $mealPeriod    = '';
    $timeSlot      = '';
    $guests        = 2;

    if ($pdo) {
        try {
            $dbRow = null;
            if ($bookingId > 0) {
                $st = $pdo->prepare("SELECT * FROM `bookings` WHERE id = :id LIMIT 1");
                $st->execute([':id' => $bookingId]);
                $dbRow = $st->fetch();
            }
            if (!$dbRow && $bookingCode !== '') {
                $st = $pdo->prepare("SELECT * FROM `bookings` WHERE booking_code = :code LIMIT 1");
                $st->execute([':code' => $bookingCode]);
                $dbRow = $st->fetch();
            }

            if (!$dbRow) {
                http_response_code(404);
                echo json_encode(['success' => false, 'error' => 'Prenotazione non trovata']);
                exit;
            }

            $customerName  = (string)$dbRow['name'];
            $customerEmail = (string)($dbRow['email'] ?? '');
            $bookingDate   = (string)$dbRow['booking_date'];
            $mealPeriod    = (string)($dbRow['meal_period'] ?? '');
            $timeSlot      = (string)$dbRow['time_slot'];
            $guests        = (int)$dbRow['guests'];
            $bookingCode   = (string)$dbRow['booking_code'];

            $reasonNote = (($newStatus === 'Rifiutato' || $newStatus === 'cancelled') && $rejectionReason !== '')
                ? "\n[Motivazione Rifiuto: {$rejectionReason}]"
                : '';

            $upd = $pdo->prepare("UPDATE `bookings` SET status = :st, notes = CONCAT(IFNULL(notes,''), :rnote) WHERE id = :id");
            $upd->execute([
                ':st'    => $newStatus,
                ':rnote' => $reasonNote,
                ':id'    => $dbRow['id'],
            ]);
        } catch (\Exception $e) {
            error_log('DB Update Booking Status Error: ' . $e->getMessage());
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Errore aggiornamento prenotazione']);
            exit;
        }
    } else {
        http_response_code(503);
        echo json_encode(['success' => false, 'error' => 'Database non disponibile']);
        exit;
    }

    $mailSent  = false;
    $smtpError = null;
    if (dock71IsAllowedRecipientEmail($customerEmail)) {
        if ($newStatus === 'Confermato' || $newStatus === 'confirmed') {
            $subject = "Prenotazione Confermata #{$bookingCode} - Dock 71 Cantù";
            $bodyHtml = "<p>Siamo felici di comunicarti che la tua richiesta di prenotazione tavolo presso <strong>Dock 71 Cantù</strong> è stata <strong>ACCETTATA E CONFERMATA</strong>!</p>
                         <p>Il tuo tavolo ti aspetta in <strong>Via Milano 71 a Cantù</strong>. Ti chiediamo cortesemente di avvisarci in caso di ritardo superiore ai 15 minuti.</p>";
            $confirmDetails = [
                'Stato Prenotazione'  => 'CONFERMATA',
                'Codice Prenotazione' => '#' . $bookingCode,
            ];
            if ($mealPeriod !== '') {
                $confirmDetails['Servizio / Fascia'] = $mealPeriod;
            }
            $confirmDetails['Data e Orario'] = $bookingDate . ' • Ore ' . $timeSlot;
            $confirmDetails['Numero Ospiti'] = $guests . ($guests === 1 ? ' Persona' : ' Persone');
            $confirmDetails['Indirizzo']     = 'Via Milano 71, 22063 Cantù (CO)';

            $html = buildDock71EmailHtml(
                'PRENOTAZIONE CONFERMATA ✓',
                '#336859',
                'Il tuo tavolo al Dock 71 è confermato!',
                $customerName,
                $bodyHtml,
                $confirmDetails
            );
            $mailSent = processFormSendSmtp($customerEmail, $customerName, $subject, $html, COMPANY_NOTIFICATION_EMAIL, $smtpError);
        } elseif ($newStatus === 'Rifiutato' || $newStatus === 'cancelled') {
            $safeReason = htmlspecialchars(
                $rejectionReason ?: 'Disponibilità tavoli esaurita per la fascia oraria richiesta.',
                ENT_QUOTES,
                'UTF-8'
            );
            $subject = "Aggiornamento Richiesta Prenotazione #{$bookingCode} - Dock 71 Cantù";
            $bodyHtml = "<p>Ti ringraziamo per aver scelto <strong>Dock 71 Cantù</strong>. Purtroppo non ci è possibile confermare la tua richiesta di prenotazione per il seguente motivo:</p>
                         <div style='padding:14px 16px;background:#FEE2E2;border-left:4px solid #7B2039;border-radius:8px;margin:14px 0;color:#7B2039;font-weight:bold;'>{$safeReason}</div>
                         <p>Saremo felici di accoglierti in un'altra fascia oraria o in un'altra serata: puoi contattarci direttamente al <strong>031 4487120</strong>.</p>";
            $rejectDetails = [
                'Codice Richiesta' => '#' . $bookingCode,
            ];
            if ($mealPeriod !== '') {
                $rejectDetails['Servizio / Fascia'] = $mealPeriod;
            }
            $rejectDetails['Data Richiesta'] = $bookingDate . ' • Ore ' . $timeSlot;
            $rejectDetails['Coperti']        = $guests . ($guests === 1 ? ' Persona' : ' Persone');

            $html = buildDock71EmailHtml(
                'PRENOTAZIONE NON DISPONIBILE',
                '#7B2039',
                'Comunicazione sulla tua richiesta di prenotazione',
                $customerName,
                $bodyHtml,
                $rejectDetails
            );
            $mailSent = processFormSendSmtp($customerEmail, $customerName, $subject, $html, COMPANY_NOTIFICATION_EMAIL, $smtpError);
        }
    }

    echo json_encode([
        'success'        => true,
        'status'         => $newStatus,
        'booking_code'   => $bookingCode,
        'email_sent'     => $mailSent,
        'smtp_error'     => $smtpError,
    ]);
    exit;
}

// ============================================================================
// 4. RISPOSTA DIRETTA A UN MESSAGGIO DAL GESTIONALE (RISERVATO ADMIN)
// ============================================================================
if ($action === 'reply_contact') {
    $contactId    = (int)($inputData['contact_id'] ?? 0);
    $replyMessage = dock71Truncate(trim(strip_tags((string)($inputData['reply_message'] ?? ''))), 3000);

    if (!$pdo || $contactId <= 0 || $replyMessage === '') {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Richiesta non valida']);
        exit;
    }

    $customerName  = 'Cliente';
    $customerEmail = '';
    $origMessage   = '';

    try {
        $st = $pdo->prepare("SELECT * FROM `contacts` WHERE id = :id LIMIT 1");
        $st->execute([':id' => $contactId]);
        $row = $st->fetch();
        if (!$row) {
            http_response_code(404);
            echo json_encode(['success' => false, 'error' => 'Contatto non trovato']);
            exit;
        }
        $customerName  = (string)$row['name'];
        $customerEmail = (string)($row['email'] ?? '');
        $origMessage   = (string)($row['message'] ?? '');

        $pdo->prepare("UPDATE `contacts` SET status = 'Risposto' WHERE id = :id")->execute([':id' => $contactId]);
    } catch (\Exception $e) {
        error_log('DB Reply Contact Error: ' . $e->getMessage());
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Errore aggiornamento contatto']);
        exit;
    }

    $mailSent  = false;
    $smtpError = null;
    if (dock71IsAllowedRecipientEmail($customerEmail)) {
        $safeReply = nl2br(htmlspecialchars($replyMessage, ENT_QUOTES, 'UTF-8'));
        $html = buildDock71EmailHtml(
            'RISPOSTA UFFICIALE DOCK 71',
            '#336859',
            'Risposta alla tua richiesta di informazioni',
            $customerName,
            "<div style='padding:16px;background:#FFFFFF;border:1px solid #E8E2D4;border-radius:10px;'>{$safeReply}</div>",
            $origMessage !== '' ? ['Il tuo messaggio originale' => mb_strimwidth($origMessage, 0, 140, '...')] : []
        );
        $mailSent = processFormSendSmtp(
            $customerEmail,
            $customerName,
            'Risposta da Dock 71 Cantù',
            $html,
            COMPANY_NOTIFICATION_EMAIL,
            $smtpError
        );
    }

    echo json_encode([
        'success'    => true,
        'status'     => 'Risposto',
        'email_sent' => $mailSent,
        'smtp_error' => $smtpError,
    ]);
    exit;
}

// ============================================================================
// 5. ELIMINAZIONE SINGOLA O IN MASSA DAL GESTIONALE (RISERVATO ADMIN)
// ============================================================================
if ($action === 'delete_records') {
    $targetTable = (string)($inputData['target_table'] ?? '');
    $ids         = $inputData['ids'] ?? [];
    $codes       = $inputData['codes'] ?? [];

    $allowedTables = [
        'bookings' => 'bookings',
        'contacts' => 'contacts',
        'consents' => 'cookie_consent_logs',
    ];

    $deleted = 0;
    if ($pdo && isset($allowedTables[$targetTable])) {
        $dbTable = $allowedTables[$targetTable];
        try {
            if (!empty($ids) && is_array($ids)) {
                $numIds = array_slice(array_filter(array_map('intval', $ids), static fn($n) => $n > 0), 0, 200);
                if (!empty($numIds)) {
                    $ph = implode(',', array_fill(0, count($numIds), '?'));
                    $st = $pdo->prepare("DELETE FROM `{$dbTable}` WHERE id IN ({$ph})");
                    $st->execute(array_values($numIds));
                    $deleted += $st->rowCount();
                }
            }
            if ($targetTable === 'bookings' && !empty($codes) && is_array($codes)) {
                $cleanCodes = array_slice(array_filter(array_map('strval', $codes), static fn($c) => preg_match('/^[A-Z0-9\-]{4,30}$/', $c) === 1), 0, 200);
                if (!empty($cleanCodes)) {
                    $ph = implode(',', array_fill(0, count($cleanCodes), '?'));
                    $st = $pdo->prepare("DELETE FROM `bookings` WHERE booking_code IN ({$ph})");
                    $st->execute(array_values($cleanCodes));
                    $deleted += $st->rowCount();
                }
            }
        } catch (\Exception $e) {
            error_log('DB Delete Error: ' . $e->getMessage());
        }
    }

    echo json_encode(['success' => true, 'deleted' => $deleted]);
    exit;
}

// ============================================================================
// 6. TEST DIAGNOSTICO SMTP RISERVATO (RISERVATO ADMIN)
// ============================================================================
if ($action === 'test_smtp') {
    $smtpError     = null;
    $transportUsed = null;
    $html = buildDock71EmailHtml(
        'TEST SMTP DIAGNOSTICO',
        '#336859',
        'Verifica invio email PHPMailer SMTP',
        'Staff Dock 71',
        '<p>Questa è un\'email automatica di verifica inviata dal Gestionale Dock 71 per confermare che il server SMTP è operativo.</p>',
        ['Data/Ora Test' => date('d/m/Y H:i:s')]
    );
    $sent = processFormSendSmtp(
        COMPANY_NOTIFICATION_EMAIL,
        'Dock 71 Test SMTP',
        'Test Connessione SMTP PHPMailer - Dock 71 Cantù',
        $html,
        COMPANY_NOTIFICATION_EMAIL,
        $smtpError,
        $transportUsed
    );
    echo json_encode([
        'success'    => $sent,
        'email_sent' => $sent,
        'smtp_error' => $smtpError,
    ]);
    exit;
}

http_response_code(400);
header('Content-Type: application/json; charset=UTF-8');
echo json_encode(['success' => false, 'error' => 'Azione non valida']);
