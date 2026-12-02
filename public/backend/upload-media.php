<?php
/**
 * DOCK 71 CANTÙ - UPLOAD & CONVERSIONE AUTOMATICA WEBP E AVIF (PROTETTO ADMIN + CSRF)
 *
 * Sicurezza applicata:
 * - Richiede sessione amministratore autenticata + token CSRF
 * - Verifica MIME reale tramite finfo + getimagesize (nessun affidamento alla sola estensione)
 * - Limite dimensione file (10 MB)
 * - Ricodifica obbligatoria tramite GD (elimina eventuali payload polyglot/EXIF dannosi)
 * - Crea automaticamente .htaccess di protezione in /uploads/ per impedire l'esecuzione PHP/script
 */

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

require_once __DIR__ . '/db.php';

dock71StartSecureSession();
dock71RequireAdminAuth(true);

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Metodo non consentito. Richiesto POST.']);
    exit;
}

dock71RequireCsrf(true);

$uploadsRoot = dirname(__DIR__) . '/uploads/';
$uploadsBaseDir = $uploadsRoot . 'images/';
if (!is_dir($uploadsBaseDir)) {
    mkdir($uploadsBaseDir, 0755, true);
}

// Protegge la cartella /uploads/ dall'esecuzione di script PHP/CGI/SVG HTML
$uploadsHtaccess = $uploadsRoot . '.htaccess';
if (!file_exists($uploadsHtaccess)) {
    $htaccessRules = <<<'HTACCESS'
Options -Indexes -ExecCGI
<IfModule mod_php.c>
    php_flag engine off
</IfModule>
<IfModule mod_php7.c>
    php_flag engine off
</IfModule>
<IfModule mod_php8.c>
    php_flag engine off
</IfModule>
RemoveHandler .php .phtml .php3 .php4 .php5 .php7 .php8 .phar .pl .py .cgi .sh
RemoveType .php .phtml .php3 .php4 .php5 .php7 .php8 .phar
<FilesMatch "\.(php[0-9]?|phtml|phar|pl|py|cgi|sh|exe|bat|cmd|html?|svg)$">
    <IfModule mod_authz_core.c>
        Require all denied
    </IfModule>
    <IfModule !mod_authz_core.c>
        Order allow,deny
        Deny from all
    </IfModule>
</FilesMatch>
HTACCESS;
    @file_put_contents($uploadsHtaccess, $htaccessRules);
}

// 1. GESTIONE AGGIORNAMENTO ALT TEXT SEO
if (isset($_POST['action']) && $_POST['action'] === 'update_alt') {
    $mediaId = (int)($_POST['id'] ?? 0);
    $altText = dock71Truncate(trim(strip_tags((string)($_POST['alt_text'] ?? ''))), 255);

    if ($mediaId > 0) {
        $pdo = getDbConnection();
        if ($pdo) {
            $stmt = $pdo->prepare("UPDATE `media_library` SET `alt_text` = :alt WHERE `id` = :id");
            $stmt->execute([':alt' => $altText, ':id' => $mediaId]);
        }
    }
    echo json_encode(['success' => true, 'message' => 'Alt text SEO salvato']);
    exit;
}

// 2. GESTIONE UPLOAD IMMAGINE
if (!isset($_FILES['media_file']) || !is_array($_FILES['media_file']) || $_FILES['media_file']['error'] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Nessun file valido caricato o errore di trasferimento']);
    exit;
}

$file = $_FILES['media_file'];
$maxBytes = 10 * 1024 * 1024; // 10 MB
if ((int)$file['size'] <= 0 || (int)$file['size'] > $maxBytes) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Dimensione file non valida (massimo 10 MB).']);
    exit;
}

if (!is_uploaded_file($file['tmp_name'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Origine file non valida.']);
    exit;
}

$altText = dock71Truncate(trim(strip_tags((string)($_POST['alt_text'] ?? ''))), 255);
$targetFormat = strtolower((string)($_POST['target_format'] ?? 'webp'));
if (!in_array($targetFormat, ['webp', 'avif'], true)) {
    $targetFormat = 'webp';
}

$originalName = (string)pathinfo((string)$file['name'], PATHINFO_FILENAME);
$extension = strtolower((string)pathinfo((string)$file['name'], PATHINFO_EXTENSION));
$allowedExtensions = ['jpg', 'jpeg', 'png', 'webp', 'avif'];
if (!in_array($extension, $allowedExtensions, true)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Estensione non supportata. Usa JPG, PNG, WEBP o AVIF.']);
    exit;
}

// Verifica MIME reale dai magic bytes (non dall'estensione o dal Content-Type del client)
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$detectedMime = $finfo ? (string)finfo_file($finfo, $file['tmp_name']) : '';
if ($finfo) {
    finfo_close($finfo);
}

$allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
if (!in_array($detectedMime, $allowedMimes, true)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Contenuto file non riconosciuto come immagine valida.']);
    exit;
}

if ($detectedMime !== 'image/avif') {
    $imgInfo = @getimagesize($file['tmp_name']);
    if ($imgInfo === false || empty($imgInfo[0]) || empty($imgInfo[1])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'File immagine corrotto o non valido.']);
        exit;
    }
}

$cleanBase = trim((string)preg_replace('/[^a-zA-Z0-9_-]/', '_', $originalName), '_');
if ($cleanBase === '') {
    $cleanBase = 'dock71_img';
}
$cleanBase = substr($cleanBase, 0, 60);
$uniqueSuffix = date('Ymd_His') . '_' . bin2hex(random_bytes(4));

$outputExtension = ($targetFormat === 'avif' && function_exists('imageavif')) ? 'avif' : 'webp';
$finalFilename = $cleanBase . '_' . $uniqueSuffix . '.' . $outputExtension;
$destinationPath = $uploadsBaseDir . $finalFilename;

$imageResource = null;
switch ($detectedMime) {
    case 'image/jpeg':
        $imageResource = @imagecreatefromjpeg($file['tmp_name']);
        break;
    case 'image/png':
        $imageResource = @imagecreatefrompng($file['tmp_name']);
        if ($imageResource) {
            imagepalettetotruecolor($imageResource);
            imagealphablending($imageResource, true);
            imagesavealpha($imageResource, true);
        }
        break;
    case 'image/webp':
        if (function_exists('imagecreatefromwebp')) {
            $imageResource = @imagecreatefromwebp($file['tmp_name']);
        }
        break;
    case 'image/avif':
        if (function_exists('imagecreatefromavif')) {
            $imageResource = @imagecreatefromavif($file['tmp_name']);
        }
        break;
}

if (!$imageResource) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Impossibile decodificare l\'immagine caricata.']);
    exit;
}

$converted = false;
if ($outputExtension === 'avif' && function_exists('imageavif')) {
    $converted = @imageavif($imageResource, $destinationPath, 80);
} elseif (function_exists('imagewebp')) {
    $converted = @imagewebp($imageResource, $destinationPath, 85);
} else {
    $outputExtension = 'jpg';
    $finalFilename = $cleanBase . '_' . $uniqueSuffix . '.jpg';
    $destinationPath = $uploadsBaseDir . $finalFilename;
    $converted = @imagejpeg($imageResource, $destinationPath, 88);
}
imagedestroy($imageResource);

if (!$converted || !file_exists($destinationPath)) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Conversione immagine non riuscita sul server.']);
    exit;
}

@chmod($destinationPath, 0644);
$fileSize = (int)filesize($destinationPath);
$webPath = '/uploads/images/' . $finalFilename;

$pdo = getDbConnection();
if ($pdo) {
    try {
        $stmt = $pdo->prepare("
            INSERT INTO `media_library` (`filename`, `original_name`, `file_path`, `file_size`, `alt_text`)
            VALUES (:fname, :orig, :fpath, :fsize, :alt)
        ");
        $stmt->execute([
            ':fname' => $finalFilename,
            ':orig'  => dock71Truncate((string)$file['name'], 255),
            ':fpath' => $webPath,
            ':fsize' => $fileSize,
            ':alt'   => $altText,
        ]);
    } catch (Exception $e) {
        error_log('Database media logging error: ' . $e->getMessage());
    }
}

echo json_encode([
    'success'   => true,
    'filename'  => $finalFilename,
    'format'    => $outputExtension,
    'file_path' => $webPath,
    'file_size' => $fileSize,
    'alt_text'  => $altText,
    'message'   => "Immagine caricata e convertita con successo in {$outputExtension}.",
]);
