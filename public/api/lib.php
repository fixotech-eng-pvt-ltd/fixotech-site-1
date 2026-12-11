<?php
/*
 * Fixotech updates: shared PHP helpers.
 * Reads published posts from the Google Sheet web app (cached on disk), merges them with the
 * posts that were built into the site, and renders them with the same markup as the static pages.
 * Works on PHP 7.0+ (any cPanel host). No database, no Composer.
 */
$FX_CFG = require __DIR__ . '/config.php';
define('FX_CACHE', __DIR__ . '/cache');

function fx_cfg($k) { global $FX_CFG; return isset($FX_CFG[$k]) ? $FX_CFG[$k] : null; }
function fx_esc($s) { return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function fx_json_file($name) { $f = __DIR__ . '/../data/' . $name; return is_file($f) ? (json_decode(file_get_contents($f), true) ?: []) : []; }
function fx_cache_dir($sub = '') {
  $d = FX_CACHE . ($sub ? '/' . $sub : '');
  if (!is_dir($d)) @mkdir($d, 0755, true);
  return $d;
}

/** GET a URL, following redirects. Returns [body|null, content-type]. */
function fx_http_get($url, $max = 12000000) {
  if (function_exists('curl_init')) {
    $c = curl_init($url);
    curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 5,
      CURLOPT_CONNECTTIMEOUT => 6, CURLOPT_TIMEOUT => 15, CURLOPT_USERAGENT => 'FixotechSite/1.0', CURLOPT_ENCODING => '']);
    $body = curl_exec($c);
    $code = curl_getinfo($c, CURLINFO_HTTP_CODE);
    $type = (string)curl_getinfo($c, CURLINFO_CONTENT_TYPE);
    curl_close($c);
    if ($body === false || $code >= 400 || strlen($body) > $max) return [null, ''];
    return [$body, $type];
  }
  $ctx = stream_context_create(['http' => ['timeout' => 15, 'follow_location' => 1, 'max_redirects' => 5, 'header' => "User-Agent: FixotechSite/1.0\r\n"]]);
  $body = @file_get_contents($url, false, $ctx, 0, $max);
  $type = '';
  if (isset($http_response_header)) foreach ($http_response_header as $h) if (stripos($h, 'content-type:') === 0) $type = trim(substr($h, 13));
  return [$body === false ? null : $body, $type];
}

/** All published posts, newest first: built-in posts + Google Sheet posts (Sheet wins on the same slug). */
function fx_posts() {
  static $memo = null;
  if ($memo !== null) return $memo;
  $live = [];
  $url = fx_cfg('script');
  if ($url) {
    $f = fx_cache_dir() . '/posts.json';
    $ttl = (int)(fx_cfg('ttl') ?: 300);
    $cached = is_file($f) ? json_decode(file_get_contents($f), true) : null;
    if ($cached && time() - filemtime($f) < $ttl) {
      $live = isset($cached['posts']) ? $cached['posts'] : [];
    } else {
      list($raw) = fx_http_get($url . (strpos($url, '?') === false ? '?' : '&') . 'action=posts');
      $j = $raw ? json_decode($raw, true) : null;
      if ($j && !empty($j['ok']) && isset($j['posts'])) {
        $live = $j['posts'];
        @file_put_contents($f, $raw, LOCK_EX);
      } elseif ($cached) {
        $live = isset($cached['posts']) ? $cached['posts'] : [];
        @touch($f, time() - $ttl + 60); // Google unreachable: serve the last copy, retry in a minute
      }
    }
  }
  $by = [];
  foreach (fx_json_file('static-posts.json') as $p) if (empty($p['draft']) && !empty($p['slug'])) $by[$p['slug']] = $p;
  foreach ($live as $p) if (empty($p['draft']) && !empty($p['slug'])) $by[$p['slug']] = $p;
  $all = array_values($by);
  usort($all, function ($a, $b) { return strcmp($b['date'] . $b['slug'], $a['date'] . $a['slug']); });
  return $memo = $all;
}

function fx_find($slug) {
  $slug = strtolower(preg_replace('/[^a-z0-9-]/i', '', (string)$slug));
  foreach (fx_posts() as $i => $p) if ($p['slug'] === $slug) return [$p, $i];
  return [null, -1];
}

/* ---------- formatting (mirrors build.mjs) ---------- */

function fx_img_src($im) {
  if (!empty($im['id'])) return '/updates/media/' . preg_replace('/[^\w-]/', '', $im['id']) . '.jpg';
  return isset($im['src']) ? $im['src'] : '';
}
function fx_abs($path) { return preg_match('#^https?://#', $path) ? $path : rtrim(fx_cfg('site'), '/') . $path; }
function fx_date($d) { $t = strtotime($d . ' 00:00:00'); return $t ? date('j F Y', $t) : fx_esc($d); }
function fx_plain($s) {
  $s = preg_replace('/\[([^\]]+)\]\([^)]+\)/', '$1', (string)$s);
  return trim(preg_replace('/\s+/u', ' ', str_replace(['*', '#', '>'], '', $s)));
}
function fx_cut($s, $n) { return function_exists('mb_substr') ? mb_substr($s, 0, $n, 'UTF-8') : substr($s, 0, $n); }

function fx_inline($s) {
  $site = rtrim(fx_cfg('site'), '/');
  $h = preg_replace('/\*\*(.+?)\*\*/u', '<strong>$1</strong>', fx_esc($s));
  return preg_replace_callback('/\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+|\/[^)\s]*)\)/u', function ($m) use ($site) {
    $ext = strpos($m[2], 'http') === 0 && strpos($m[2], $site) !== 0;
    return '<a href="' . $m[2] . '"' . ($ext ? ' rel="noopener" target="_blank"' : '') . '>' . $m[1] . '</a>';
  }, $h);
}

function fx_md($src) {
  $out = []; $para = []; $list = [];
  $flush = function () use (&$out, &$para, &$list) {
    if ($para) $out[] = '<p>' . implode('<br>', array_map('fx_inline', $para)) . '</p>';
    if ($list) $out[] = '<ul>' . implode('', array_map(function ($l) { return '<li>' . fx_inline($l) . '</li>'; }, $list)) . '</ul>';
    $para = []; $list = [];
  };
  foreach (explode("\n", str_replace("\r", '', (string)$src)) as $raw) {
    $l = trim($raw);
    if ($l === '') { $flush(); continue; }
    if (preg_match('/^(#{2,3})\s+(.*)$/u', $l, $m)) { $flush(); $out[] = strlen($m[1]) === 2 ? '<h2>' . fx_inline($m[2]) . '</h2>' : '<h3>' . fx_inline($m[2]) . '</h3>'; continue; }
    if (preg_match('/^[-*•]\s+(.*)$/u', $l, $m)) { if ($para) $flush(); $list[] = $m[1]; continue; }
    if ($list) $flush();
    $para[] = $l;
  }
  $flush();
  return implode("\n", $out);
}

/** Links product terms to product pages, like the static site (max $max links, each target once). */
function fx_autolink($html, $max = 10) {
  $terms = fx_json_file('terms.json');
  $used = []; $count = 0; $depth = 0;
  $parts = preg_split('/(<[^>]+>)/', $html, -1, PREG_SPLIT_DELIM_CAPTURE);
  foreach ($parts as $k => $part) {
    if ($part !== '' && $part[0] === '<') {
      if (preg_match('/^<(a|h[1-6]|summary|button|figcaption)\b/i', $part)) $depth++;
      elseif (preg_match('/^<\/(a|h[1-6]|summary|button|figcaption)>/i', $part)) $depth = max(0, $depth - 1);
      continue;
    }
    if ($depth || trim($part) === '' || $count >= $max) continue;
    $out = $part;
    foreach ($terms as $t) {
      if ($count >= $max) break;
      $term = $t[0]; $url = $t[1]; $lk = strtolower($term);
      if (isset($used[$url]) || isset($used[$lk])) continue;
      if (!preg_match('/(^|[^\w>])(' . preg_quote($term, '/') . ')(?![\w<])/iu', $out, $m, PREG_OFFSET_CAPTURE)) continue;
      $idx = $m[2][1]; $before = substr($out, 0, $idx);
      if (substr_count($before, '<a ') > substr_count($before, '</a>')) continue;
      $out = $before . '<a href="' . $url . '">' . $m[2][0] . '</a>' . substr($out, $idx + strlen($m[2][0]));
      $used[$url] = 1; $used[$lk] = 1; $count++;
    }
    $parts[$k] = $out;
  }
  return implode('', $parts);
}

function fx_summary($p, $n = 160) { return !empty($p['summary']) ? $p['summary'] : fx_cut(fx_plain(isset($p['body']) ? $p['body'] : ''), $n); }

function fx_card($p) {
  $u = '/updates/' . fx_esc($p['slug']) . '/';
  $im = !empty($p['images'][0]) ? $p['images'][0] : null;
  return '<article class="post-card">' . ($im ? '<a href="' . $u . '" class="pc-img"><img src="' . fx_esc(fx_img_src($im)) . '" alt="' . fx_esc(!empty($im['alt']) ? $im['alt'] : $p['title']) . '" loading="lazy" width="640" height="400"></a>' : '')
    . '<div class="pc-b"><time datetime="' . fx_esc($p['date']) . '">' . fx_date($p['date']) . '</time><h3><a href="' . $u . '">' . fx_esc($p['title']) . '</a></h3><p>' . fx_esc(fx_summary($p)) . '</p></div></article>';
}

function fx_list_html() {
  $all = fx_posts();
  return $all ? '<div class="posts">' . implode('', array_map('fx_card', $all)) . '</div>' : '<p>No updates yet.</p>';
}

/** Everything the post template needs. */
function fx_post_view($p, $i) {
  $all = fx_posts();
  $prev = isset($all[$i + 1]) ? $all[$i + 1] : null;
  $next = $i > 0 ? $all[$i - 1] : null;
  $url = '/updates/' . $p['slug'] . '/';
  $imgs = isset($p['images']) && is_array($p['images']) ? $p['images'] : [];
  $cats = fx_json_file('cats.json');
  $prod = !empty($p['product']) && isset($cats[$p['product']]) ? $cats[$p['product']] : null;
  $tags = isset($p['tags']) && is_array($p['tags']) ? $p['tags'] : [];
  $links = isset($p['links']) && is_array($p['links']) ? $p['links'] : [];
  $title = $p['title'];
  $desc = fx_cut(fx_summary($p, 158), 158);

  $h = '<nav class="crumbs wrap" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/updates/">Updates</a> › <span>' . fx_esc($title) . '</span></nav>
<article class="sec sec-top post"><div class="wrap narrow">
  <header><time datetime="' . fx_esc($p['date']) . '">' . fx_date($p['date']) . '</time>' . (!empty($p['location']) ? ' · <span>' . fx_esc($p['location']) . '</span>' : '') . '<h1>' . fx_esc($title) . '</h1>' . (!empty($p['summary']) ? '<p class="lead">' . fx_esc($p['summary']) . '</p>' : '') . '</header>';
  if ($imgs) {
    $im = $imgs[0];
    $wh = !empty($im['w']) && !empty($im['h']) ? ' width="' . (int)$im['w'] . '" height="' . (int)$im['h'] . '"' : '';
    $h .= '<figure class="post-hero"><img src="' . fx_esc(fx_img_src($im)) . '" alt="' . fx_esc(!empty($im['alt']) ? $im['alt'] : $title) . '"' . $wh . ' fetchpriority="high"></figure>';
  }
  $h .= '<div class="prose">' . fx_autolink(fx_md(isset($p['body']) ? $p['body'] : ''), 10) . '</div>';
  $gal = array_slice($imgs, 1);
  if ($gal) $h .= '<div class="post-gallery">' . implode('', array_map(function ($m) use ($title) {
    return '<figure><img src="' . fx_esc(fx_img_src($m)) . '" alt="' . fx_esc(!empty($m['alt']) ? $m['alt'] : $title) . '" loading="lazy">' . (!empty($m['alt']) ? '<figcaption>' . fx_esc($m['alt']) . '</figcaption>' : '') . '</figure>';
  }, $gal)) . '</div>';
  if ($links) $h .= '<h2>Links</h2><ul class="links">' . implode('', array_map(function ($l) {
    $ext = preg_match('#^https?:#', $l['url']);
    return '<li><a href="' . fx_esc($l['url']) . '"' . ($ext ? ' rel="noopener" target="_blank"' : '') . '>' . fx_esc(!empty($l['label']) ? $l['label'] : $l['url']) . '</a></li>';
  }, $links)) . '</ul>';
  if ($prod) $h .= '<div class="cta-inline"><strong>Related range:</strong> <a href="' . fx_esc($prod[1]) . '">' . fx_esc($prod[0]) . '</a> · <a href="' . fx_esc($prod[2]) . '" rel="noopener">view on the official Fixotech website</a></div>';
  if ($tags) $h .= '<p class="tags">' . implode('', array_map(function ($t) { return '<span>' . fx_esc($t) . '</span>'; }, $tags)) . '</p>';
  $h .= '<nav class="post-nav">' . ($prev ? '<a href="/updates/' . fx_esc($prev['slug']) . '/">← ' . fx_esc($prev['title']) . '</a>' : '<span></span>') . ($next ? '<a href="/updates/' . fx_esc($next['slug']) . '/">' . fx_esc($next['title']) . ' →</a>' : '') . '</nav>
</div></article>';

  $org = rtrim(fx_cfg('site'), '/') . '/#organization';
  $ld = [
    ['@type' => 'BreadcrumbList', 'itemListElement' => [
      ['@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => fx_abs('/')],
      ['@type' => 'ListItem', 'position' => 2, 'name' => 'Updates', 'item' => fx_abs('/updates/')],
      ['@type' => 'ListItem', 'position' => 3, 'name' => $title, 'item' => fx_abs($url)]]],
    array_filter(['@type' => 'BlogPosting', 'headline' => $title, 'description' => fx_cut(fx_summary($p, 200), 200), 'datePublished' => $p['date'],
      'dateModified' => !empty($p['updated']) ? $p['updated'] : $p['date'], 'image' => array_map(function ($m) { return fx_abs(fx_img_src($m)); }, $imgs),
      'author' => ['@id' => $org], 'publisher' => ['@id' => $org], 'mainEntityOfPage' => fx_abs($url), 'keywords' => implode(', ', $tags),
      'contentLocation' => !empty($p['location']) ? ['@type' => 'Place', 'name' => $p['location']] : null])
  ];
  return [
    'title' => $title . ' | Fixotech', 'desc' => $desc, 'slug' => $p['slug'], 'keywords' => implode(', ', $tags),
    'image' => fx_abs($imgs ? fx_img_src($imgs[0]) : '/img/og-cover.jpg'), 'body' => $h,
    'ld' => implode(',', array_map(function ($x) { return json_encode($x, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG); }, $ld))
  ];
}

function fx_list_ld() {
  $org = rtrim(fx_cfg('site'), '/') . '/#organization';
  $b = ['@type' => 'Blog', 'name' => 'Fixotech updates', 'url' => fx_abs('/updates/'), 'publisher' => ['@id' => $org],
    'blogPost' => array_map(function ($p) { return ['@type' => 'BlogPosting', 'headline' => $p['title'], 'url' => fx_abs('/updates/' . $p['slug'] . '/'), 'datePublished' => $p['date']]; }, array_slice(fx_posts(), 0, 30))];
  $c = ['@type' => 'BreadcrumbList', 'itemListElement' => [['@type' => 'ListItem', 'position' => 1, 'name' => 'Home', 'item' => fx_abs('/')], ['@type' => 'ListItem', 'position' => 2, 'name' => 'Updates', 'item' => fx_abs('/updates/')]]];
  return json_encode($c, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG) . ',' . json_encode($b, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG);
}
