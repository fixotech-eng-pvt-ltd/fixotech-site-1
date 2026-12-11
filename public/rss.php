<?php
/* rss.xml: the latest 30 updates. */
require __DIR__ . '/api/lib.php';
header('Content-Type: application/rss+xml; charset=utf-8');
$x = function ($s) { return htmlspecialchars((string)$s, ENT_QUOTES | ENT_XML1, 'UTF-8'); };
echo '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>';
echo '<title>Fixotech updates</title><link>' . $x(fx_abs('/')) . '</link><description>News and updates from Fixotech Engineering Systems, Bengaluru</description><language>en-in</language><atom:link href="' . $x(fx_abs('/rss.xml')) . '" rel="self" type="application/rss+xml"/>' . "\n";
foreach (array_slice(fx_posts(), 0, 30) as $p) {
  $u = fx_abs('/updates/' . $p['slug'] . '/');
  echo '<item><title>' . $x($p['title']) . '</title><link>' . $x($u) . '</link><guid>' . $x($u) . '</guid><pubDate>' . date(DATE_RSS, strtotime($p['date'] . ' 09:00:00 +0530')) . '</pubDate><description>' . $x(fx_cut(fx_summary($p, 300), 300)) . "</description></item>\n";
}
echo '</channel></rss>';
