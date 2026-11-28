# Fixotech websites: how to put them online

This folder has two complete websites. Each one can go on **Vercel** or **Netlify**:

| Folder | Website | Test locally |
|---|---|---|
| `fixotech-site-1-cable-trays` | Landing page 1: cable tray manufacturer in Bangalore (products, projects, FAQ) | http://localhost:3000 |
| `fixotech-site-2-support-systems` | Landing page 2: support systems, 3D scroll hero, structural supports | http://localhost:3001 |

Each site needs its **own** GitHub repository, its **own** Vercel/Netlify project and its **own** domain.

**Recommendation: Vercel.** Both work, but the admin (ADN) was built on Vercel first and needs no extra setup there. Netlify works too, using the included `netlify.toml` and `netlify/functions/api.mjs`.

---

## Step 0: test on your computer (optional)
Install Node.js 18 or newer, then inside a site folder run:
```
node scripts/dev.mjs
```
Open the address shown. Admin: click **ADN** (top right), username `admin`, password `1234`.
Locally, posts save straight into the `content` folder.

## Step 1: put each site on GitHub
1. Create a free account at github.com.
2. Create a **new private repository** (e.g. `fixotech-site-1`).
3. Upload everything inside `fixotech-site-1-cable-trays` (drag and drop on the repository page works, or use GitHub Desktop).
4. Repeat for site 2 with another repository.

## Step 2: create a GitHub token (lets the admin save posts)
GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token:
- Repository access: **Only select repositories** → pick that site's repository
- Permissions → Repository permissions → **Contents: Read and write**
- Copy the token (starts with `github_pat_...`). Make one token per site, or one token that covers both repositories.

## Step 3a: deploy on Vercel (recommended)
1. vercel.com → sign in with GitHub → **Add New → Project** → import the repository.
2. Leave the build settings as they are (Vercel reads `vercel.json`: build `node build.mjs`, output `dist`).
3. Before clicking Deploy, open **Environment Variables** and add:

| Name | Value |
|---|---|
| `GITHUB_TOKEN` | the token from step 2 |
| `GITHUB_REPO` | `your-github-name/fixotech-site-1` |
| `GITHUB_BRANCH` | `main` |
| `ADMIN_USER` | your admin username |
| `ADMIN_PASS` | a **strong** password (not 1234) |
| `SESSION_SECRET` | any long random text, 40+ characters |

4. Deploy. Your site is live at `something.vercel.app`.
5. Domain: Project → Settings → **Domains** → add `www.yourdomain.com`. In **GoDaddy → DNS**, add the records Vercel shows, usually:
   - `A` record, name `@`, value `76.76.21.21`
   - `CNAME` record, name `www`, value `cname.vercel-dns.com`

## Step 3b: deploy on Netlify (alternative)
1. app.netlify.com → **Add new site → Import an existing project** → GitHub → pick the repository.
2. Build settings are read from `netlify.toml` (build `node build.mjs`, publish `dist`, functions in `netlify/functions`).
3. Site configuration → **Environment variables**: add the same six variables as in the Vercel table.
4. Deploy, then **Domain management → Add a domain**. In GoDaddy DNS add what Netlify shows, usually:
   - `A` record, name `@`, value `75.2.60.5`
   - `CNAME` record, name `www`, value `your-site-name.netlify.app`

## Step 4: the site address (automatic)
The site uses its live address automatically: `your-site.netlify.app` (or `.vercel.app`) at first, then your own domain once you connect it in Netlify/Vercel and redeploy. This keeps canonical links, the sitemap and robots.txt correct for Google.
If you prefer, you can also set it yourself in `site.config.json`: `"siteUrl": "https://www.yourdomain.com"`.

## Step 5: Google
1. search.google.com/search-console → **Add property** → your domain → choose the **HTML tag** method.
2. Copy only the code inside `content="..."` into `"googleSiteVerification"` in `site.config.json` and commit.
3. After it verifies, **Sitemaps** → submit `https://www.yourdomain.com/sitemap.xml`.
4. Optional: put your Google Analytics 4 ID (`G-XXXXXXX`) in `"googleAnalyticsId"`. Quote form sends are tracked as `generate_lead`.

## If the admin says "Not connected"
The six environment variables from step 3 are missing or were added after the last deploy.
1. Netlify: **Site configuration → Environment variables** (Vercel: **Settings → Environment Variables**). Add `GITHUB_TOKEN`, `GITHUB_REPO` (`yourname/repository`, no https), `GITHUB_BRANCH` (`main`), plus `ADMIN_USER`, `ADMIN_PASS` and `SESSION_SECRET`.
2. **Deploys → Trigger deploy → Deploy site** (Vercel: Deployments → Redeploy). New variables only apply after a new deploy.
3. The site must be **linked to the GitHub repository** (it is if you created it with "Import an existing project"). That is how a new post triggers a rebuild.
4. Open ADN again: the badge should say **Live: publishes to site**.

Other messages:
- *GitHub rejected the token (401)*: the token is wrong or expired. Make a new one (step 2).
- *GitHub refused access (403/404)*: `GITHUB_REPO` is misspelled, or the token was not given **Contents: Read and write** on that repository.
- *Branch not found*: set `GITHUB_BRANCH` to the branch shown on GitHub (usually `main`).

## How posting works once live
ADN → log in → **New update** → title, text, photos, links → Publish.
The post and photos are saved to GitHub, and Vercel/Netlify rebuilds the site automatically. **The post appears in about 1 minute.** Edit and delete work the same way. No database is needed.

## Quick option without the admin: Netlify Drop
To only *see* a site online quickly: run `node build.mjs` in the folder, then drag the `dist` folder onto app.netlify.com/drop. That gives a static preview, but the ADN admin cannot save posts in this mode. Use step 3 for the real site.

## Where to change things
| What | File |
|---|---|
| Phone numbers, email, address, domain, Google IDs | `site.config.json` |
| Products, specs, images (site 1 and site 2) | `lib/catalog.mjs` |
| FAQ, projects, page text (site 1) | `lib/content.mjs` |
| Solutions, cities, FAQ, hero steps (site 2) | `lib/apps.mjs` |
| Product images (watermarked) | `public/img/c/` |
| Project and factory photos (watermarked) | `public/img/p/`, `public/img/f/` |
