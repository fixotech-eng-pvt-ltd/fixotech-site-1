<?php
/* sitemap.xml: every static page from the build + every published update from the Google Sheet. */
require __DIR__ . '/api/lib.php';
header('Content-Type: application/xml; charset=utf-8');
$x = function ($s) { return htmlspecialchars((string)$s, ENT_QUOTES | ENT_XML1, 'UTF-8'); };
$rows = fx_json_file('sitemap-static.json');
$have = [];
foreach ($rows as $r) $have[$r[0]] = 1;
$posts = fx_posts();
$latest = null;
if ($posts) $latest = !empty($posts[0]['updated']) ? $posts[0]['updated'] : $posts[0]['date'];
foreach ($posts as $p) {
  $u = '/updates/' . $p['slug'] . '/';
  if (isset($have[$u])) continue;
  $rows[] = [$u, !empty($p['updated']) ? $p['updated'] : $p['date'], 'monthly', '0.7', array_map(function ($m) use ($p) { return [fx_img_src($m), !empty($m['alt']) ? $m['alt'] : $p['title']]; }, isset($p['images']) ? $p['images'] : [])];
}
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' . "\n";
foreach ($rows as $r) {
  $lm = ($r[0] === '/updates/' || $r[0] === '/') && $latest && $latest > $r[1] ? $latest : $r[1];
  echo '<url><loc>' . $x(fx_abs($r[0])) . '</loc><lastmod>' . $x($lm) . '</lastmod><changefreq>' . $x($r[2]) . '</changefreq><priority>' . $x($r[3]) . '</priority>';
  foreach (array_slice($r[4], 0, 20) as $im) echo '<image:image><image:loc>' . $x(fx_abs($im[0])) . '</image:loc><image:title>' . $x($im[1]) . '</image:title></image:image>';
  echo "</url>\n";
}
echo '</urlset>';
