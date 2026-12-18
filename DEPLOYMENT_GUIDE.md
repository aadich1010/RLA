# Rehmat Law Associates — Hostinger Shared Hosting Deployment Guide

This guide provides step-by-step instructions to export your existing live Supabase database records, provision your Hostinger MySQL/MariaDB database, configure the PHP 8.2+ REST API, build the React 19 Vite SPA, and deploy to Hostinger `public_html`.

---

## Architecture Summary

| Layer | Technology | Location in `dist/` (`public_html/`) |
|---|---|---|
| **Frontend SPA** | React 19 + Vite 6 + Tailwind CSS + React Router 7 | `index.html`, `assets/*`, `images/*`, `favicon.svg` |
| **Backend REST API** | PHP 8.2+ PDO (Prepared Statements) + HS256 JWT Auth | `api/config.php`, `api/auth.php`, `api/cases.php`, `api/consultations.php`, `api/content.php`, `api/upload.php`, `api/backup.php` |
| **Database** | MySQL 8.0 / MariaDB 10.6+ (`InnoDB`, `utf8mb4_unicode_ci`) | Root [`HOSTINGER_COMPLETE_DB.sql`](./HOSTINGER_COMPLETE_DB.sql) (unified schema + 108 live records) |
| **Uploaded Media** | Local filesystem storage (PDFs, Videos, Images) | `uploads/rla-cases/`, `uploads/videos/`, `uploads/gallery/` |
| **Apache / LiteSpeed Routing** | SPA rewrites + API/Uploads bypass + GZIP + Caching | `.htaccess` & `uploads/.htaccess` |

---

## Step 1: Export Live Data from Existing Supabase Database (One-Time)

Before switching away from Supabase, export all live records (cases, inquiries, videos, settings, deleted archive, live text overrides, admin & editor profiles) into a clean MySQL import file.

1. Ensure `.env.local` (or `.env`) in the project root contains your existing Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
   ```
2. Run the zero-dependency migration script from the project root:
   ```bash
   npm run migrate:supabase
   ```
   *(Equivalent to `node scripts/migrate-supabase-to-mysql.js`)*
3. Verify that **`supabase_data_backup.sql`** is generated in the root folder.
   - The script paginates all 11 tables and writes idempotent `INSERT INTO ... ON DUPLICATE KEY UPDATE ...` MySQL statements.
   - **Important note on user passwords:** Supabase stores password hashes inside `auth.users` (which is not readable via PostgREST), so exported `admin_users` and `member_users` rows use the fallback credentials documented in **Step 6** below. You should change those passwords immediately after your first login.
   - **Important note on existing Supabase Storage files:** Any previously uploaded PDFs or videos with `https://<project>.supabase.co/storage/v1/...` URLs continue to work as long as Supabase Storage remains active, or you can download those files and re-upload them via the Counsel Portal so they are stored permanently inside Hostinger `/uploads/`.

---

## Step 2: Create the MySQL Database in Hostinger hPanel

1. Log in to **Hostinger hPanel** → open your hosting plan → go to **Databases → Management**.
2. Under **Create a New MySQL Database and Database User**:
   - **MySQL Database Name:** e.g. `u123456789_rehmatlaw`
   - **MySQL Username:** e.g. `u123456789_rlauser`
   - **Password:** Generate a strong password (save it securely).
3. Click **Create**.
4. Note your database host (on Hostinger Shared Hosting this is almost always `localhost`, or verify under **Databases → Management**).

---

## Step 3: Import Unified Database via phpMyAdmin

> **Already Done For You:** All 108 live Supabase records have already been exported and merged with the full 13-table MySQL schema and 11 gallery seed rows into a single unified file: **`HOSTINGER_COMPLETE_DB.sql`**.

1. In Hostinger hPanel → **Databases → Management**, click **Enter phpMyAdmin** next to your newly created database.
2. Select your database in the left sidebar.
3. Click the **Import** tab at the top, choose **`HOSTINGER_COMPLETE_DB.sql`** from the project root, and click **Import**.
4. Confirm that all 13 tables (`admin_users`, `member_users`, `site_settings`, `inquiries`, `rla_cases` [72 rows], `tracked_cases` [9 rows], `legal_videos`, `deleted_records` [1 row], `site_content_overrides`, `court_sync_workers`, `court_sync_jobs`, `gallery_items` [11 rows], `rate_limits`) were created and populated cleanly.

---

## Step 4: Configure PHP Backend Credentials (`api/config.php`)

You can configure credentials **either** directly in `public/api/config.php` before building, **or** after uploading in `public_html/api/config.local.php` (recommended, because future `dist/` uploads will never overwrite `config.local.php`).

### Option A (Recommended): Create `public_html/api/config.local.php` on Hostinger

Inside `public_html/api/`, create a file named **`config.local.php`**:

```php
<?php
declare(strict_types=1);

define('DB_HOST', 'localhost');
define('DB_PORT', '3306');
define('DB_NAME', 'u123456789_rehmatlaw');
define('DB_USER', 'u123456789_rlauser');
define('DB_PASS', 'YOUR_STRONG_HOSTINGER_DB_PASSWORD');

// Generate a unique 64-char hex secret using:
//   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
// or:
//   php -r "echo bin2hex(random_bytes(32));"
define('JWT_SECRET', 'PASTE_YOUR_64_CHARACTER_RANDOM_HEX_SECRET_HERE');

// Your production website URL (no trailing slash)
define('SITE_URL', 'https://rehmatlaw.pk');

// Optional: Receive email alerts when clients submit the consultation form
define('NOTIFICATION_ADMIN_EMAIL', 'counsel@rehmatlaw.pk');
define('NOTIFICATION_FROM_EMAIL', 'no-reply@rehmatlaw.pk');
```

> **Security:** Both `api/config.php` and `api/config.local.php` are automatically blocked from direct HTTP access by both PHP guards and `.htaccess` (`403 Forbidden`).

### Option B: Edit `public/api/config.php` Directly Before Building

Update constants `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`, `JWT_SECRET`, and `SITE_URL` near the top of `public/api/config.php`.

---

## Step 5: Build the Frontend & Upload `dist/` to Hostinger `public_html`

1. On your local machine, install dependencies (if not already installed) and run the production build:
   ```bash
   npm install
   npm run typecheck
   npm run build
   ```
2. Vite creates a complete, self-contained **`dist/`** directory containing:
   - `index.html` (using relative `./assets/...` paths)
   - `assets/` (minified & code-split JS/CSS bundles)
   - `images/` (all photography & hero assets)
   - `favicon.svg`
   - `.htaccess` (Apache SPA rewrites, `/api/` & `/uploads/` exclusions, GZIP, caching, security headers)
   - `api/` (all 7 PHP 8.2+ PDO endpoints)
   - `uploads/` (with security `.htaccess` disabling script execution)
3. Upload **`hostinger_upload.zip`** (pre-packaged from `dist/` with `index.html`, `.htaccess`, `api/`, `assets/`, `images/`, and `uploads/` directly at the archive root) into Hostinger's **`public_html/`** directory via hPanel File Manager and click **Extract** directly into `public_html/` (then delete `hostinger_upload.zip` from `public_html/` after extraction). Alternatively, upload the entire contents of `dist/` via SFTP/FileZilla ensuring hidden dotfiles (`.htaccess` and `uploads/.htaccess`) are included.
4. Verify folder permissions on Hostinger:
   - `public_html/uploads/` → **`755`** (writable by PHP so PDFs, videos, and gallery images save cleanly)
   - `public_html/api/*.php` → **`644`**
   - `public_html/.htaccess` → **`644`**
5. Verify PHP version & upload limits in Hostinger hPanel:
   - Go to **Advanced → PHP Configuration** → select **PHP 8.2** or **PHP 8.3**.
   - In **PHP Options**, set:
     - `upload_max_filesize` = `64M` (for 50 MB direct video uploads & 15 MB PDF judgments)
     - `post_max_size` = `64M`
     - `max_execution_time` = `120`
     - Ensure `pdo_mysql`, `curl`, `fileinfo`, `mbstring`, and `zip` extensions are checked (all enabled by default on Hostinger).

---

## Step 6: Default Counsel Portal & Live Editor Accounts

Importing `HOSTINGER_COMPLETE_DB.sql` creates all 13 tables, imports all 108 live records, and configures both accounts (hashed with PHP `PASSWORD_BCRYPT`, cost 12) so you can log in immediately after deployment:

### 1. Counsel Portal (Admin CMS) — `/admin/login`
- **Username:** `superadmin` *(or email `superadmin@rehmatlaw.pk`)*
- **Password:** `11421711`
- **Role:** `super_admin`

### 2. DevOps Live Website Editor — `/member/login`
- **Username:** `superadmin` *(or email `superadmin@rehmatlaw.pk`)*
- **Password:** `36921122`
- **Role:** `member` (DevOps Live Editor)

> **CRITICAL SECURITY ACTION:** Change both default passwords immediately after your first login!
>
> You can update the Counsel Portal password via the authenticated API endpoint (`POST /api/auth.php?action=change-password`), or generate a fresh bcrypt hash with PHP and update MySQL directly in phpMyAdmin:
> ```bash
> php -r "echo password_hash('YourNewStrongPassword!', PASSWORD_BCRYPT, ['cost' => 12]);"
> ```
> Then in phpMyAdmin SQL tab:
> ```sql
> UPDATE admin_users
> SET password_hash = '$2y$12$YOUR_GENERATED_HASH_HERE'
> WHERE email = 'superadmin@rehmatlaw.pk';
>
> UPDATE member_users
> SET password_hash = '$2y$12$YOUR_GENERATED_HASH_HERE'
> WHERE email = 'superadmin@rehmatlaw.pk';
> ```

---

## Step 7: Post-Deployment Verification Checklist

Run through each check after uploading to `public_html`:

1. **API & Database Healthcheck:**
   - Visit `https://yourdomain.com/api/auth.php?action=health`
   - Expected JSON: `{"success":true,"status":"ok","database":"connected","php":"8.2.x"}`
2. **Public Pages & SPA Deep-Link Refresh:**
   - Visit `/`, `/about`, `/services`, `/videos`, `/track-case`, `/gallery`, `/contact`.
   - Hard-refresh (`Ctrl+Shift+R`) on `/services` and `/track-case` — confirm HTTP `200` with zero 404 errors and all CSS/JS/images loading properly.
3. **Consultation Form Submission:**
   - Submit a test consultation request on `/contact` — confirm success toast and verify the inquiry appears in `/admin/inquiries`.
4. **Public Case Tracking:**
   - Test searching an RLA case or Lahore High Court case on `/track-case`.
5. **Counsel Portal (`/admin/login`):**
   - Sign in using `superadmin` / `11421711`.
   - Test adding/editing an RLA Case with a PDF attachment (verifies `/uploads/rla-cases/` write permissions).
   - Test **Backup → Export Excel / JSON / PDF** in the top bar.
   - Test **Site Settings** save & confirm changes reflect live on the public footer/contact page.
6. **Live Website Editor (`/member/login`):**
   - Sign in using `superadmin` / `36921122`, confirm the floating bottom live editor toolbar appears, edit a block, and confirm it persists across page reloads.
7. **Security Verification:**
   - Visit `https://yourdomain.com/api/config.php` — must return **403 Forbidden**.
   - Visit `https://yourdomain.com/uploads/` — must NOT list directory files (`index.html` / `Options -Indexes`).

---

## Troubleshooting

| Symptom | Cause & Solution |
|---|---|
| `Database connection failed` in `/api/auth.php?action=health` | Double-check `DB_NAME`, `DB_USER`, and `DB_PASS` in `api/config.local.php` (Hostinger prefixes DB names and users with `uXXXXXXXXX_`). |
| `404 Not Found` on page refresh (e.g., `/admin/rla-cases`) | `.htaccess` was not uploaded to `public_html/`. Upload `dist/.htaccess` directly into `public_html/.htaccess`. |
| Login succeeds, then immediately logs out on refresh | Confirm HTTPS is enabled (SSL certificate active in Hostinger hPanel) and that `.htaccess` contains the `HTTP_AUTHORIZATION` rewrite rule. |
| Large video uploads fail with HTTP 413 or empty response | Increase `upload_max_filesize` and `post_max_size` to `64M` in hPanel → Advanced → PHP Configuration → PHP Options. |
| `Uploads directory is not writable` | Set permissions of `public_html/uploads` to `755` in hPanel File Manager. |
| `Live court portal lookup timed out` | Hostinger outbound HTTPS to `lhc.gov.pk` or `supremecourt.gov.pk` may occasionally be slow or geo-filtered by the court server; the tracker automatically falls back to cached/clerk-maintained records and displays the official portal link. |
