<?php
/* Latest posts as ready-made cards, for the home page "Latest updates" refresh. */
require __DIR__ . '/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=120');
$n = max(1, min(12, (int)(isset($_GET['n']) ? $_GET['n'] : 3)));
echo json_encode(['html' => implode('', array_map('fx_card', array_slice(fx_posts(), 0, $n)))], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
