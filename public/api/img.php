<?php
/* Serves update photos from your own domain (/updates/media/<id>.jpg), cached on disk.
   Only photos that belong to a published post are served. */
require __DIR__ . '/lib.php';
$id = isset($_GET['id']) ? (string)$_GET['id'] : '';
$ok = preg_match('/^[A-Za-z0-9_-]{20,120}$/', $id);
if ($ok) {
  $ok = false;
  foreach (fx_posts() as $p) foreach ((isset($p['images']) ? $p['images'] : []) as $im) if (!empty($im['id']) && $im['id'] === $id) $ok = true;
}
if (!$ok) { http_response_code(404); exit; }
$dir = fx_cache_dir('img');
$f = $dir . '/' . $id . '.bin'; $t = $dir . '/' . $id . '.type';
if (!is_file($f)) {
  list($body, $type) = fx_http_get('https://lh3.googleusercontent.com/d/' . $id . '=w1600');
  if (!$body || stripos($type, 'image/') !== 0) list($body, $type) = fx_http_get('https://drive.google.com/uc?export=view&id=' . $id);
  if (!$body || stripos($type, 'image/') !== 0) { http_response_code(502); exit; }
  file_put_contents($f, $body, LOCK_EX); file_put_contents($t, preg_replace('/[^\w\/.+-]/', '', explode(';', $type)[0]));
}
header('Content-Type: ' . (is_file($t) ? file_get_contents($t) : 'image/jpeg'));
header('Cache-Control: public, max-age=31536000, immutable');
header('Content-Length: ' . filesize($f));
readfile($f);
