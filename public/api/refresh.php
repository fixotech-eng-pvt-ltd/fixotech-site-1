<?php
/* Called by the admin page after saving, so a new post shows at once instead of after the cache time. */
require __DIR__ . '/lib.php';
header('Content-Type: application/json; charset=utf-8');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); echo '{"ok":false}'; exit; }
$stamp = fx_cache_dir() . '/refresh.stamp';
if (is_file($stamp) && time() - filemtime($stamp) < 5) { echo '{"ok":true,"throttled":true}'; exit; }
@touch($stamp);
@unlink(FX_CACHE . '/posts.json');
$n = count(fx_posts()); // warm the cache
echo json_encode(['ok' => true, 'posts' => $n]);
