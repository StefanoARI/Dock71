<?php
/**
 * DOCK 71 CANTÙ - ENDPOINT PUBBLICO RELAY META CONVERSIONS API (SERVER-SIDE)
 *
 * Riceve eventi browser (PageView, Contact, FindLocation, ViewContent) con lo stesso
 * event_id del Meta Pixel per garantire la deduplicazione 1:1 lato server.
 */

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/meta-capi-helper.php';

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Metodo non consentito.']);
    exit;
}

// Verifica Same-Origin se Origin o Referer sono presenti
$expectedHost = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
$expectedHostNoPort = explode(':', $expectedHost)[0];
$originHeader = trim((string)($_SERVER['HTTP_ORIGIN'] ?? ''));
$refererHeader = trim((string)($_SERVER['HTTP_REFERER'] ?? ''));
$sourceCheckUrl = $originHeader !== '' ? $originHeader : $refererHeader;
if ($sourceCheckUrl !== '' && $expectedHostNoPort !== '') {
    $parsedHost = strtolower((string)(parse_url($sourceCheckUrl, PHP_URL_HOST) ?? ''));
    if ($parsedHost !== '' && $parsedHost !== $expectedHostNoPort) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'Origine richiesta non autorizzata.']);
        exit;
    }
}

$clientIp = function_exists('dock71GetClientIp') ? dock71GetClientIp() : '127.0.0.1';
if (function_exists('dock71CheckRateLimit') && !dock71CheckRateLimit('meta_capi_' . $clientIp, 90, 60)) {
    http_response_code(429);
    echo json_encode(['success' => false, 'error' => 'Troppe richieste.']);
    exit;
}

$rawInput = file_get_contents('php://input', false, null, 0, 32768);
$input = !empty($rawInput) ? json_decode($rawInput, true) : null;
if (!is_array($input)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Payload JSON non valido.']);
    exit;
}

$allowedEvents = ['PageView', 'Contact', 'FindLocation', 'ViewContent'];
$eventName = preg_replace('/[^a-zA-Z0-9_]/', '', (string)($input['eventName'] ?? ''));
if (!is_string($eventName) || !in_array($eventName, $allowedEvents, true)) {
    http_response_code(422);
    echo json_encode(['success' => false, 'error' => 'Evento non consentito.']);
    exit;
}

$eventId = preg_replace('/[^a-zA-Z0-9_\-.]/', '', (string)($input['eventId'] ?? ''));
if (!is_string($eventId) || $eventId === '') {
    http_response_code(422);
    echo json_encode(['success' => false, 'error' => 'eventId mancante.']);
    exit;
}

$customData = [];
if (!empty($input['customData']) && is_array($input['customData'])) {
    foreach ($input['customData'] as $k => $v) {
        $key = preg_replace('/[^a-zA-Z0-9_]/', '', (string)$k);
        if (!is_string($key) || $key === '') {
            continue;
        }
        if (is_string($v) || is_numeric($v)) {
            $cleanVal = function_exists('dock71Truncate')
                ? dock71Truncate(trim(strip_tags((string)$v)), 160)
                : substr(trim(strip_tags((string)$v)), 0, 160);
            if ($cleanVal !== '') {
                $customData[$key] = $cleanVal;
            }
        }
    }
}

$result = dock71SendMetaCapiEvent([
    'event_name'       => $eventName,
    'event_id'         => $eventId,
    'event_source_url' => (string)($input['eventSourceUrl'] ?? ''),
    'fbp'              => (string)($input['fbp'] ?? ''),
    'fbc'              => (string)($input['fbc'] ?? ''),
    'custom_data'      => $customData,
]);

echo json_encode([
    'success'  => true,
    'sent'     => !empty($result['sent']),
    'event_id' => $eventId,
]);
