<?php
/**
 * DOCK 71 CANTÙ - META CONVERSIONS API (CAPI SERVER-SIDE HELPER)
 *
 * Invia eventi server-side a Meta Graph API v21.0 con hashing SHA-256 PII,
 * supporto cookie _fbp/_fbc e deduplicazione 1:1 tramite event_id.
 * Compatibile PHP 7.4+ (cURL primario + fallback stream HTTPS).
 */

if (!defined('DOCK71_APP')) {
    http_response_code(403);
    exit('Accesso diretto non consentito.');
}

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) {
    http_response_code(403);
    exit('Accesso diretto non consentito.');
}

function dock71MetaHashNorm(string $value): string {
    $clean = strtolower(trim($value));
    if ($clean === '') {
        return '';
    }
    return hash('sha256', $clean);
}

function dock71MetaNormalizePhone(string $phone): string {
    $raw = trim($phone);
    if ($raw === '' || $raw === '-') {
        return '';
    }
    $digits = preg_replace('/\D+/', '', $raw);
    if (!is_string($digits) || $digits === '') {
        return '';
    }
    if (strpos($digits, '00') === 0) {
        $digits = substr($digits, 2);
    }
    // Normalizzazione prefisso Italia se numero nazionale senza prefisso internazionale
    if (strlen($digits) >= 9 && strlen($digits) <= 11 && strpos($digits, '39') !== 0) {
        $digits = '39' . $digits;
    }
    return strlen($digits) >= 8 ? hash('sha256', $digits) : '';
}

function dock71MetaSplitName(string $fullName): array {
    $clean = preg_replace('/\s+/u', ' ', trim($fullName));
    if (!is_string($clean) || $clean === '') {
        return ['', ''];
    }
    $parts = explode(' ', $clean);
    $fn = array_shift($parts) ?? '';
    $ln = count($parts) > 0 ? implode(' ', $parts) : '';
    return [dock71MetaHashNorm($fn), dock71MetaHashNorm($ln)];
}

function dock71MetaSanitizeFbCookie(string $value): string {
    $clean = trim($value);
    if ($clean === '' || strlen($clean) > 200) {
        return '';
    }
    return preg_match('/^[a-zA-Z0-9._\-]+$/', $clean) ? $clean : '';
}

function dock71MetaSanitizeEventUrl(string $url): string {
    $clean = trim($url);
    $fallback = 'https://www.dock71birreria.it/';
    if ($clean === '' || !filter_var($clean, FILTER_VALIDATE_URL)) {
        return $fallback;
    }
    $scheme = strtolower((string)parse_url($clean, PHP_URL_SCHEME));
    if ($scheme !== 'http' && $scheme !== 'https') {
        return $fallback;
    }
    return substr($clean, 0, 1000);
}

/**
 * Invia un evento server-side alla Meta Conversions API.
 * Non lancia eccezioni fatali e non espone mai il token nelle risposte client.
 */
function dock71SendMetaCapiEvent(array $params): array {
    $pixelId = defined('META_PIXEL_ID') ? trim((string)META_PIXEL_ID) : '';
    $token = defined('META_CAPI_TOKEN') ? trim((string)META_CAPI_TOKEN) : '';
    $testEventCode = defined('META_CAPI_TEST_EVENT_CODE') ? trim((string)META_CAPI_TEST_EVENT_CODE) : '';

    if ($pixelId === '' || $token === '' || $token === 'YOUR_META_CAPI_ACCESS_TOKEN_HERE') {
        return ['sent' => false, 'reason' => 'missing_credentials'];
    }

    $eventName = preg_replace('/[^a-zA-Z0-9_]/', '', (string)($params['event_name'] ?? ''));
    if (!is_string($eventName) || $eventName === '') {
        return ['sent' => false, 'reason' => 'invalid_event_name'];
    }

    $eventId = preg_replace('/[^a-zA-Z0-9_\-.]/', '', (string)($params['event_id'] ?? ''));
    if (!is_string($eventId) || $eventId === '') {
        $eventId = 'srv_' . bin2hex(random_bytes(8));
    }

    $userData = [];

    $ip = function_exists('dock71GetClientIp') ? dock71GetClientIp() : trim((string)($_SERVER['REMOTE_ADDR'] ?? ''));
    if ($ip !== '' && $ip !== '0.0.0.0') {
        $userData['client_ip_address'] = $ip;
    }

    $ua = trim((string)($_SERVER['HTTP_USER_AGENT'] ?? ''));
    if ($ua !== '') {
        $userData['client_user_agent'] = substr($ua, 0, 500);
    }

    $fbp = dock71MetaSanitizeFbCookie((string)($params['fbp'] ?? ($_COOKIE['_fbp'] ?? '')));
    if ($fbp !== '') {
        $userData['fbp'] = $fbp;
    }

    $fbc = dock71MetaSanitizeFbCookie((string)($params['fbc'] ?? ($_COOKIE['_fbc'] ?? '')));
    if ($fbc !== '') {
        $userData['fbc'] = $fbc;
    }

    if (!empty($params['email'])) {
        $emHash = dock71MetaHashNorm((string)$params['email']);
        if ($emHash !== '') {
            $userData['em'] = [$emHash];
        }
    }

    if (!empty($params['phone'])) {
        $phHash = dock71MetaNormalizePhone((string)$params['phone']);
        if ($phHash !== '') {
            $userData['ph'] = [$phHash];
        }
    }

    if (!empty($params['name'])) {
        [$fnHash, $lnHash] = dock71MetaSplitName((string)$params['name']);
        if ($fnHash !== '') {
            $userData['fn'] = [$fnHash];
        }
        if ($lnHash !== '') {
            $userData['ln'] = [$lnHash];
        }
    }

    $eventPayload = [
        'event_name'       => $eventName,
        'event_time'       => time(),
        'event_id'         => substr($eventId, 0, 128),
        'action_source'    => 'website',
        'event_source_url' => dock71MetaSanitizeEventUrl((string)($params['event_source_url'] ?? '')),
        'user_data'        => $userData,
    ];

    if (!empty($params['custom_data']) && is_array($params['custom_data'])) {
        $eventPayload['custom_data'] = $params['custom_data'];
    }

    $body = ['data' => [$eventPayload]];
    if ($testEventCode !== '') {
        $body['test_event_code'] = $testEventCode;
    }

    $jsonBody = json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if (!is_string($jsonBody)) {
        return ['sent' => false, 'reason' => 'json_encode_error', 'event_id' => $eventId];
    }

    $endpoint = sprintf(
        'https://graph.facebook.com/v21.0/%s/events?access_token=%s',
        rawurlencode($pixelId),
        rawurlencode($token)
    );

    $statusCode = 0;
    $responseBody = '';
    $transportError = '';

    if (function_exists('curl_init')) {
        $ch = curl_init($endpoint);
        if ($ch !== false) {
            curl_setopt_array($ch, [
                CURLOPT_POST           => true,
                CURLOPT_POSTFIELDS     => $jsonBody,
                CURLOPT_HTTPHEADER     => ['Content-Type: application/json', 'Accept: application/json'],
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_CONNECTTIMEOUT => 2,
                CURLOPT_TIMEOUT        => 3,
                CURLOPT_SSL_VERIFYPEER => true,
            ]);
            $res = curl_exec($ch);
            $statusCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
            if ($res === false) {
                $transportError = curl_error($ch);
            } else {
                $responseBody = (string)$res;
            }
            curl_close($ch);
        }
    } else {
        $ctx = stream_context_create([
            'http' => [
                'method'        => 'POST',
                'header'        => "Content-Type: application/json\r\nAccept: application/json\r\n",
                'content'       => $jsonBody,
                'timeout'       => 3,
                'ignore_errors' => true,
            ],
        ]);
        $res = @file_get_contents($endpoint, false, $ctx);
        if ($res === false) {
            $transportError = 'stream_request_failed';
        } else {
            $responseBody = (string)$res;
            if (!empty($http_response_header) && is_array($http_response_header)) {
                foreach ($http_response_header as $hdr) {
                    if (preg_match('#^HTTP/\S+\s+(\d{3})#', $hdr, $m)) {
                        $statusCode = (int)$m[1];
                        break;
                    }
                }
            }
        }
    }

    if ($transportError !== '' || $statusCode < 200 || $statusCode >= 300) {
        error_log(sprintf(
            'Dock 71 Meta CAPI warning [%s/%s]: HTTP %d %s %s',
            $eventName,
            $eventId,
            $statusCode,
            $transportError,
            substr($responseBody, 0, 300)
        ));
        return [
            'sent'     => false,
            'event_id' => $eventId,
            'status'   => $statusCode,
        ];
    }

    return [
        'sent'     => true,
        'event_id' => $eventId,
        'status'   => $statusCode,
    ];
}
