# Fixotech site 3: run, edit and deploy (Web Bazaar / cPanel)

## Run locally
```
node scripts/dev.mjs
```
Open http://localhost:3000. Pages rebuild from `build.mjs`, `lib/` and `public/`.

## Go live on Web Bazaar
1. In `site.config.json`, set `siteUrl` to the real domain, for example `https://www.fixotech.in`. Every canonical URL, the sitemap and the structured data use it.
2. Set up the free Google Sheets backend for updates. Follow **`sheets-backend/SETUP.md`**, then put the web app URL in `updatesApi`.
3. Build:
   ```
   node build.mjs
   ```
4. Upload **everything inside `dist/`** to `public_html` (cPanel File Manager → Upload → Extract, or FTP), including the hidden `.htaccess`.
5. In Google Search Console, verify the domain and submit `https://YOUR-DOMAIN/sitemap.xml`.

The host needs PHP 7+ and Apache mod_rewrite, which is standard on cPanel. PHP is only used for the updates (`/updates/…`, `sitemap.xml`, `rss.xml`, `/api/…`). Every other page is plain HTML.

## Posting updates
Open `/admin/` (or click **ADN** in the header), log in, then write a post and add photos.
- Posts are stored in the Google Sheet. Photos go to the Google Drive folder and are served from your own domain.
- A new post is live immediately at `/updates/<web-address>/`, with its own title, description, Article schema and sitemap entry.

## Editing content
- Products and catalogue: `lib/catalog.mjs`
- Applications, cities and FAQ: `lib/apps.mjs`
- Customers (logos in `public/img/clients/`): `lib/content.mjs` → `CLIENTS`
- Heritage banners and footer details: `lib/heritage.mjs`
- Phone numbers, addresses and email: `site.config.json`

## Older hosting options
`vercel.json`, `netlify.toml`, `api/` and `netlify/` belong to the earlier Vercel/Netlify setup (GitHub-based admin). Web Bazaar does not need them.
