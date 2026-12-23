# REHMAT LAW ASSOCIATES — ENTERPRISE LEGAL PORTAL, CASE TRACKER & COUNSEL PORTAL CMS
## VVIP Master System Documentation, Solutions Architecture & Technical Specification

> **Document Classification:** Executive Proposal, Enterprise Architecture Blueprint & Production Technical Manual  
> **Client / Brand:** Rehmat Law Associates (Advocates & Corporate Legal Consultants — Lahore, Pakistan)  
> **Live Production Domain:** `https://rehmatlawassociates.com`  
> **Android Package ID (TWA / APK):** `com.rehmatlawassociates.app`  
> **Platform Version:** `v4.3` (Auto-Versioned Production Release)  
> **Architecture Stack:** React 19 + TypeScript 5.7 + Vite 6 + Tailwind CSS 3.4 + PHP 8.2+ PDO REST API + MySQL/MariaDB (InnoDB) + Standalone PWA / Android TWA  
> **Prepared On:** December 21, 2026

---

## EXECUTIVE AT-A-GLANCE KPI SCORECARD

| Architectural Pillar | Verified Codebase Metric | Enterprise Impact |
|---|---|---|
| **Judicial & Forum Coverage** | **25+ Pakistani Courts & Cooperative Forums** (`LHC`, `SCP`, `FCC`, `DSC_LHR`, `BOR`, `RCS`/`DRCS`/`CRCS`/`ARCS`, `PST`, `FST`, etc.) | Unified docket tracking across Superior, District, Revenue, Service & Cooperative forums |
| **Practice Areas & Advisory** | **12 Specialized Legal Practice Domains** | End-to-end corporate, constitutional, property, criminal, family, tax, IP & society counsel |
| **Bilingual Legal Drafting Hub** | **18 Full-Length Bilingual Templates (36 Complete Drafts: English + اردو)** | Instant preview, RTL Nastaliq Urdu `.doc` & Print/PDF export (client-side, zero server cost) |
| **Database Architecture** | **14 Normalized MySQL InnoDB Tables** (`utf8mb4_unicode_ci`) | Full referential integrity, soft-delete JSON snapshots, MySQL rate limiting & sync queues |
| **Backend REST API Surface** | **7 Modular PHP 8.2+ Services (`~7,325+` LOC)** | Zero external PHP dependencies; runs natively on cost-effective Hostinger Shared Hosting |
| **Security & Access Control** | **Dual-Scope HS256 JWT + Bcrypt(12) + 3-Step Password-Verified Delete** | Strict separation between Public Clients, DevOps Live Editors & Counsel Portal Admins |
| **Mobile & App Readiness** | **Standalone PWA + Signed Android `.APK` & Play Store `.AAB` TWA** | Native app header, 4-tab bottom navigation, offline shell (`sw.js`), verified `assetlinks.json` |
| **SEO & Core Web Vitals** | **9/9 Indexed Routes, 4 JSON-LD Schemas, Slim `235 KB` Gzip Core** | Google Search Console verified (`Success`, 9 pages discovered), `en_PK` local SEO signals |

---

# PART 1: EXECUTIVE SUMMARY & MARKET INTELLIGENCE

## 1. Product Vision & Overview

**Rehmat Law Associates Digital Portal (`v4.3`)** is a bespoke, full-stack legal practice management platform, client-facing consultation & legal drafting hub, court case tracking engine, and real-time Counsel Portal CMS engineered specifically for **Rehmat Law Associates (Advocates & Corporate Legal Consultants)** in Lahore, Pakistan.

### Core Problems Solved
Traditional Pakistani law chambers and mid-sized corporate practices operate across fragmented, manual workflows:
1. **Opaque Case Status & Constant Status Calls:** Clients repeatedly phone senior partners and court clerks (`munshis`) to confirm next hearing dates (`peshi`), bench details, or case stages (`Reply`, `Argument`, `Evidence`, `12(2) CPC`).
2. **Geo-Blocked Judicial Portal Lookups:** Official Pakistani court websites (such as the Lahore High Court and Supreme Court of Pakistan) frequently restrict or throttle international cloud server IPs, breaking conventional web-hosted case trackers.
3. **Lack of Authentic Bilingual Legal Resources:** Clients and businesses struggle to find clean, authoritative, copyright-free legal drafts in both **English** and **authentic Pakistani Urdu legal terminology** (*اقرار نامہ، کرایہ نامہ، مختار نامہ خاص، درخواست ضمانت، بیان حلفی*).
4. **Slow Website Maintenance & High IT Dependency:** Updating chambers videos, photo galleries, cooperative housing society directories, or website copy typically requires a developer and manual code redeployment.
5. **Risk of Accidental Data Loss:** Deleting case records or client inquiries in basic CMS dashboards often causes irreversible docket loss with no audit trail.

### Unique Value Proposition (UVP)
Rehmat Law Associates' platform unifies **five enterprise systems into a single zero-subscription, self-hosted architecture**:
- A **high-converting SEO-engineered public legal portal** with an integrated, privacy-hardened **trilingual (English / Roman Urdu / اردو) Chambers Chatbot**.
- A **18-document Bilingual Legal Templates & Court Petitions Hub** (`/downloads` & `/admin/downloads`) with pure client-side MS Word (`.doc`) UTF-8/RTL generation and Print-to-PDF rendering.
- A **Hybrid Cloud + Pakistan-Bridge Court Case Tracking Engine** spanning **25 judicial & cooperative forums**, backed by a 12-hour cache and an optional Lahore Chambers Sync Worker (`court-sync-worker.mjs`).
- A **Password-Guarded Counsel Portal CMS** featuring a 5-KPI Executive Dashboard, RLA Cases Docket, Case Tracker CMS, Inquiries CRM, Cooperative Societies Directory (with bulk import), Gallery & Video CMS, **3-Step Password-Verified Soft-Delete Recycle Bin (`deleted_records`)**, and **Triple-Format Backup & Merge-Restore (JSON, Native Multi-Sheet Excel `.xlsx`, and jsPDF Report)**.
- A **Zero-Code DevOps Live Website Editor** (`/member/login`) allowing authorized editors to click and update text blocks directly on live public pages without touching source code, alongside a **Standalone PWA + Signed Android `.APK` / Play Store `.AAB` Mobile App**.

---

## 2. Current Market Trends & Industry Alignment

The global and South Asian legal-tech landscape is undergoing structural transformation across five major trends—every one of which is directly embedded into this platform's engineering:

| Industry Trend (2025–2027) | Market Reality in Pakistan & South Asia | How Rehmat Law Associates Portal Leads |
|---|---|---|
| **1. Client Self-Service & Radical Transparency** | Modern corporate and overseas Pakistani clients expect 24/7 digital docket visibility rather than manual clerk follow-ups. | Public **Court Case Tracking** (`/track-case`) across 25 forums + structured hearing-date history (`previous_hearing_dates`, `current_hearing_date`, `next_hearing_date`, `case_for`). |
| **2. Bilingual Legal Accessibility (English + Vernacular)** | Pakistani trial courts, revenue authorities (`PLRA`/`BOR`), and property deeds operate heavily in Urdu while superior/corporate forums operate in English. | Dedicated **Bilingual Legal Drafts Hub** (`/downloads`) pairing full English drafts with authentic **Nastaliq RTL Urdu** (`Noto Nastaliq Urdu`) drafts + trilingual **RLA Legal Assistant** chatbot. |
| **3. Mobile-First Legal Access & App Distribution** | Over 80% of Pakistani legal inquiries originate on Android smartphones over variable 3G/4G networks. | **Standalone Mobile App Shell** (native top bar + 4-tab bottom nav), offline-resilient **Service Worker (`sw.js`)**, direct **Signed Android `.APK`** distribution (`/app/Rehmat-Law-Associates.apk`), and **Google Play Store TWA** readiness. |
| **4. Privacy-First Conversational Legal Triage** | Generic third-party AI widgets risk leaking confidential client facts or hallucinating incorrect legal advice. | **Zero-External-Leak Client-Side Chambers Chatbot** with Priority #1 **Sensitive Information Guard** blocking credentials, client records, CNICs, bank data, and personal staff details. |
| **5. Sovereign, Zero-Vendor-Lock-In Cloud Economics** | Per-seat SaaS legal tools (Clio, PracticePanther) cost `$49–$149/user/month` in USD and store sensitive litigation data offshore. | **100% Owned Self-Hosted Stack** (React 19 + Pure PHP 8.2+ PDO + MySQL/MariaDB) running on standard Hostinger Shared Hosting with **zero recurring SaaS seat fees** and one-click JSON/Excel/PDF sovereignty backups. |

---

## 3. Key Business Benefits & ROI (Infographic Summary)

### Quantifiable Operational & Commercial Advantages
- **Up to 70% Reduction in Routine Case-Status Phone Calls:** Clients self-check live hearing dates, bench assignments, and case stages via `/track-case` and interact with the 24/7 trilingual Chambers Chatbot for timings, practice areas, and consultation guidance.
- **Zero Monthly SaaS Licensing Overhead (`$0/user/month`):** Eliminates `$1,500–$4,000+/year` in third-party legal CRM, document library, form builder, and mobile app builder subscriptions; runs entirely on a single Hostinger Shared Hosting plan.
- **High-Intent Organic SEO Lead Engine:** Structured `LegalService` + `LocalBusiness` + `FAQPage` + `BreadcrumbList` + `VideoObject` JSON-LD schemas combined with 18 high-search-volume English/Urdu legal templates drive continuous organic traffic from Lahore, Punjab, and overseas Pakistanis.
- **10x Faster Chambers Publishing & Docket Control:** Advocates and clerks can add/edit cases, attach court order PDFs (up to 10 MB), bulk-import hundreds of Cooperative Housing Societies, upload gallery photos/videos, and export court-ready PDF print sheets in seconds.
- **Zero-Downtime Content Updates:** Authorized DevOps editors can modify live website copy inline (`site_content_overrides`) and revert any single block or full page instantly without running a build or touching PHP/React code.
- **Enterprise-Grade Data Safety & Business Continuity:** Every deletion requires **3-step administrator password re-verification** and archives a full JSON snapshot into `deleted_records` for 1-click restoration—complemented by native **JSON, Multi-Sheet `.xlsx`, and PDF Chambers Backups** with dry-run preview before merge-restore.

---

## 4. Competitive Advantage Matrix

| Capability Dimension | Legacy / Manual Chambers Process | Standard Off-the-Shelf Tools (WordPress / Generic SaaS) | **Rehmat Law Associates Custom Portal (`v4.3`)** |
|---|---|---|---|
| **Multi-Forum Pakistani Case Tracking** | Physical cause-list registers (`diaries`) & manual calls | Not supported natively; requires costly custom plugins | **Native 25-Forum Registry** (LHC + 3 Benches, SCP, FCC, District/Sessions, BOR, Cooperative Courts, PST/FST) + 12-hr cache |
| **Geo-Blocked Court Portal Sync** | Manual browsing on office PC | Fails from overseas cloud servers | **Hybrid Pakistan Sync Worker (`court-sync-worker.mjs`) + Relay Bridge** with MySQL job queue |
| **Bilingual Legal Drafting (EN + اردو)** | Static paper/Word files on one clerk's PC | Rarely bilingual; poor RTL Urdu Word export | **18 Full Original Drafts (36 EN/UR Docs)** with UTF-8 BOM RTL `.doc`, Print/PDF & Counsel Portal library |
| **Mobile App Experience** | None / clumsy mobile browser | Paid `$100+/mo` wrapper or bloated webview | **Native Standalone PWA + Signed Android `.APK` + Play Store `.AAB` TWA** (`com.rehmatlawassociates.app`) |
| **Conversational Website Concierge** | Manual reply during office hours only | Paid chatbot widgets; privacy/leak risks | **Built-in Trilingual Chatbot** (EN / Roman Urdu / اردو) with Priority #1 **Sensitive Data Guard** |
| **Accidental Delete Protection** | Irreversible paper/file loss | Basic 1-click permanent delete | **3-Step Admin Password Verification** + Full JSON Snapshot Archive (`deleted_records`) + 1-Click Restore |
| **Backup & Data Portability** | Manual copying of folders | Complex cPanel/SQL dumps only | **1-Click JSON, Native PHP Multi-Sheet `.xlsx`, & jsPDF Reports** + Preview-Before-Restore Engine |
| **Live Non-Technical Copy Editing** | Call web developer for every text tweak | Heavy page builders slow down Core Web Vitals | **Dedicated DevOps Inline DOM Editor** (`member_users` JWT) with per-block & per-page rollback |
| **Total 3-Year Software Cost** | High hidden labor/opportunity cost | `$3,000 – $12,000+` in SaaS/plugin renewals | **Minimal Hosting Only (`~$50–$150/yr`)** — 100% Owned IP |

---

# PART 2: USER ROLES, FEATURES & FUNCTIONAL WALKTHROUGH

## 5. User Persona & Role-Based Access Control (RBAC) Table

The codebase enforces **five distinct user personas/roles** across **three isolated authentication scopes** (`Public`, `Admin/Counsel Portal` via `rla_admin_jwt`, and `Member/DevOps Editor` via `rla_member_jwt`, plus `X-Sync-Worker-Key` for the distributed Court Sync Worker):

| Role / Persona | Auth Table & Token Scope | Login Route | Permitted Modules & Operations | Explicit Security Restrictions |
|---|---|---|---|---|
| **1. Public Visitor / Client** | Unauthenticated (`Public`) | None required | Browse Home, About, 12 Practice Areas, Legal Insights Videos, Cooperative Societies Directory, Chambers Gallery; search/preview/export 18 English+Urdu Drafts; search public Case Tracker (`40 req / 5 min`); submit Consultation Inquiries (`5 req / 15 min`); converse with RLA Legal Assistant; download Android `.APK` / install PWA. | Zero access to `/admin/*`, `/member/*`, internal notes, client inquiry lists, unpublished cases, `deleted_records`, backups, or upload endpoints. Chatbot blocks all sensitive queries. |
| **2. Super Administrator (`super_admin`)** | `admin_users` (`role = 'super_admin'`, scope `admin`, `rla_admin_jwt`) | `/admin/login` | Full access to all 10 Counsel Portal modules: Executive Overview, RLA Cases Docket (CRUD + PDF upload + publish toggle), Case Tracker CMS (CRUD + live portal lookup/refresh), Inquiries CRM, Legal Drafts Library, Legal Videos CMS (YouTube + MP4 upload), Gallery CMS (Image upload), Cooperative Societies CMS (single + bulk import), Deleted Cases Recycle Bin (restore + permanent purge), Firm Settings & SEO, Triple-Format Backup & Restore, Password Change. | Destructive deletes & permanent purges require live re-verification of administrator password (`verify_admin_password_for_user()`). Login locked after 6 failed attempts / 15 min (`12/IP`). |
| **3. Administrator (`admin`)** | `admin_users` (`role = 'admin'`, scope `admin`, `rla_admin_jwt`) | `/admin/login` | Full Counsel Portal operational management across Cases, Tracker, Inquiries, Videos, Gallery, Societies, Settings, Backup/Restore, and Deleted Cases archive. | Same bcrypt(12) password re-verification for protected deletes, JWT 12-hour TTL, strict `is_active = 1` check on every API request. |
| **4. Chambers Clerk (`clerk`)** | `admin_users` (`role = 'clerk'`, scope `admin`, `rla_admin_jwt`) | `/admin/login` | Docket data entry, hearing-date updates (`previous`, `current`, `next`, `case_for`), court tracker manual sync & clerk notes, inquiry logging, media/society updates within Counsel Portal. | Account must be `is_active = 1` in `admin_users`; every protected delete logs `deleted_by` & `deleted_by_email` audit attribution. |
| **5. DevOps / Member Live Editor (`member`)** | `member_users` (scope `member`, `rla_member_jwt`) | `/member/login` | Activate **Live Edit Mode** directly on public website pages; click any text block to edit inline (`site_content_overrides`); reset individual blocks or full page overrides (`?action=reset-page`). | Strictly isolated from Counsel Portal (`admin_users` endpoints return `401 Unauthorized`). Redirect sanitizer blocks `/admin` escalation (`sanitize_member_redirect()`). |
| **6. Automated Court Sync Worker (`worker`)** | `X-Sync-Worker-Key` header (`COURT_SYNC_WORKER_KEY`) | CLI / Windows Task (`start-court-sync.bat`) | Send worker heartbeats (`court_sync_workers`), poll pending `court_sync_jobs`, submit fetched LHC/SCP case payloads to auto-update `tracked_cases`. | Constant-time `hash_equals()` shared-secret check; cannot access inquiries, settings, auth, backups, or delete operations. |

---

## 6. Module-by-Module Functional Breakdown

### A. Public Website & Client Portal Modules

#### Module 1: Executive Home Portal (`/`)
- **Purpose & Business Logic:** High-authority landing page presenting Rehmat Law Associates' judicial standing, 12 practice domains, featured legal insight videos, 6 auto-linked social channels, official Android APK download banner, and trilingual Legal Assistant chatbot.
- **Key Features & Validations:** Full-bleed LCP-preloaded Hero Stage (`HeroSection.tsx`) with `BOOK A CONSULTATION` and `TRACK YOUR CASE` CTAs; 5 Judicial & Regulatory Forums cards (`Lahore High Court`, `Supreme Court of Pakistan`, `District & Sessions Courts Lahore`, `FBR / ATIR`, `SECP`); 12 Practice Area quick-cards; responsive 3-column `VideoGallerySection`; 6-channel `HomeSocialSection` auto-synced with Admin Settings; `AndroidAppBanner` (auto-hidden in standalone PWA mode); `LegalNoticePopup` first-visit disclaimer.
- **Step-by-Step User Workflow:** Visitor lands on `/` → acknowledges optional legal notice → explores practice areas or videos → downloads Android `.APK` or clicks `Book a Consultation` / `Track Your Case` / floating `Legal Assistant` icon.

> 📸 **[SCREENSHOT PLACEHOLDER: Executive Home Page & Hero Stage — Capture full-width 1440×900 desktop view of `https://rehmatlawassociates.com/` showing top navbar with Download Android APK button, hero partners overlooking Lahore High Court, CTAs, and bottom-right circular Legal Assistant icon]**

---

#### Module 2: Practice Areas & Legal Services (`/services`)
- **Purpose & Business Logic:** Detailed showcase of all **12 legal practice areas** (`PRACTICE_AREAS` in `src/config/practice-areas.ts`) with deep-link anchors (`/services#<slug>`), statutory scope lists, client requirements, and cross-linked related practices.
- **Key Features & Validations:** Sticky jump-navigation subnav (`data-pwa-sticky-subnav="true"`), rich `PracticeAreaCard` sections covering Corporate & Commercial, Constitutional & Writs, Civil & Property, Criminal Defense & Bail, Family & Guardian, Taxation & Customs, Intellectual Property, Regulatory Advisory, Cooperative Housing Societies, Revenue Matters, Service Matters, and Legal Advisory/Drafting/Vetting & Revocation. Direct pre-filled consultation links (`/contact?practiceArea=...`).
- **Step-by-Step User Workflow:** Visitor opens `About → Practice Areas` → uses sticky index bar to jump to a domain (e.g., `#civil-property-litigation`) → reviews legal scope & client requirements → clicks Consultation CTA with practice area pre-selected.

> 📸 **[SCREENSHOT PLACEHOLDER: Practice Areas Directory — Capture `/services` showing the sticky horizontal practice index bar and detailed scope cards for Corporate & Commercial Law and Constitutional & Writ Petitions]**

---

#### Module 3: Bilingual Legal Templates & Court Petitions Hub (`/downloads`)
- **Purpose & Business Logic:** SEO lead-capture and legal empowerment library containing **18 original, copyright-free Pakistani & global legal drafts** in **both English and authentic legal Urdu (`اردو`)** across 6 categories (`Corporate`, `Property`, `Court Petitions`, `Employment`, `Notices & Affidavits`, `Digital`).
- **Key Features & Validations:** Live bilingual keyword search (English + Urdu script); 6 category filter tabs with dynamic counts; global & per-card **`English | اردو`** toggle; `TemplatePreviewModal` highlighting bracketed fill-in fields (`[Date]`, `[CNIC No.]`, `[فریق اول کا نام]`), copy-to-clipboard, pure client-side MS Word (`.doc`) export (`export-draft.ts`) with UTF-8 BOM (`\uFEFF`) + RTL `dir="rtl"` HTML stationery + mandatory bilingual disclaimer; Print/Save PDF engine; non-intrusive `PostDownloadConsultModal` directing users to book advocate review/attestation; visible FAQ accordion synchronized with `FAQPage` JSON-LD schema.
- **Step-by-Step User Workflow:** Visitor opens `/downloads` → searches `"Kiraya Nama"` or `"ضمانت"` → toggles `English` or `اردو` → clicks `Preview Draft` → inspects stationery with highlighted blanks → clicks `Download Word (.doc)` or `Print / PDF` → receives file instantly and sees optional consultation prompt.

> 📸 **[SCREENSHOT PLACEHOLDER: Bilingual Legal Templates Hub & Urdu Preview Modal — Capture `/downloads` grid showing category filter tabs + open `TemplatePreviewModal` toggled to `اردو` demonstrating crisp Nastaliq RTL layout and highlighted fill-in brackets]**

---

#### Module 4: Court Case Tracking Portal (`/track-case`)
- **Purpose & Business Logic:** Client self-service docket lookup across **25 Pakistani courts & cooperative forums** plus the **RLA Cases** consolidated chambers docket.
- **Key Features & Validations:** Forum selector (`TRACKER_FORUM_OPTIONS` — 25 courts + `RLA Cases`), smart search supporting Case Number + Year, Party Name (`Petitioner V/s Respondent`), or full-docket list view; District & Sessions umbrella resolution (`DSC_LHR` automatically links `SESSION_COURT`, `CIVIL_COURT`, `DISTRICT_COURT`, `MODEL_TOWN_COURT`, `JUDICIAL_COMPLEX`); direct **LHC Portal Viewer** (`LhcDirectPortalViewer.tsx`); printable case detail sheet (`print.ts`); server-side rate limiting (`40 requests / 5 minutes / IP`) and 12-hour intelligent cache (`CACHE_WINDOW_SECONDS = 43200`).
- **Step-by-Step User Workflow:** Client opens `/track-case` → selects Court Forum (e.g., `Lahore High Court` or `RLA Cases`) → enters Case Number & Year (or browses RLA docket) → clicks Track Case → views Petitioner vs. Respondent, Bench/Judge, Previous/Current/Next Hearing Dates, `Case For` stage, Outcome, and downloadable Court Order PDF if published.

> 📸 **[SCREENSHOT PLACEHOLDER: Public Court Case Tracking Screen — Capture `/track-case` showing the 25-forum selector dropdown, search input, and a live case result card displaying hearing dates, court status, and printable detail button]**

---

#### Module 5: Cooperative Housing Societies Directory (`/cooperative-societies`)
- **Purpose & Business Logic:** Searchable public reference directory of registered Cooperative Housing Societies across Punjab divisions, districts, and tehsils, reinforcing Rehmat Law Associates' institutional standing before Registrar Cooperative Societies (`RCS`/`DRCS`/`CRCS`/`ARCS`) and LDA.
- **Key Features & Validations:** Live filtering by society name, registration number, division, district, tehsil, address, and operational status (`Functional`, `Non-Functional/Dormant`, `Under Liquidation`, `Liquidated`); paginated table with instant search and color-coded status pills.
- **Step-by-Step User Workflow:** Visitor opens `About → Cooperative Societies` → filters by District (e.g., `Lahore`) or searches society name/reg no. → inspects status badge and registered address → initiates society legal consultation if needed.

> 📸 **[SCREENSHOT PLACEHOLDER: Cooperative Societies Public Directory — Capture `/cooperative-societies` showing search filters, status summary counts, and paginated Punjab society records]**

---

#### Module 6: Legal Insights Videos (`/videos`), Chambers Gallery (`/gallery`), About & Team (`/about`) & Contact (`/contact`)
- **Purpose & Business Logic:** Trust-building media, leadership credentials, and confidential lead capture.
- **Key Features & Validations:**
  - **`/videos` (`VideosPage.tsx`):** Searchable, category-filterable video library supporting both embedded YouTube videos (`isValidYouTubeId`) and self-hosted MP4/WebM uploads from `/uploads/videos/`, emitting `VideoObject` JSON-LD.
  - **`/gallery` (`GalleryPage.tsx`):** Category-filtered (`Tribute`, `Chambers`, `Leadership`, `Counsel`) responsive photo grid (`PhotoGalleryGrid.tsx`) with lightbox modal and dynamic DB-driven images.
  - **`/about` (`AboutPage.tsx`):** Leadership tier (Senior Partner Muhammad Javed Iqbal Qureshi — 26 yrs, LLM; Managing Partner Muhammad Shahid Iqbal Qureshi — 23 yrs, LLB) & Associate Counsel directory (`TEAM_MEMBERS` in `src/config/team.ts`) + firm values.
  - **`/contact` (`ContactPage.tsx`):** Zod-validated `ConsultationForm` (Name, Phone, Email, Practice Area, Message) protected by `5 requests / 15 min / IP` rate limiting + `ContactInfo` with clickable `tel:`, `mailto:`, optional verified Google Maps iframe (`isSafeGoogleMapsEmbedUrl`), and optional SMTP notification email alert.
- **Step-by-Step User Workflow:** Visitor browses team credentials or videos → navigates to `/contact` → fills validated inquiry form → submits securely to `POST /api/consultations.php` → receives instant confirmation toast while inquiry appears live in Counsel Portal with notification badge.

> 📸 **[SCREENSHOT PLACEHOLDER: Contact & Chambers Consultation Page — Capture `/contact` showing the ConsultationForm on the left and Direct Chambers Contact card with Lahore coordinates on the right]**

---

#### Module 7: Privacy-Hardened Trilingual Chambers Chatbot (`ChambersChatbot.tsx`) & Standalone Mobile App Shell (`StandaloneAppShell.tsx`)
- **Purpose & Business Logic:** 24/7 conversational concierge answering questions strictly from public website knowledge in **English, Roman Urdu, and Urdu script (`اردو`)**, paired with a native mobile app UI when opened as an installed PWA or Android TWA `.apk`.
- **Key Features & Validations:**
  - **Priority #1 Sensitive Information Guard (`SENSITIVE_PATTERNS`):** Immediately blocks and refuses requests for admin/DevOps passwords, JWTs, database/server internals, private client records/lists, deleted cases, CNIC/IBAN/payment details, or personal staff/clerk phone/email data.
  - **Lightweight Catalog Architecture (`catalog.ts`):** Matches all 12 practice areas and 18 bilingual drafts using a `~3 KB` catalog index (keeping main bundle slim at `235 KB` gzip) with clickable internal navigation actions.
  - **Standalone Mobile Shell:** Automatically detects `display-mode: standalone`, `navigator.standalone`, `android-app://` TWA referrer, and mobile `?source=pwa` launches—hiding desktop navbar/footer/install prompts and rendering a compact `#0f172a` native top bar (with Back button + More Services drawer) and fixed 4-tab bottom navigation (`Home`, `Practice Areas`, `Drafts & Downloads`, `Contact`).
- **Step-by-Step User Workflow:** Visitor clicks bottom-right circular gold chat icon → types in English/Roman Urdu/Urdu → receives grounded answer with clickable route buttons; or installs Android `.APK` from top navbar / Home banner to experience full-screen standalone mobile UI.

> 📸 **[SCREENSHOT PLACEHOLDER: RLA Legal Assistant Chatbot & Standalone Mobile App View — Capture side-by-side (A) open `RLA Legal Assistant` chat window on desktop and (B) 390×844 mobile standalone app view showing compact top app bar and 4-tab bottom navigation]**

---

### B. Counsel Portal CMS Modules (`/admin/*` — Admin JWT Protected)

#### Module 8: Executive Overview & Command Center (`/admin`)
- **Purpose & Business Logic:** Real-time operational cockpit summarizing chambers workload across inquiries, litigation dockets, tracked cases, and published media.
- **Key Features & Validations:** 5 clickable KPI stat cards (`Total Inquiries`, `Pending Inquiries`, `RLA Cases`, `Active Tracked Cases`, `Published Videos`); interactive **Recharts 14-Day Inquiry Volume Chart** (`InquiryActivityChart.tsx`); two-column live feeds for Recent Consultation Inquiries and Recently Updated Tracked Cases; automatic data refresh via `dataRevision` context counter after any CMS edit or backup restore.
- **Step-by-Step User Workflow:** Admin signs in at `/admin/login` → lands on `/admin` → inspects pending inquiries badge and 14-day trend → clicks any KPI card or sidebar flyout (`RLA` / `Backup` / `Settings`) to drill into operational modules.

> 📸 **[SCREENSHOT PLACEHOLDER: Counsel Portal Executive Overview — Capture `/admin` showing the 5 KPI stat cards, Recharts 14-day inquiry activity chart, recent inquiries/tracked cases tables, and collapsible dark navy sidebar]**

---

#### Module 9: RLA Cases Docket Manager (`/admin/rla-cases`)
- **Purpose & Business Logic:** Full litigation docket management for chambers' own cases with structured party formatting, multi-date hearing history, PDF court-order attachments, and public visibility controls.
- **Key Features & Validations:** Auto-incrementing unique `serial_number` (`nextSerialNumber`); 30-court dropdown (`COURT_NAME_LIST`); separate `petitioner_name` / `respondent_name` with bolding flags (`petitioner_bold`, `respondent_bold`) to highlight the firm's represented party; `referred_by_name` & `referred_by_phone`; chronological `previous_hearing_dates[]` JSON array + `current_hearing_date` + `next_hearing_date`; 8 statutory `case_for` stages (`Reply`, `Notice`, `Argument`, `Proclamation`, `Evidence Plaintiff`, `Evidence Defendant`, `Cross Examination`, `12(2) CPC`); validated PDF upload (`%PDF-` binary signature check, max 10 MB); 1-click Publish/Unpublish toggle; printable court docket sheet; **3-step password-verified archive delete**.
- **Step-by-Step User Workflow:** Admin opens `RLA → RLA Cases` → clicks Add Case → fills court, case no., parties, hearing dates, and attaches PDF order → saves to `POST /api/cases.php?resource=rla` → filters/prints docket or toggles public visibility.

> 📸 **[SCREENSHOT PLACEHOLDER: RLA Cases Docket Manager — Capture `/admin/rla-cases` showing the searchable litigation docket table, status/stage badges, row action matrix, and Add/Edit Case modal with PDF uploader]**

---

#### Module 10: Court Case Tracker CMS & Live Portal Sync (`/admin/tracker`)
- **Purpose & Business Logic:** Manages the 25-forum `tracked_cases` registry and bridges live judicial portal lookups (direct PHP scrape, Pakistan relay, or Lahore Chambers Sync Worker job queue).
- **Key Features & Validations:** Live Lookup (`?action=lookup`) and Refresh (`?action=refresh`) querying LHC/SCP portals or enqueuing jobs into `court_sync_jobs`; displays live worker heartbeat status (`court_sync_workers`); manual clerk entry/override with `clerk_notes` and `source_type` (`manual` vs `court_portal`); unique composite key (`court_code`, `case_number`, `case_year`); password-verified archive deletion.
- **Step-by-Step User Workflow:** Clerk opens `RLA → Case Tracker` → enters Court Code, Case No., and Year → clicks `Fetch Live` (or enters manual hearing data) → reviews synced Bench/Status/Next Date → saves to `tracked_cases` for instant client visibility on `/track-case`.

> 📸 **[SCREENSHOT PLACEHOLDER: Court Case Tracker CMS — Capture `/admin/tracker` showing the live lookup toolbar, forum filter, tracked cases registry table, and manual/portal sync badges]**

---

#### Module 11: Client Consultation Inquiries CRM (`/admin/inquiries`)
- **Purpose & Business Logic:** Central inbox for managing website consultation submissions and logging walk-in/telephone client inquiries.
- **Key Features & Validations:** Status workflow (`pending` → `contacted` → `closed`); live pending counter badge in AdminTopbar bell icon & Sidebar; search by client name/phone/email/practice area; manual walk-in inquiry creation (`POST ?action=create`); private `internal_notes` for conflict checks & appointment notes; printable single-inquiry brief sheet; password-verified archive deletion.
- **Step-by-Step User Workflow:** Admin clicks notification bell or `RLA → Inquiries` → filters `Pending` → opens inquiry details → adds internal counsel notes → updates status to `Contacted` / `Closed` → prints brief sheet for partner review.

> 📸 **[SCREENSHOT PLACEHOLDER: Consultation Inquiries CRM — Capture `/admin/inquiries` showing status filter tabs, pending badge counter, client inquiry table, and internal notes editor]**

---

#### Module 12: Counsel Portal Legal Drafts Library (`/admin/downloads`), Legal Videos CMS (`/admin/videos`), Gallery CMS (`/admin/gallery`) & Cooperative Societies CMS (`/admin/cooperative-societies`)
- **Purpose & Business Logic:** Unified media, directory, and internal drafting suite directly inside the Counsel Portal.
- **Key Features & Validations:**
  - **Legal Drafts (`/admin/downloads`):** Instant advocate access to all 18 English + Urdu templates with search, category tabs, preview modal, `.doc` download, and PDF print (without client lead-capture popups).
  - **Legal Videos (`/admin/videos`):** Supports both YouTube URLs (auto-extracts 11-char `youtube_video_id`) and direct MP4/WebM/MOV uploads up to 50 MB (`/uploads/videos/`), publish toggle, and password-verified delete.
  - **Chambers Gallery (`/admin/gallery`):** Upload JPG/PNG/WebP/GIF images (verified via `finfo` + `getimagesize`, max 10 MB) or link external URLs, configure category (`Tribute`, `Chambers`, `Leadership`, `Counsel`), focal `object_position`, `aspect` (`landscape`/`portrait`), `sort_order`, and clean physical file deletion on remove.
  - **Cooperative Societies (`/admin/cooperative-societies`):** Manage Punjab cooperative society records individually or via **Bulk Import (`POST ?resource=societies&action=bulk`)**, auto-normalizing statuses and supporting full search/filter/export.
- **Step-by-Step User Workflow:** Admin selects module from `RLA` right-side flyout → uploads media or imports records → toggles published state → changes reflect immediately on public pages.

> 📸 **[SCREENSHOT PLACEHOLDER: Chambers Media & Societies CMS — Capture `/admin/gallery` (photo upload & focal controls) and `/admin/downloads` (Counsel Portal internal 18-template bilingual drafting library)]**

---

#### Module 13: Deleted Cases Recycle Bin (`/admin/deleted-cases`), Backup & Restore Flyout, Firm Settings (`/admin/settings`) & DevOps Live Editor (`/member/login`)
- **Purpose & Business Logic:** Governance, disaster recovery, brand/SEO configuration, and zero-code live copy management.
- **Key Features & Validations:**
  - **Deleted Cases Archive (`/admin/deleted-cases`):** Displays every soft-deleted record from `rla_cases`, `tracked_cases`, `inquiries`, and `legal_videos` with full JSON snapshot (`record_data`), deleter attribution (`deleted_by_email`), **1-Click Restore** (`POST ?resource=deleted&action=restore`), and **Password-Verified Permanent Purge** (which also safely cleans up orphaned uploaded PDFs/videos from `/uploads/`).
  - **Triple-Format Backup & Restore (`AdminSidebar` → `Backup` flyout + `BackupRestoreModal.tsx`):** Export complete chambers database as **JSON**, **Native PHP Multi-Sheet Excel (`.xlsx`)** (zero external Composer dependencies!), or **Browser-Generated Executive PDF (`jsPDF` + `jspdf-autotable`)**; upload `.json` or `.xlsx` for non-destructive **Dry-Run Preview** before executing safe `ON DUPLICATE KEY UPDATE` merge-restore.
  - **Firm Settings & SEO (`/admin/settings`):** Edit Firm Name, Tagline, Telephone, Email, Lahore Address, Office Hours, Google Maps Embed URL, all 6 Social Profile URLs (with live Home Screen linked-status preview!), Default SEO Title/Description (with character counters), Footer Disclosure Notice, and Change Administrator Password (`bcrypt` cost 12).
  - **DevOps Live Website Editor (`/member/login`):** Dedicated `member_users` authentication activating `LiveContentEditorProvider` + `dom-content-engine.ts`, letting authorized editors click highlighted text blocks directly on any public page, save overrides to `site_content_overrides`, and reset individual blocks or an entire page instantly.

> 📸 **[SCREENSHOT PLACEHOLDER: Backup & Restore Flyout, Deleted Cases Archive & Firm Settings — Capture `AdminSidebar` Backup flyout (JSON/Excel/PDF cloud download & upload pills) and `/admin/settings` live social profile preview]**

---

# PART 3: SYSTEM ARCHITECTURE & VISUAL DIAGRAMS (Mermaid.js)

## 7. High-Level System Architecture Diagram

```mermaid
flowchart TD
    subgraph ClientTier["Client & Distribution Layer"]
        WebUser["Desktop & Mobile Web Browser"]
        PWAUser["Installed Standalone PWA (sw.js v5)"]
        TWAUser["Android App (.APK / Play Store .AAB TWA)"]
        DevOpsUser["DevOps Inline Content Editor"]
        AdminUser["Counsel Portal Admin / Clerk"]
    end

    subgraph FrontendTier["Frontend SPA Layer (React 19 + Vite 6 + Tailwind 3.4)"]
        Router["React Router v7 + Code-Split Lazy Chunks"]
        PublicUI["Public Portal + 18 Bilingual Drafts + Chatbot"]
        AdminUI["Counsel Portal CMS (Recharts + jsPDF)"]
        LiveEditor["Live DOM Content Editor Engine"]
        SW["Service Worker (Cache-First Assets / Network-First HTML)"]
    end

    subgraph EdgeTier["Hostinger Edge & Apache/LiteSpeed Layer"]
        CDN["Hostinger CDN / HTTPS TLS"]
        HTAccess[".htaccess (301 Apex Redirect, Security Headers, SPA Rewrite, APK MIME)"]
        WellKnown["/.well-known/assetlinks.json + robots.txt + sitemap.xml"]
        APKFile["/app/Rehmat-Law-Associates.apk"]
    end

    subgraph BackendTier["PHP 8.2+ Modular REST API Layer (/api/)"]
        Config["config.php + config.local.php (HS256 JWT, PDO, Rate Limiter)"]
        AuthAPI["auth.php (Admin & Member Auth, Bcrypt)"]
        CasesAPI["cases.php (RLA Docket, 25-Forum Tracker, Sync Queue, Archive)"]
        ConsultAPI["consultations.php (Inquiries CRM + SMTP Alerts)"]
        ContentAPI["content.php (Bootstrap, Settings, Videos, Gallery, Societies, Overrides)"]
        BackupAPI["backup.php (JSON + Native OOXML .xlsx Export & Merge-Restore)"]
        UploadAPI["upload.php (Magic-Byte PDF, Video & Image Validator)"]
    end

    subgraph DataTier["Storage & Persistence Layer"]
        MySQL[("MySQL / MariaDB InnoDB (14 Normalized Tables, utf8mb4)")]
        Uploads["/uploads/{pdfs,videos,images} (PHP Execution Disabled)"]
    end

    subgraph HybridBridge["Hybrid Pakistan Court Sync Bridge (Optional)"]
        Worker["Lahore Chambers Node Worker (court-sync-worker.mjs)"]
        Relay["Pakistan Relay (pakistan-lhc-relay.php)"]
        Courts["Pakistani Judicial Portals (LHC, SCP, District Courts)"]
    end

    WebUser --> CDN
    PWAUser --> SW --> CDN
    TWAUser --> WellKnown
    TWAUser --> SW
    DevOpsUser --> CDN
    AdminUser --> CDN

    CDN --> HTAccess
    HTAccess --> Router
    HTAccess --> WellKnown
    HTAccess --> APKFile
    HTAccess --> AuthAPI
    HTAccess --> CasesAPI
    HTAccess --> ConsultAPI
    HTAccess --> ContentAPI
    HTAccess --> BackupAPI
    HTAccess --> UploadAPI

    Router --> PublicUI
    Router --> AdminUI
    Router --> LiveEditor

    AuthAPI --> Config --> MySQL
    CasesAPI --> Config
    CasesAPI --> UploadAPI
    ConsultAPI --> Config
    ContentAPI --> Config
    ContentAPI --> UploadAPI
    BackupAPI --> Config
    UploadAPI --> Uploads

    Worker -- "X-Sync-Worker-Key Poll/Complete" --> CasesAPI
    CasesAPI -- "Optional HTTP Relay" --> Relay
    Worker --> Courts
    Relay --> Courts
```

---

## 8. End-to-End Multi-Role User Journey Flowchart

```mermaid
flowchart TD
    Start(["Visitor / Staff Opens rehmatlawassociates.com"]) --> DetectMode{"Standalone PWA / Android TWA?"}
    DetectMode -- "Yes" --> MobileShell["Render Native Top App Bar + 4-Tab Bottom Nav"]
    DetectMode -- "No" --> WebShell["Render Desktop/Mobile Navbar + Footer + APK Banner"]

    MobileShell --> RoleChoice{"User Action / Role Path"}
    WebShell --> RoleChoice

    RoleChoice -- "Public Client" --> ClientFlow["Explore 12 Practice Areas, Videos, Gallery, Societies"]
    ClientFlow --> ClientTools{"Client Self-Service Tool"}
    ClientTools -- "Legal Drafts" --> DraftFlow["Search 18 EN/UR Drafts -> Preview -> Export .DOC / PDF"]
    ClientTools -- "Track Case" --> TrackFlow["Select 1 of 25 Forums -> POST /api/cases.php?action=track -> Live/Cached Docket"]
    ClientTools -- "Chatbot" --> BotFlow["Ask in EN / Roman Urdu / Urdu -> Privacy Guard -> Website-Grounded Reply"]
    ClientTools -- "Book Consult" --> InqFlow["Submit ConsultationForm -> Rate Limit Check -> Saved in inquiries"]

    RoleChoice -- "Counsel Portal Staff" --> AdminLogin["POST /api/auth.php?action=login (IP & Account Rate Limit)"]
    AdminLogin --> AdminVerify{"Bcrypt Valid & is_active=1?"}
    AdminVerify -- "No" --> LockCheck["Increment rate_limits (Lock after 6 fails / 15m)"]
    AdminVerify -- "Yes" --> IssueAdminJWT["Set HttpOnly HS256 Cookie (rla_admin_jwt, 12h TTL)"]
    IssueAdminJWT --> Dashboard["Executive Overview (/admin): 5 KPIs + 14-Day Recharts"]
    Dashboard --> AdminOps{"Admin Operation"}
    AdminOps -- "Docket / Tracker" --> CaseMgmt["Manage RLA Cases + PDF Upload / Live Court Lookup"]
    AdminOps -- "CRM / Media / Societies" --> ContentMgmt["Inquiries Status / Videos / Gallery / Bulk Societies / Settings"]
    AdminOps -- "Delete Record" --> SafeDelete["3-Step Password Re-Verify -> JSON Snapshot to deleted_records -> 1-Click Restore"]
    AdminOps -- "Backup / Restore" --> BackupOps["Download JSON / .XLSX / PDF OR Upload Preview -> Safe Merge-Restore"]

    RoleChoice -- "DevOps Editor" --> MemberLogin["POST /api/auth.php?action=member-login -> rla_member_jwt"]
    MemberLogin --> EditToggle["Enable Live Edit Mode on Public Pages"]
    EditToggle --> DomEdit["Click Text Block -> POST /api/content.php?resource=overrides -> Live DB Update"]
```

---

## 9. Database Schema & ERD (Entity-Relationship Diagram)

### Mermaid Entity-Relationship Diagram (All 14 MySQL InnoDB Tables)

```mermaid
erDiagram
    admin_users ||--o{ member_users : "created_by"
    admin_users ||--o{ site_settings : "updated_by"
    admin_users ||--o{ inquiries : "reviewed_by"
    admin_users ||--o{ rla_cases : "created_by / updated_by"
    admin_users ||--o{ tracked_cases : "updated_by"
    admin_users ||--o{ legal_videos : "created_by"
    admin_users ||--o{ deleted_records : "deleted_by"
    admin_users ||--o{ court_sync_jobs : "requested_by"
    admin_users ||--o{ cooperative_societies : "created_by / updated_by"
    member_users ||--o{ site_content_overrides : "updated_by"

    admin_users {
        char36 id PK
        char36 user_id UK
        varchar email UK
        varchar password_hash
        varchar full_name
        enum role "super_admin|admin|clerk"
        tinyint is_active
        datetime created_at
    }

    member_users {
        char36 id PK
        char36 user_id UK
        varchar email UK
        varchar password_hash
        varchar full_name
        tinyint is_active
        char36 created_by FK
    }

    site_settings {
        varchar id PK "default"
        varchar firm_name
        varchar tagline
        varchar phone
        varchar email
        varchar office_address
        varchar office_hours
        varchar linkedin_url
        varchar facebook_url
        varchar youtube_channel_url
        varchar instagram_url
        varchar tiktok_url
        varchar seo_default_title
        char36 updated_by FK
    }

    inquiries {
        char36 id PK
        varchar full_name
        varchar phone
        varchar email
        varchar practice_area
        text message
        enum status "pending|contacted|closed"
        text internal_notes
        char36 reviewed_by FK
        datetime created_at
    }

    rla_cases {
        char36 id PK
        bigint serial_number UK
        enum court_code "25 Forums"
        varchar court_name
        varchar case_number
        varchar case_title
        varchar petitioner_name
        varchar respondent_name
        date current_hearing_date
        date next_hearing_date
        enum case_for "8 Statutory Stages"
        varchar pdf_url
        tinyint is_published
        char36 created_by FK
        char36 updated_by FK
    }

    tracked_cases {
        char36 id PK
        enum court_code UK
        varchar case_number UK
        char4 case_year UK
        varchar court_name
        varchar case_title
        varchar next_hearing_date
        varchar bench_judge
        varchar case_status
        enum source_type "manual|court_portal"
        datetime last_synced_at
        char36 updated_by FK
    }

    legal_videos {
        char36 id PK
        varchar title
        varchar youtube_url
        varchar youtube_video_id
        varchar video_url
        varchar video_storage_path
        varchar category
        tinyint is_published
        char36 created_by FK
    }

    gallery_items {
        varchar id PK
        varchar title
        varchar subtitle
        enum category "Tribute|Chambers|Leadership|Counsel"
        varchar src
        varchar object_position
        enum aspect "landscape|portrait"
        int sort_order
        tinyint is_published
    }

    cooperative_societies {
        char36 id PK
        int serial_number
        varchar name
        varchar registration_no
        varchar division
        varchar district
        varchar tehsil
        varchar address
        varchar society_status
        tinyint is_published
        char36 created_by FK
    }

    deleted_records {
        char36 id PK
        enum source_table
        char36 source_record_id
        bigint serial_number
        varchar case_number
        varchar title
        longtext record_data "JSON Snapshot"
        char36 deleted_by FK
        varchar deleted_by_email
        datetime deleted_at
    }

    site_content_overrides {
        char36 id PK
        varchar page_path UK
        varchar block_key UK
        varchar tag_name
        mediumtext original_text
        mediumtext edited_text
        char36 updated_by FK
    }

    court_sync_workers {
        varchar worker_id PK
        varchar label
        datetime last_seen_at
        longtext metadata "JSON"
    }

    court_sync_jobs {
        char36 id PK
        enum court_code
        varchar case_number
        char4 case_year
        tinyint auto_save
        enum status "pending|processing|completed|not_found|failed"
        longtext result_payload "JSON"
        char36 requested_by FK
        datetime completed_at
    }

    rate_limits {
        varchar bucket_key PK
        int hits
        datetime window_expires_at
    }
```

### Complete 14-Table Database Dictionary

| # | Table Name | Primary Key | Unique / Foreign Keys & Key Indexes | Purpose & Data Domain |
|---|---|---|---|---|
| 1 | `admin_users` | `id` (`CHAR(36)`) | `UK(user_id)`, `UK(email)`, `IDX(user_id, is_active)` | Counsel Portal administrators, partners, and clerks (`super_admin`, `admin`, `clerk`) with bcrypt hashes. |
| 2 | `member_users` | `id` (`CHAR(36)`) | `UK(user_id)`, `UK(email)`, `FK(created_by -> admin_users.user_id)` | Isolated DevOps Live Website Editor accounts authorized solely for inline DOM copy updates. |
| 3 | `site_settings` | `id` (`'default'`) | `FK(updated_by -> admin_users.user_id)` | Singleton firm identity, contact details, Google Maps embed, 6 social URLs (`instagram_url`/`tiktok_url` auto-migrated), SEO defaults & legal disclosure notice. |
| 4 | `inquiries` | `id` (`CHAR(36)`) | `FK(reviewed_by -> admin_users.user_id)`, `IDX(status, created_at, practice_area)` | Client consultation submissions & walk-in inquiries with CRM workflow (`pending`/`contacted`/`closed`) & internal notes. |
| 5 | `rla_cases` | `id` (`CHAR(36)`) | `UK(serial_number)`, `FK(created_by/updated_by -> admin_users.user_id)`, `IDX(court_code, case_number, next_hearing_date)` | Full RLA chambers litigation docket across 25 courts, structured petitioner/respondent bolding, JSON `previous_hearing_dates`, 8 `case_for` stages, and PDF attachments. |
| 6 | `tracked_cases` | `id` (`CHAR(36)`) | `UK(court_code, case_number, case_year)`, `FK(updated_by -> admin_users.user_id)` | Cached & manually managed public court tracker registry supporting 12-hour live portal sync TTL & clerk overrides. |
| 7 | `legal_videos` | `id` (`CHAR(36)`) | `FK(created_by -> admin_users.user_id)`, `IDX(is_published, category, youtube_video_id)` | Legal Insights briefings supporting YouTube embeds and locally uploaded MP4/WebM media files. |
| 8 | `gallery_items` | `id` (`VARCHAR(100)`) | `IDX(is_published, sort_order)` | Chambers photo gallery records with focal `object_position`, `object_fit`, `aspect`, and ordered display. |
| 9 | `cooperative_societies` | `id` (`CHAR(36)`) | `IDX(is_published, serial_number, name)`, `IDX(division, district, tehsil, society_status)` | Punjab Cooperative Housing Societies directory supporting single CRUD and bulk import. |
| 10 | `deleted_records` | `id` (`CHAR(36)`) | `FK(deleted_by -> admin_users.user_id)`, `IDX(source_table, deleted_at)` | Soft-delete compliance archive storing complete JSON snapshots (`record_data`) of archived cases, inquiries & videos for 1-click restoration. |
| 11 | `site_content_overrides` | `id` (`CHAR(36)`) | `UK(page_path, block_key)`, `IDX(updated_by)` | Persists live inline DevOps text edits keyed by route path & DOM block key, enabling surgical rollback. |
| 12 | `court_sync_workers` | `worker_id` (`VARCHAR(120)`) | `IDX(last_seen_at)` | Tracks live heartbeat status and metadata of Lahore chambers bridge workers (`court-sync-worker.mjs`). |
| 13 | `court_sync_jobs` | `id` (`CHAR(36)`) | `FK(requested_by -> admin_users.user_id)`, `IDX(status, created_at)` | Asynchronous job queue coordinating court portal lookup tasks between Hostinger PHP and Pakistan sync workers. |
| 14 | `rate_limits` | `bucket_key` (`VARCHAR(191)`) | `IDX(window_expires_at)` | MySQL-backed sliding/fixed window rate-limiter for shared hosting (zero Redis required) protecting login, case tracking, and inquiries. |

---

# PART 4: BACKEND, API & SECURITY SPECIFICATIONS

## 10. Technology Stack Breakdown Table

| Layer | Technology / Package | Exact Version (`package.json` / Runtime) | Architectural Role |
|---|---|---|---|
| **UI Framework** | `react` & `react-dom` | `^19.3.1` | Concurrent React 19 SPA with lazy-loaded route code-splitting |
| **Language & Type Safety** | `typescript` (`tsc --noEmit`) | `^5.7.3` | Strict compile-time validation across 100+ modules & DB schemas |
| **Build Tool & Dev Proxy** | `vite` + `@vitejs/plugin-react` | `^6.3.5` (Runtime `6.4.6`) | Ultra-fast HMR, relative `./` Hostinger asset paths, Rollup vendor manualChunks (`react-vendor`, `charts-vendor`, `pdf-vendor`, `motion-vendor`) |
| **Routing** | `react-router-dom` | `^7.5.0` | Client-side SPA routing for 9 public routes, DevOps login & 10 protected Counsel Portal routes |
| **Styling & Design System** | `tailwindcss` + `postcss` + `autoprefixer` + `clsx` + `tailwind-merge` + `class-variance-authority` | Tailwind `^3.4.19`, CVA `^0.7.1`, `tailwind-merge` `^3.0.1` | Editorial Midnight Navy (`#0A1128`), Champagne Gold (`#C5A059`), & Ivory (`#FAF9F6`) theme + `Noto Nastaliq Urdu` RTL typography |
| **Forms & Validation** | `react-hook-form` + `@hookform/resolvers` + `zod` | RHF `^7.55.0`, Zod `^4.6.7` | Unified schema validation across consultation forms, case dockets, settings & auth |
| **Data Viz, Motion & UX** | `recharts`, `framer-motion`, `lucide-react`, `sonner`, `date-fns` | Recharts `^3.11.3`, Framer Motion `^12.4.7`, Lucide `^1.89.0`, Sonner `^2.0.8`, date-fns `^4.1.0` | 14-day analytics chart, micro-animations, crisp SVG iconography, toast notifications |
| **Client Document & PDF Export** | `jspdf` + `jspdf-autotable` + Custom UTF-8 BOM Word Engine | jsPDF `^4.2.1`, AutoTable `^5.0.9` | Chambers PDF backup reports + instant bilingual `.doc` & print-to-PDF legal draft generation |
| **Backend Runtime & API** | **Pure PHP 8.2+ (Strict Types)** + PDO MySQL | PHP `8.2+` (Zero Composer deps) | 7 modular REST controllers (`~7,325+` LOC) including native HS256 JWT & native OOXML `.xlsx` generator |
| **Database Engine** | **MySQL / MariaDB (InnoDB)** | `utf8mb4_unicode_ci` | 14 relational tables with prepared statements, FKs, composite unique keys & JSON columns |
| **Web Server & Hosting** | **Hostinger Shared Hosting** (Apache / LiteSpeed + CDN) | `.htaccess` + `mod_rewrite` / `mod_deflate` / `mod_headers` | Canonical 301 HTTPS/apex routing, Gzip compression, immutable asset caching, APK MIME streaming |
| **PWA & Android Mobile** | Web App Manifest + Service Worker + **PWABuilder TWA** | `sw.js` (`v5`), `com.rehmatlawassociates.app` | Standalone mobile UI shell, offline fallback screen, verified `assetlinks.json`, signed `.APK` & `.AAB` |
| **Automation & DevOps** | Node.js Auto-Versioning (`scripts/sync-version.mjs`) + Pakistan Sync Worker (`scripts/court-sync-worker.mjs`) | Node.js `>=18` | SHA-256 source-fingerprint version bumping (`version.json` `v4.3`) + bridged live court lookup daemon |

---

## 11. Complete API Reference Table

All backend endpoints reside under `/api/*.php`, return `application/json; charset=utf-8` (except `.xlsx` binary download), emit `X-Robots-Tag: noindex, nofollow`, and enforce strict CORS & authentication headers.

| Endpoint & Query | HTTP Method | Auth / Rate Limit | Request Payload / Params | Response Structure |
|---|---|---|---|---|
| `/api/auth.php?action=health` | `GET` | Public | None | `{ status: "ok", service, timestamp }` |
| `/api/auth.php?action=me` | `GET` | Optional `rla_admin_jwt` | Cookie or `Authorization: Bearer` | `{ authenticated, user, pendingInquiriesCount }` |
| `/api/auth.php?action=login` | `POST` | Public (`12/IP`, `6/acct` per 15m) | `{ email/username, password, redirectTo? }` | Sets `HttpOnly` `rla_admin_jwt`; `{ success, data: { token, redirectUrl, user } }` |
| `/api/auth.php?action=logout` | `POST` | Public | None | Clears `rla_admin_jwt` cookie; `{ success: true }` |
| `/api/auth.php?action=verify-password` | `POST` | **Admin JWT** | `{ password }` | `{ success: true }` or `403` (Step 2 of 3-Step Protected Delete) |
| `/api/auth.php?action=change-password` | `POST` | **Admin JWT** | `{ currentPassword, newPassword (>=8 chars) }` | Updates bcrypt(12) hash; `{ success: true, message }` |
| `/api/auth.php?action=member-login` | `POST` | Public (`12/IP`, `6/acct` per 15m) | `{ email/username, password, redirectTo? }` | Sets `HttpOnly` `rla_member_jwt`; `{ success, data: { token, redirectUrl, editor } }` |
| `/api/auth.php?action=member-session` | `GET` | Optional `rla_member_jwt` | Cookie / Bearer | `{ active, editor, overrides[] }` |
| `/api/auth.php?action=member-activate` / `member-logout` | `POST` | Member JWT / Public | `{ redirectTo? }` / None | Activates inline editor redirect or clears `rla_member_jwt` |
| `/api/cases.php?action=track` | `POST` / `GET` | Public (`40 req / 5 min / IP`) | `{ forumCode, caseNumber?, caseYear?, query? }` | `CaseTrackApiResponse` (`found`, `mode`, `source`, `record`, `records[]`, `additionalMatches[]`) |
| `/api/cases.php?action=lhc-health` | `GET` | Public | None | Live LHC connectivity & worker health diagnostics |
| `/api/cases.php?action=worker-heartbeat` / `worker-poll` / `worker-complete` | `POST` | **`X-Sync-Worker-Key`** | Worker ID, metadata / Job ID & court result JSON | Updates `court_sync_workers`, claims pending `court_sync_jobs`, persists to `tracked_cases` |
| `/api/cases.php?action=dashboard` | `GET` | **Admin JWT** | None | `DashboardMetrics` (5 KPI totals, 14-day `inquiryTrend[]`, `recentInquiries[]`, `recentTrackedCases[]`) |
| `/api/cases.php?resource=rla` | `GET` / `POST` / `PUT` / `PATCH` / `DELETE` | **Admin JWT** (Delete: + `adminPassword`) | Pagination/search (`GET`), multipart PDF or JSON (`POST`/`PUT`), `isPublished` (`PATCH`), `{ id, adminPassword }` (`DELETE`) | Paginated `rla_cases` + `nextSerialNumber`; created/updated row; soft-archive to `deleted_records` |
| `/api/cases.php?resource=tracked` | `GET` / `POST` / `PUT` / `DELETE` | **Admin JWT** (Delete: + `adminPassword`) | Supports `?action=lookup` & `?action=refresh` for live court sync | Paginated `tracked_cases` or live-synced record |
| `/api/cases.php?resource=deleted` | `GET` / `POST` (`?action=restore`) / `DELETE` | **Admin JWT** (Purge: + `adminPassword`) | `{ id }` (`restore`), `{ id, adminPassword }` (`DELETE`) | Lists archived snapshots, restores into origin table, or permanently purges record + uploaded files |
| `/api/consultations.php` | `POST` | Public (`5 req / 15 min / IP`) | `{ fullName, phone, email?, practiceArea?, message }` | Saves inquiry, triggers optional CRLF-hardened SMTP email alert; `{ success, id }` |
| `/api/consultations.php` | `GET` / `POST?action=create` / `PUT` / `PATCH` / `DELETE` | **Admin JWT** (Delete: + `adminPassword`) | `?status=&search=&page=&pageSize=`, status/notes update, password delete | Paginated inquiries, updated record, or archived deletion |
| `/api/content.php?resource=bootstrap` | `GET` | Public (30s cache) | None | Combined `{ settings, overrides[], latestVideos[] }` + auto-migrates legacy SEO/social columns |
| `/api/content.php?resource=settings` | `GET` / `PUT` / `POST` | Public / **Admin JWT** (write) | Firm identity, contact, 6 social URLs, SEO defaults, disclosure notice | Normalized `SiteSettingsRow` (validates `http/https` social URLs) |
| `/api/content.php?resource=videos` | `GET` / `POST` / `PUT` / `DELETE` | Public (`scope=admin` & writes: **Admin JWT**) | YouTube URL or multipart video (<=50 MB), category, description; password delete | Paginated `legal_videos` + categories |
| `/api/content.php?resource=gallery` | `GET` / `POST` / `PUT` / `DELETE` | Public (`scope=admin` & writes: **Admin JWT**) | Multipart image (<=10 MB) or URL, category, `objectPosition`, `sortOrder` | Published/all `gallery_items`; cleans deleted file from `/uploads/images/` |
| `/api/content.php?resource=societies` | `GET` / `POST` / `PUT` / `DELETE` | Public (`scope=admin` & writes: **Admin JWT**) | Filters (`search`, `division`, `district`, `status`), single record or `?action=bulk` array | Paginated `cooperative_societies` + bulk import counts |
| `/api/content.php?resource=overrides` | `GET` / `POST` / `PUT` / `DELETE` | Public (`GET`) / **Member JWT** (write/delete) | `{ pagePath, blockKey, tagName, originalText, editedText }` or `?action=reset-page` | Live inline DOM text override persistence & rollback |
| `/api/backup.php?format=json\|excel` | `GET` | **Admin JWT** | `format=json` or `format=excel` | Complete JSON backup or native multi-sheet OOXML `.xlsx` binary workbook |
| `/api/backup.php` | `POST` | **Admin JWT** | Multipart `.json` or `.xlsx` file + `mode=preview\|restore` | Dry-run record diff preview or safe `ON DUPLICATE KEY UPDATE` merge-restore |
| `/api/upload.php` | `POST` / `DELETE` | **Admin JWT** | Multipart `file` + `type=pdf\|video\|image` | Validated `/uploads/{pdfs,videos,images}/<sanitized-random-name>` URL & metadata |

---

## 12. Security, Performance & Optimization Audit

### Verified Security Controls Built Into the Codebase
1. **Pure-PHP HS256 JWT & Cookie Hardening (`config.php`):** Tokens signed via `hash_hmac('sha256')`, verified with timing-safe `hash_equals()`, delivered in `HttpOnly`, `SameSite=Lax`, auto-`Secure` (on HTTPS) cookies with strict 12-hour TTL (`43,200s`) and strict scope separation (`admin` vs `member`).
2. **Bcrypt Cost-12 Password Hashing & Re-Verification (`auth.php`):** All passwords hashed with `PASSWORD_BCRYPT` (`cost => 12`); destructive deletes across Cases, Tracked Cases, Inquiries, Videos, and Deleted Archive require live server-side password re-entry (`verify_admin_password_for_user()`).
3. **100% Parameterized PDO Queries:** All MySQL queries across 7 PHP services use strict prepared statements (`PDO::ATTR_EMULATE_PREPARES => false`), eliminating SQL injection vectors; search wildcards (`%`, `_`) are explicitly escaped.
4. **MySQL-Backed Brute-Force & Spam Rate Limiting (`rate_limits`):** Enforces dual IP (`12/15m`) + per-account (`6/15m`) login throttling, `5/15m` consultation spam protection, and `40/5m` public tracker throttling without needing Redis.
5. **Defense-in-Depth File Upload Validation (`upload.php` + `public/uploads/.htaccess`):** Enforces strict extension whitelists, `finfo` MIME detection, `%PDF-` binary header magic-byte check, `@getimagesize()` image validation, size caps (10 MB PDF/image, 50 MB video), cryptographically randomized filenames (`random_bytes(6)`), and Apache `php_flag engine off` + script denial inside `/uploads/`.
6. **HTTP & Infrastructure Hardening (`public/.htaccess` & `consultations.php`):** Enforces HTTPS & canonical non-`www` 301 redirect, blocks direct access to dotfiles (`.env`, `.git`, `.htaccess` except `/.well-known/`), `config*.php`, `.sql`, and `.log` files; sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`; strips CR/LF headers in SMTP notification alerts.
7. **Chatbot Sensitive-Data Isolation (`chambers-assistant.ts`):** Priority #1 regex shield blocks disclosure of credentials, client case lists, deleted records, CNIC/bank info, system internals, and private staff/clerk contact details.

### Verified Performance & Core Web Vitals Optimizations
- **Aggressive Code Splitting (`vite.config.js` + `App.tsx`):** Public visitors never download Admin CMS, Recharts (`426 KB`), jsPDF (`422 KB`), html2canvas (`202 KB`), or full bilingual template document bodies (`export-draft`: `213 KB`). Moving chatbot matching onto the `~3 KB` `catalog.ts` index shaved **~190 KB** off the main bundle (`235 KB` gzip).
- **LCP & CLS Engineering:** Primary hero photo preloaded (`fetchpriority="high"`), Google Fonts preconnected, explicit `width` & `height` attributes on every `<img>` tag, lazy loading for below-the-fold images, and Gzip/Deflate + 1-year `immutable` caching for hashed Vite bundles.
- **PWA Offline Resilience (`sw.js` `v5`):** Cache-First strategy for immutable assets/icons/fonts, Network-First with branded `#0f172a` offline fallback for HTML navigation, and direct bypass for `/api/`, `/uploads/`, `/app/`, and `/.well-known/`.

### Future Scaling Recommendations
- **Redis / Memcached Session & Rate-Limit Cache:** When traffic exceeds 50,000+ monthly requests, migrate `rate_limits` and 12-hour court tracker cache from MySQL to Redis on VPS/Cloud hosting.
- **Automated Off-Site Nightly S3/Backblaze Backups:** Pair the built-in Counsel Portal JSON/Excel backup with a Hostinger cron job exporting `mysqldump` + `/uploads/` nightly to encrypted off-site object storage.
- **Full-Text MySQL Indexes (`FULLTEXT`):** Add `FULLTEXT` indexes on `rla_cases` and `cooperative_societies` once records exceed 25,000+ rows for sub-20ms search latency.

---

# PART 5: DEPLOYMENT, SETUP & MAINTENANCE GUIDE

## 13. Local Installation & Environment Setup (5-Minute Quickstart)

### Prerequisites
- **Node.js** `v18+` (recommended `v20+`) and `npm`
- **PHP** `8.2+` (with `pdo_mysql`, `fileinfo`, `zip`, `mbstring`, `curl` extensions)
- **MySQL 8.0+ / MariaDB 10.6+** (XAMPP, Laragon, or Docker)

### Step-by-Step Local Setup
```bash
# 1. Clone repository and install frontend dependencies
git clone <repository-url> RLA-AG
cd RLA-AG
npm install

# 2. Import the complete 14-table database schema into MySQL
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS rehmatlaw CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p rehmatlaw < HOSTINGER_COMPLETE_DB.sql

# 3. Create untracked backend secret file: public/api/config.local.php (NEVER commit!)
#    and frontend environment file: .env.local (templates below)

# 4. Start local PHP API server on port 8787 (matches vite.config.js proxy)
php -S 127.0.0.1:8787 -t public

# 5. In a second terminal, start Vite frontend dev server (http://localhost:5173)
npm run dev

# 6. Run TypeScript check & production build (auto-bumps version.json)
npm run typecheck && npm run build
```

### Environment Variable Templates (No Real Secrets)

**Frontend (`.env.local`):**
```env
VITE_SITE_URL=https://rehmatlawassociates.com
VITE_PHP_PROXY_TARGET=http://127.0.0.1:8787
VITE_FIRM_PHONE=+92-300-4580897
VITE_FIRM_EMAIL=counsel@rehmatlawassociates.com
VITE_FIRM_ADDRESS=Lahore, Punjab, Pakistan
```

**Backend (`public/api/config.local.php`):**
```php
<?php
define('DB_HOST', 'localhost');
define('DB_PORT', '3306');
define('DB_NAME', 'your_mysql_database_name');
define('DB_USER', 'your_mysql_username');
define('DB_PASS', 'your_strong_mysql_password');
define('JWT_SECRET', 'generate_a_unique_64_char_random_hex_string_here');
define('SITE_URL', 'https://rehmatlawassociates.com');
define('COURT_SYNC_WORKER_KEY', 'optional_64_char_secret_for_lahore_worker');
```

**Optional Pakistan Court Sync Worker (`.env.worker`):**
```env
RLA_API_BASE_URL=https://rehmatlawassociates.com/api
RLA_COURT_SYNC_WORKER_KEY=matching_64_char_worker_key
RLA_WORKER_ID=lahore-chambers-pc-01
```

---

## 14. Production Deployment & Backup Checklist (Hostinger Shared Hosting)

### Deployment Procedure (`hostinger_upload.zip` → `public_html/`)
1. **Build & Verify Locally:** Run `npm run typecheck`, `php -l public/api/*.php`, and `npm run build` (auto-updates `version.json` and copies `public/` into `dist/`).
2. **Package POSIX Zip:** Compress `dist/` contents using forward-slash (`/`) paths including dotfiles (`.htaccess`, `uploads/.htaccess`, `.well-known/assetlinks.json`) into `hostinger_upload.zip`.
3. **Upload & Extract:** Upload `hostinger_upload.zip` into Hostinger `public_html/` → **Extract** directly into `public_html/` → delete the zip archive.
4. **Verify Protected Server Files Remain Intact:**
   - `public_html/api/config.local.php` (live MySQL credentials + 64-char `JWT_SECRET`)
   - `public_html/app/Rehmat-Law-Associates.apk` (signed Android APK installer)
   - `public_html/.well-known/assetlinks.json` (live SHA-256 TWA fingerprint)
   - `public_html/google9a7c0998702330de.html` (Google Search Console verification)
   - `public_html/uploads/` (permissions `755`, files `644`, with `uploads/.htaccess` active)
5. **Flush Cache & Verify:** Click **Hostinger hPanel → Performance → CDN → Flush cache**, then confirm HTTP 200 on `/`, `/downloads`, `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, `/.well-known/assetlinks.json`, and `/app/Rehmat-Law-Associates.apk`.

### Routine Backup & Maintenance Schedule
| Frequency | Action | Tool / Mechanism |
|---|---|---|
| **Weekly** | Export full chambers backup in **JSON** + **Excel (`.xlsx`)** and store offline/Google Drive | Counsel Portal Sidebar → **Backup → JSON / Excel Cloud Download** |
| **Monthly** | Review & purge verified obsolete entries in **Deleted Cases Archive**; rotate logs | Counsel Portal → `RLA → Deleted Cases` & Hostinger Error Logs |
| **Quarterly** | Rotate admin passwords (`bcrypt` cost 12) and verify Google Search Console Core Web Vitals | Counsel Portal → `Settings` & Google Search Console |
| **On App Release** | Re-package `.apk`/`.aab` if manifest/icons change and verify Play App Signing SHA-256 in `assetlinks.json` | PWABuilder + Google Play Console → App Integrity |

---

## 15. Future Roadmap & V2 Commercial Enhancements

To evolve this platform from a flagship chambers portal into a multi-branch legal-tech product or SaaS-ready suite, the recommended **Phase 2 Roadmap** includes:

1. **Client Portal & Authenticated Case Vault (V2.0):** Dedicated client OTP/email login allowing retained clients to privately download stamped pleadings, court orders, fee invoices, and hearing-date SMS/email reminders.
2. **LLM-Powered Bilingual Legal Drafting Co-Pilot (V2.1):** Optional RAG-backed Pakistani statute & case-law assistant (PLD/SCMR/CLC citation helper) integrated inside Counsel Portal `/admin/downloads` to auto-populate bracketed clauses from structured client intake forms.
3. **Google Play Store & Apple App Store Production Launch (V2.2):** Publish the generated `com.rehmatlawassociates.app` `.aab` bundle on Google Play Store (with push notifications for next hearing dates via Web Push / FCM) and package an iOS WKWebView wrapper for the Apple App Store.
4. **Automated Cause-List Alerts & Calendar Sync (V2.3):** Daily morning cause-list digest emailed to partners & clerks summarizing all `rla_cases` and `tracked_cases` scheduled for `today` and `tomorrow` with `.ics` Google/Outlook calendar sync.
5. **Billing, Retainer & Fee Ledger Module (V2.4):** Track client retainers, court-fee disbursements, installment schedules, and branded PDF fee receipts linked directly to `rla_cases.id`.
6. **Multi-Office / Multi-Chamber SaaS Mode (V3.0):** Introduce `tenant_id` scoping across tables to commercialize the platform as a white-label digital chambers system for law firms across Pakistan.

---

*End of VVIP Master Documentation — Rehmat Law Associates Enterprise Legal Portal (`v4.3`)*
