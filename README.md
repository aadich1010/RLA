# Rehmat Law Associates — Digital Legal Platform, Client Case Tracker & Admin CMS

Enterprise-grade Next.js 16 (App Router) + React 19 + TypeScript + Supabase platform engineered for **Rehmat Law Associates**, headquartered in Lahore, Pakistan.

---

## 1. Architecture Overview

- **Public Institutional Website (`/`, `/about`, `/services`, `/cases`, `/cases/[id]`, `/videos`, `/track-case`, `/contact`)**: Editorial midnight-navy and champagne-gold identity (`Playfair Display`, `Plus Jakarta Sans`, `Inter`), Server Components by default, lazy-loaded privacy-enhanced YouTube embeds, dynamic case-law search & PDF downloads, technical SEO (`sitemap.xml`, `robots.txt`, JSON-LD `LegalService`, `Organization`, `WebSite`, `BreadcrumbList`, `VideoObject`).
- **Intelligent Court Case Tracker (`/track-case` + `POST /api/track-case`)**:
  - Supports Lahore High Court (`LHC`), Supreme Court of Pakistan (`SCP`), and District & Sessions Courts Lahore (`DSC_LHR`).
  - **5-Step Architecture**: Zod validation & rate limiting → 12-hour Supabase cache lookup → Configurable Cheerio/Fetch external court portal adapter (8-second timeout, HTML validation, CAPTCHA/anti-bot abort) → Honest fallback to latest clerk-maintained or cached record → Manual Clerk Override in Admin CMS.
  - Never fabricates court endpoint URLs or selectors and never labels clerk-maintained records as live court data.
- **Protected Enterprise Admin CMS (`/admin/*`)**:
  - Protected via **two independent security layers**: Next.js middleware session refresh/redirect AND mandatory server-side verification against `public.admin_users` (`is_active = TRUE`) in every Admin layout, page, and Server Action.
  - Modules: Executive Overview (live Supabase KPIs + 14-day Recharts activity chart), Inquiry Management (`pending` / `contacted` / `closed` + internal notes), Previous Cases CMS (server-validated `%PDF-` signature + 10 MB PDF upload/replace/delete to Supabase Storage), Case Tracker CMS (manual clerk updates + individual portal refresh), Legal Videos CMS (real-time `extractYouTubeId` validation + thumbnail/embed preview), and Firm Settings CMS.

---

## 2. Local Installation & Development

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template and populate verified credentials
cp .env.local.example .env.local

# 3. Verify TypeScript strict compilation
npm run typecheck

# 4. Run development server
npm run dev

# 5. Production build verification
npm run build && npm run start
```

---

## 3. Supabase Setup Instructions

1. Create a new Supabase project at [https://supabase.com/dashboard](https://supabase.com/dashboard) (select a low-latency region such as Mumbai `ap-south-1` or Singapore `ap-southeast-1` for Pakistan).
2. Open **SQL Editor** → **New Query**, paste the complete contents of [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql), and click **Run**.
   - Provisions tables: `admin_users`, `site_settings`, `inquiries`, `past_cases`, `tracked_cases`, `legal_videos`.
   - Creates `updated_at` triggers, composite & unique indexes, and `public.is_admin()` helper.
   - Enables strict Row-Level Security (RLS) on every table.
   - Provisions the public `case-documents` storage bucket restricted to `application/pdf` (max 10 MB) with admin-only write/update/delete policies.
3. Navigate to **Project Settings → API** and copy into `.env.local`:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role secret key** → `SUPABASE_SERVICE_ROLE_KEY` (**NEVER prefix with `NEXT_PUBLIC_`**)

---

## 4. Initial Administrator Account Creation

Because the platform enforces role-based access control (`public.admin_users`), creating a standard Supabase Auth user alone does **not** grant admin access.

1. In Supabase Dashboard, go to **Authentication → Users → Add User → Create new user**.
2. Enter your administrator email and a strong password, check **Auto Confirm User**, and create the user.
3. Copy the newly created **User UID** (UUID).
4. Run the following SQL in **SQL Editor**:

```sql
INSERT INTO public.admin_users (user_id, email, full_name, role, is_active)
VALUES (
  'REPLACE-WITH-AUTH-USER-UUID',
  'admin@yourdomain.pk',
  'Managing Partner',
  'super_admin',
  TRUE
);
```

5. Sign in at `/admin/login` and configure your verified office address, phone, WhatsApp number, Google Maps Embed URL, and SEO defaults under `/admin/settings`.

---

## 5. Configuring External Court Portal Adapters (Optional)

Automated external court lookups are **disabled by default** (`COURT_PORTAL_LIVE_ENABLED=false`) so the platform never targets unverified endpoints or violates portal terms.

To enable live lookups against a permitted public court portal:
1. Confirm that automated read access is permitted on the official public page (no CAPTCHA, login wall, or anti-bot restriction).
2. Set `COURT_PORTAL_LIVE_ENABLED=true` in your server environment.
3. Provide verified URLs in server-only environment variables:
   - `COURT_LHC_PORTAL_URL` and `COURT_LHC_LOOKUP_ENDPOINT`
   - `COURT_SCP_PORTAL_URL` and `COURT_SCP_LOOKUP_ENDPOINT`
   - `COURT_DSC_LHR_PORTAL_URL` and `COURT_DSC_LHR_LOOKUP_ENDPOINT`
4. Update the court's `selectorProfile` inside `src/lib/court-providers/index.ts` to match the verified HTML structure.

---

## 6. Vercel Production Deployment Instructions

1. Push the repository to GitHub/GitLab/Bitbucket (confirm `.env.local` is ignored by `.gitignore`).
2. Import the repository into [Vercel](https://vercel.com/new).
3. Under **Project Settings → Environment Variables**, configure all required variables from `.env.local.example` for **Production** (and Preview if desired):
   - Set `NEXT_PUBLIC_SITE_URL` to your canonical HTTPS domain (e.g., `https://rehmatlaw.pk`).
   - Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
4. Deploy. `vercel.json` pins low-latency regions (`bom1`, `dxb1`) and enforces `Cache-Control: no-store` + `X-Robots-Tag: noindex, nofollow` on `/admin/*` and `/api/*`.
5. In Supabase Dashboard → **Authentication → URL Configuration**, set **Site URL** to your production domain.

---

## 7. Production Security Checklist

- [ ] `SUPABASE_SERVICE_ROLE_KEY` exists only in server environment variables (never exposed in client bundles).
- [ ] Row-Level Security (RLS) verified enabled on all 6 tables in Supabase Table Editor.
- [ ] Non-admin Supabase Auth accounts tested and verified blocked from `/admin` and all Admin Server Actions.
- [ ] Public `inquiries` table allows `INSERT` only (confirm anonymous `SELECT` returns 0 rows / denied).
- [ ] `case-documents` storage bucket restricts uploads to `application/pdf` ≤ 10 MB; server validates `%PDF-` binary signature.
- [ ] HTTPS enforced with HSTS, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy` headers active (`next.config.ts`).
- [ ] Rate limiting and honeypot verified on `POST /api/inquiries` and `POST /api/track-case`.
- [ ] No fabricated firm phone numbers, bar registrations, addresses, or case outcomes remain unverified.

---

## 8. Final QA & Testing Checklist

- **Public Pages**: Verify `/`, `/about`, `/services`, `/cases`, `/cases/[id]`, `/videos`, `/track-case`, and `/contact` render cleanly across desktop and mobile viewports.
- **Consultation Flow**: Submit invalid fields (expect Zod validation errors); submit valid consultation (expect toast confirmation, database row in `/admin/inquiries`, and 429 after rapid repeated submissions).
- **Case Tracker Flow**: Search an unregistered case (expect clear not-found message); add a tracked case in `/admin/tracker` and query it on `/track-case` (expect Clerk-Maintained provenance badge, hearing date, bench, and last-synced timestamp).
- **Previous Cases CMS**: Create a case with PDF upload, verify preview and public download on `/cases`, replace PDF, unpublish (verify hidden publicly), then delete (verify PDF cleaned from storage).
- **Legal Videos CMS**: Test all 5 YouTube URL formats (`watch?v=`, `youtu.be/`, `embed/`, `shorts/`, `youtube-nocookie.com/embed/`), verify live thumbnail + privacy-enhanced embed playback.
- **SEO & Crawlers**: Inspect `/sitemap.xml`, `/robots.txt`, canonical links, Open Graph tags, and JSON-LD scripts in page source.
