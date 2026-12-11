# Updates with Google Sheets: setup (about 15 minutes, free)

How it works:

```
Admin page (yoursite/admin/)  ──login + post──▶  Google Apps Script  ──▶  Google Sheet "Posts" (text)
                                                                     └─▶  Google Drive folder (photos)
Visitor / Google  ──▶  yoursite/updates/my-post/  (PHP on Web Bazaar reads the Sheet, caches 5 min,
                                                   renders a full HTML page with title, description,
                                                   canonical URL, Open Graph and Article schema)
```

- Every update gets its own address, such as `/updates/rooftop-solar-bengaluru/`, and appears automatically in `sitemap.xml`, `rss.xml`, the Updates page and the home page.
- Photos are served from your own domain (`/updates/media/…jpg`), so Google Images credits Fixotech.
- No GitHub, no Netlify, no database, no monthly cost.

## 1. Create the Google Sheet and script

1. Sign in to the company Google account and create a new Google Sheet named **Fixotech website updates**.
2. In the Sheet, open **Extensions → Apps Script**.
3. Delete the sample code, paste in all of `Code.gs` from this folder, and click **Save**.
4. In the function menu, choose **setup** and click **Run**. Approve the permissions; the script needs Sheets and Drive access to your own account only.
   This creates the "Posts" tab and a Drive folder called "Fixotech website photos".
5. Set the admin login. At the bottom of the script, add this line temporarily:

   ```js
   function once() { setAdmin('admin', 'choose-a-long-password'); }
   ```

   Choose **once**, click **Run**, then **delete that line and save**. Only a salted hash of the password is stored, in Script Properties.

## 2. Publish the script as a web app

1. Click **Deploy → New deployment → Select type: Web app**.
2. Set **Execute as: Me** and **Who has access: Anyone**. Visitors can only read published posts; saving needs the admin login.
3. Click **Deploy** and copy the **Web app URL**, which ends in `/exec`.

When you change `Code.gs` later, use **Deploy → Manage deployments → Edit → Version: New version**. This keeps the same URL.

## 3. Connect the website

1. In `site.config.json`, set:
   ```json
   "siteUrl": "https://www.your-real-domain.in",
   "updatesApi": "https://script.google.com/macros/s/XXXXXXXX/exec",
   ```
2. Run `node build.mjs` and upload the contents of `dist/` to `public_html` on Web Bazaar (cPanel File Manager or FTP). Include the hidden `.htaccess` file.
3. Make sure the folder `public_html/api/cache/` can be created by PHP. Most cPanel hosts allow this by default. If posts don't appear, create the folder yourself and set its permissions to 755.

Requirements on the host: PHP 7.0 or newer with Apache `mod_rewrite`. This is standard on cPanel plans; ask Web Bazaar if unsure.

## 4. Post an update

Open `https://www.your-domain.in/admin/` (or click **ADN** in the header) and log in. Then click **New update**, write the post, add photos with a short description each, and click **Publish**. The post is live immediately.

- **Draft** keeps it in the Sheet without publishing.
- You can also correct a typo directly in the Google Sheet. The site picks it up within 5 minutes.
- To delete a post, use **Delete** in the admin page, or delete the row in the Sheet.

## 5. Google indexing checklist (once)

1. Add the site to **Google Search Console** (Domain property) and verify it. You can paste the verification code into `googleSiteVerification` in `site.config.json`.
2. Submit `https://www.your-domain.in/sitemap.xml`.
3. After an important post, use **URL Inspection → Request indexing** for its address. Otherwise Google finds new posts through the sitemap, usually within days.
4. Optionally add the site to Bing Webmaster Tools and import from Search Console.

## Security notes

- Five wrong passwords lock the login for 15 minutes.
- Sessions expire after 12 hours.
- Running `setAdmin()` again changes the password and signs everyone out.
- The Sheet and Drive folder stay private. Only the photos inside the folder are shared, as view-only.

## Testing locally (developers)

```
node sheets-backend/mock-server.mjs
```

This runs `Code.gs` against an in-memory Sheet. Build with `UPDATES_API=http://localhost:3012/exec UPDATES_IMG=http://localhost:3012/d/ node build.mjs` to point the admin at it.
