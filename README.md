# FirmExpo Ecom — ecom.firmexpo.com

B2B sourcing marketplace for heavy materials and industrial equipment, built for FirmExpo. Buyers select the products they need, send one request for quotation (RFQ) to up to 20 matching dealers, compare quotes, message dealers and award the deal. There is no direct checkout — every order starts as a quote request.

The app is a standalone Next.js 15 application with its own PostgreSQL database (`firmexpo_ecom`), separate from the main firmexpo.com website. Dealers are synced one-way (read-only) from the website's database (`firmexpo`) into the marketplace.

## Tech stack

- Next.js 15.5 (App Router, server actions, Turbopack) on port 3001
- React 19, TypeScript, Tailwind CSS v4
- Prisma 6 with PostgreSQL (`pg` driver for the dealer sync)
- Session-cookie authentication with bcrypt password hashes
- Zod validation, Nodemailer (optional SMTP)
- Fonts bundled locally via `@fontsource/manrope` and `@fontsource/inter`

## Quick start

```bash
npm install                 # installs dependencies and generates the Prisma client
npx prisma db push          # create/update tables in firmexpo_ecom
npm run db:seed             # admin user, demo buyer, demo dealers, demo products, initial dealer sync
npm run sync:dealers        # (optional) re-run the dealer sync from firmexpo.com
npm run dev                 # http://localhost:3001
```

Requires a reachable PostgreSQL server with both `firmexpo` (source, read-only) and `firmexpo_ecom` (app) databases. Copy `.env.example` to `.env` and fill in the values first.

### Demo accounts (from the seed)

| Role   | Email                                       | Password       | Lands on    |
| ------ | ------------------------------------------- | -------------- | ----------- |
| Admin  | `admin@firmexpo.com`                        | `Admin@1234`   | `/admin`    |
| Buyer  | `buyer@demo.firmexpo.com`                   | `Buyer@1234`   | `/account`  |
| Dealer | `sales@northbridge-industrial.example`      | `Dealer@1234`  | `/dealer`   |

Seeded credentials come from `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DEMO_BUYER_PASSWORD` and `DEMO_DEALER_PASSWORD` in `.env`. Dealers synced from firmexpo.com can sign in with their synced email or claim their account at `/register?tab=dealer` by setting a password.

## Scripts

| Command                | What it does                                                             |
| ---------------------- | ------------------------------------------------------------------------ |
| `npm run dev`          | Start the dev server on port 3001 (Turbopack)                            |
| `npm run build`        | Production build                                                         |
| `npm run start`        | Start the production server on port 3001                                 |
| `npm run typecheck`    | `tsc --noEmit`                                                           |
| `npm run lint`         | ESLint (`eslint-config-next`)                                            |
| `npm run db:push`      | Push `prisma/schema.prisma` to `DATABASE_URL`                            |
| `npm run db:seed`      | Idempotent seed: admin, demo buyer, demo dealers/products, reviews       |
| `npm run sync:dealers` | Run the firmexpo.com → ecom dealer sync and print the JSON result        |
| `npm run verify`       | End-to-end backend verification of matching, quoting, awards and reviews |

## Environment variables

| Variable               | Required | Purpose                                                                                  |
| ---------------------- | -------- | ---------------------------------------------------------------------------------------- |
| `DATABASE_URL`         | yes      | PostgreSQL URL for the ecom database (`firmexpo_ecom`)                                        |
| `SOURCE_DATABASE_URL`  | for sync | Read-only PostgreSQL URL of the firmexpo.com website database                                 |
| `NEXT_PUBLIC_SITE_URL` | yes      | Public origin, e.g. `https://ecom.firmexpo.com` (used in emails, sitemap, canonical URLs) |
| `SESSION_SECRET`       | yes      | Secret mixed into session token hashing                                                 |
| `AUTO_SYNC_MINUTES`    | no       | Opportunistic dealer sync interval on public pages (default 15; `0` disables)           |
| `MAX_INQUIRY_DEALERS`  | no       | Upper bound of dealers notified per inquiry (default and max 20)                         |
| `SEED_DEMO_DATA`       | no       | Set `false` to skip demo dealers, products and reviews during `db:seed`                  |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | for seed | Admin bootstrap account                                                         |
| `DEMO_BUYER_EMAIL` / `DEMO_BUYER_PASSWORD` / `DEMO_DEALER_PASSWORD` | for seed | Demo accounts                                                   |
| `SMTP_HOST` `SMTP_PORT` `SMTP_USER` `SMTP_PASS` `SMTP_FROM` | no | When `SMTP_HOST` is set emails are delivered; otherwise every email is stored in `email_logs` |
| `SYNC_SECRET`          | no       | Shared secret for `POST /api/sync/dealers` (external cron). Without it only an admin session may call it |
| `AWS_ENDPOINT_URL_S3` `AWS_ACCESS_KEY_ID` `AWS_SECRET_ACCESS_KEY` `AWS_REGION` `S3_BUCKET` | for uploads | S3-compatible storage used by `POST /api/uploads` and `uploadImage()` (`lib/storage.ts`); objects are served from `<endpoint>/<bucket>/<key>` |
| `S3_PUBLIC_URL_BASE`   | no       | Overrides the public URL prefix for uploaded files (CDN/custom domain)                   |
| `S3_MAX_UPLOAD_MB`     | no       | Maximum image upload size in MB (default 5, max 50)                                      |

## How the marketplace works

1. **Browse** — buyers browse `/products`, `/categories` and `/dealers` (or search) without an account. A product has no price; only a typical lead time, MOQ and specs.
2. **Basket / inquiry list** — buyers add products with quantities (kept in `localStorage`). At `/basket` they enter delivery destination, required-by date, budget and notes.
   - **Requirement form (no catalog match)** — when `/products` search or filters return nothing, the empty state shows a description form (`components/RequirementForm.tsx`). The buyer describes what they need, adds delivery details and submits (`createRequirementInquiryAction` → `createRequirementInquiry` in `lib/inquiries.ts`). The inquiry stores the description in `notes` and one custom `InquiryItem` (no `productId`, quantity `1 lot`), and `matchDealersForRequirement` in `lib/matching.ts` infers categories and products from the text, the search query and the active category filter; if nothing matches it routes the requirement to Prime/top-rated active dealers instead. The draft is kept in `localStorage` while the buyer signs in, so the form survives the login round trip.
3. **Send inquiry** — on submit the server matches active dealers by product category, brand and tags (`lib/matching.ts`), ranks Prime Dealers first, then match score and rating, caps at 20 and records an inquiry with one recipient row per dealer.
4. **Dealers quote** — notified dealers sign in at `/dealer`, open the RFQ, and submit a quote line by line (unit price, condition, availability, remarks) plus currency, lead time, validity, warranty, payment and delivery terms. Dealers can decline with a reason. Quotes can be revised while the inquiry is open.
5. **Compare & communicate** — the buyer sees every quote at `/inquiries/[id]`, compares totals and terms, and messages dealers in per-dealer threads. Dealers reply from the RFQ page. Buyer contact details (email/phone) are only revealed to the dealer whose quote is awarded.
6. **Award** — when the buyer accepts a quote, the inquiry becomes `AWARDED`, the winning quote `ACCEPTED`, other quotes `REJECTED`, and other recipients `NOT_SELECTED`. The winning dealer receives the buyer's contact details; the buyer sees the dealer's contact details.
7. **Review** — after the award the buyer can leave one rating and review for the winning dealer. Reviews feed the dealer's public rating.
8. **Admin** — admins manage dealers (tier, active/inactive), the product catalogue (create, edit, publish/draft, feature, delete), view all inquiries read-only, and run the dealer sync.

Privacy rule: before an award, dealers only see the buyer's name, company and country. They never see the buyer's email or phone until they win the deal.

## Routes

| Area        | Routes                                                                                          |
| ----------- | ----------------------------------------------------------------------------------------------- |
| Public      | `/`, `/products`, `/products/[slug]`, `/categories`, `/categories/[slug]`, `/dealers`, `/dealers/[id]`, `/basket`, `/how-it-works` |
| Auth        | `/login`, `/register` (buyer registration and dealer account claim)                              |
| Buyer       | `/account` (dashboard, inquiries, notifications), `/inquiries/[id]` (quotes, messages, award, review) |
| Dealer      | `/dealer`, `/dealer/rfqs`, `/dealer/rfqs/[id]`, `/dealer/profile`                                 |
| Admin       | `/admin`, `/admin/dealers`, `/admin/products`, `/admin/products/new`, `/admin/products/[id]`, `/admin/categories`, `/admin/categories/new`, `/admin/categories/[id]`, `/admin/files`, `/admin/inquiries`, `/admin/sync` |
| API & SEO   | `GET /api/health`, `POST /api/sync/dealers`, `POST /api/uploads`, `GET /api/files`, `DELETE /api/files`, `/robots.txt`, `/sitemap.xml`, `/og`, `/llms.txt`, `/manifest.webmanifest` |

`middleware.ts` guards `/account`, `/inquiries`, `/dealer` and `/admin` by session cookie; pages themselves enforce roles again with `requireUser` / `requireRole`.

## Dealer sync

`lib/sync.ts` reads active dealer rows from the `firmexpo` database (`SOURCE_DATABASE_URL`) and upserts them into `dealers`:

- New website dealers are created with `source = FIRMEXPO`.
- Existing FirmExpo-sourced dealers have name, company, contact, address, description, brands, categories, highlights, supply range/regions, images and visibility refreshed.
- Website dealers that disappeared or became inactive are marked `isActive = false`; they remain linked to historical quotes.
- Tier (Prime / Listed) is owned by the ecom admin console and never overwritten by sync.
- `DEMO` and `MANUAL` dealers are never touched by sync.
- FirmExpo-sourced dealers see a read-only profile in the dealer portal and are told to update their details on firmexpo.com.
- Every run writes a `sync_logs` record (counts, status, message, trigger).

Sync is triggered by: the admin Sync console (`/admin/sync`), `npm run sync:dealers`, opportunistic auto-refresh on public pages when the last successful sync is older than `AUTO_SYNC_MINUTES`, and the cron endpoint:

```bash
curl -X POST https://ecom.firmexpo.com/api/sync/dealers \
  -H "x-sync-secret: $SYNC_SECRET"
```

The endpoint also accepts `Authorization: Bearer $SYNC_SECRET`, `?secret=`, or an authenticated admin session when no secret is set.

## File library & uploads

A standalone file uploader lives in the admin console at **`/admin/files`** (tab “Files”, or “File library” on the admin overview). Admins drag & drop or choose files to upload, then copy the public URL with one click from the card — paste that URL wherever a file is needed (product images, dealer logos, cover banners, emails, external pages). The library lists every object in the bucket (including files uploaded through the library, the image pickers and the dealer profile form), with search, folder/type filters, previews, Open and Delete (with confirmation).

- **Allowed files** — images (JPG, PNG, WebP, GIF, AVIF; verified by file signature) and documents (PDF, ZIP, DOCX, XLSX, PPTX, CSV, TXT; magic-byte / extension checked). Up to 5 MB per file by default (`S3_MAX_UPLOAD_MB`, max 50). Documents are served as attachments; SVG and HTML are rejected.
- **Library API** — `POST /api/uploads` (any signed-in user) accepts `multipart/form-data` with `file` and optional `folder` (`uploads` default; `products`, `dealers` and `categories` accept images only) and returns `{ "ok": true, "file": { "url", "key", "name", "contentType", "size", "kind", "format" } }` or `{ "ok": false, "error" }` with `400` / `401` / `413` / `503`. `GET /api/files` (admin) lists `{ "ok": true, "files": [...] }`. `DELETE /api/files?key=<key>` (admin) removes one object.
- **Server helper** — `uploadFile()` / `uploadImage()`, `listStoredFiles()`, `deleteUploadedFile(key)` and `isFileStorageConfigured()` in `lib/storage.ts`.
- **Image fields** — `components/ImageUploader.tsx` (preview, URL field, “Choose from library”, “Remove”) is embedded in the admin product form (`imageUrl`) and category form (`thumbnailUrl`, `iconUrl`). Admin fields have no separate upload button: **Choose from library** opens the file library in image-pick mode (only images listed; uploads from its upload box land in the field's folder such as `products/` or `categories/`) and clicking an image fills the URL field. Pasting an external URL still works, and a library file can also be dragged from the picker straight onto the field. The dealer portal profile form (`logoUrl`, `coverImageUrl` in `components/dealer/DealerProfileForm.tsx`) has no access to the admin-only file library, so it keeps a direct upload/replace button (files land in `dealers/`), alongside paste and drag-drop.
- **Quick file picker (Ctrl+O)** — on any `/admin` page press **Ctrl+O** (⌘O on macOS) to open the file library in a dialog (`components/admin/FilePicker.tsx`, mounted by `components/admin/FilePickerProvider.tsx` in the admin layout): search box and file grid on the left, “Drag & upload” zone on the right (uploaded files land in `uploads/` and appear in the grid immediately). By default (Ctrl+O) clicking a file copies its public URL, and dragging a file card onto an image field (product image, category thumbnail/icon) fills it with that file — the dialog fades away while dragging so the field underneath is visible, non-image cards are rejected with a clear message on image-only fields, and releasing elsewhere cancels. When opened from a field's **Choose from library** button, the dialog is in pick mode: the header reads “Choose an image”, only images are listed, and clicking one fills the field and closes the dialog (uploads in that mode target the field's folder). `Esc` or the Close button dismisses the dialog. The drag payload uses the `application/x-firmexpo-file` MIME type (`lib/file-drag.ts`); library drags finish with a `firmexpo:file-picked` window event.
- **Storage** — S3-compatible bucket configured through `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` and `S3_BUCKET` (`.env.example`). Objects are written to `<folder>/<year>/<month>/<random>-<slug>.<ext>` with immutable cache headers and publicly readable at `<endpoint>/<bucket>/<key>`; set `S3_PUBLIC_URL_BASE` to serve through a CDN.

## Dynamic categories

Categories are stored in the `categories` table (Prisma model `Category`) and managed in the admin console — they are no longer hardcoded. The 12 default categories (`CATALOG_CATEGORIES` in `lib/catalog.ts`) are seeded by `prisma/seed.ts` / `ensureDefaultCategories()` in `lib/categories.ts`.

- **Admin CRUD** — **Categories** tab (`/admin/categories`) lists every category with its thumbnail, icon, order, product count and visibility. Create or edit at `/admin/categories/new` and `/admin/categories/[id]` (`components/admin/CategoryForm.tsx`): name, slug, tagline, description, keywords, thumbnail image link, icon link, fallback illustration style, display order and “Listed publicly”.
- **Thumbnail & icon links** — both fields use `ImageUploader`; **Choose from library** opens the picker in image-pick mode, and uploads made there land in `categories/<year>/<month>/…` (image-only). The fields also accept a pasted `https://…` URL or site path (`/icons/…`). Thumbnails replace the SVG `CategoryArt` illustration on the homepage, category index and category header (`components/CategoryThumbnail.tsx`); icons appear beside the category name on cards, the category header, admin tables, product and dealer admin forms. When no thumbnail is set the chosen illustration style (`art`) is used as fallback.
- **Visibility** — `isActive = false` hides a category from the homepage, `/categories`, product/dealer filter dropdowns, dealer profile options, `sitemap.xml` and `llms.txt`, while its `/categories/[slug]` page stays reachable so existing links and products do not break.
- **Referential behaviour** — products store `category` + `categorySlug` denormalised. Renaming a category or changing its slug updates every product in it and rewrites the category name in every dealer profile's `categories` JSON list (in one transaction); historical inquiry line snapshots are left untouched. Deleting a category is blocked while products still reference it.
- **Matching & filters** — `lib/products.ts`, `lib/matching.ts`, `lib/directory.ts` and `lib/inquiries.ts` resolve categories from the database (`resolveCategory()`); requirement parsing matches against all active categories and their keywords. Admin product forms receive the full category list (hidden categories are marked “(hidden)”).

## Notifications

`lib/notify.ts` creates in-app `notifications` (per user or per dealer, shown in buyer `/account`, dealer `/dealer` and admin-synced panels) and records an `email_logs` row for every outgoing email. If `SMTP_HOST` is configured the email is sent through Nodemailer and marked `SENT`; otherwise it stays `LOGGED` so notification history is still auditable in `/admin/sync`.

## SEO and AI search

- **Canonicals and social cards**: every public page sets `alternates.canonical`, `openGraph` and `twitter` (`summary_large_image`) through helpers in `lib/seo.ts`. Social images are rendered on demand by `GET /og` (`app/og/route.tsx`, 1200×630 PNG) from `kind`, `title` and `subtitle` query parameters, so products, dealers, categories and listings each get their own card.
- **Structured data (JSON-LD)**: `Organization` + `WebSite` (with `SearchAction`) in the root layout; `Product` + `BreadcrumbList` on product pages; `Organization` (with `AggregateRating` once reviews exist) on dealer profiles; `WebPage`/`CollectionPage` + `ItemList` on the home page, catalog, category and dealer directory pages; `FAQPage` + `HowTo` on `/how-it-works`; `BreadcrumbList` wherever a visible breadcrumb is shown. No `Offer` is emitted because prices only exist inside dealer quotes.
- **Indexing controls**: private areas (`/account`, `/inquiries`, `/basket`, `/dealer`, `/admin`, `/login`, `/register`) are `noindex` via page metadata and disallowed in `app/robots.ts`; internal search results (`?q=`) are `noindex, follow`; `q` and `sort` never appear in canonicals. `app/robots.ts` also lists explicit rules for major search and AI crawlers (Googlebot, Bingbot, GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, PerplexityBot, Applebot, CCBot, …) allowing public pages and blocking the private paths.
- **Sitemap**: `app/sitemap.ts` lists static pages, all listed (active) categories, published products and up to 500 active dealers with `lastModified` derived from product and dealer `updatedAt` timestamps.
- **AI answer engines**: `GET /llms.txt` (`app/llms.txt/route.ts`) serves a Markdown brief following the llmstxt.org layout — summary, key facts (RFQ model, dealer matching, privacy rules), key pages, all listed categories, a sample of featured products, buyer and dealer steps, FAQs and notes for AI assistants. Steps and FAQs are shared with `/how-it-works` through `lib/content.ts`.
- **Web app manifest**: `app/manifest.ts` serves `/manifest.webmanifest` with the site name, theme colours and icons.
- `NEXT_PUBLIC_SITE_URL` must be the production origin (`https://ecom.firmexpo.com`) so canonicals, Open Graph URLs, sitemap and JSON-LD use production absolute URLs.

## Project structure

```
app/
  actions/        server actions: auth, inquiry, dealer, admin
  admin/          admin console pages
  api/            health, sync and uploads endpoints
  account/        buyer dashboard
  inquiries/      buyer inquiry detail (quotes, threads, award, review)
  dealer/         dealer portal (overview, RFQs, profile)
  products/ categories/ dealers/ basket/ how-it-works/ login/ register/
  og/             dynamic Open Graph image route (1200×630)
  llms.txt/       Markdown brief for AI assistants
  layout.tsx globals.css robots.ts sitemap.ts manifest.ts not-found.tsx
components/       shared UI, site header/footer, inquiry/, dealer/, admin/, JsonLd,
                  RequirementForm (free-text requirement on empty product search),
                  ImageUploader (field preview + URL input + “Choose from library”, direct upload
                  fallback on the dealer portal), CategoryThumbnail,
                  admin/FileLibrary (file library upload grid, copy URL, delete),
                  admin/FilePicker(+Provider) (Ctrl+O quick library, image-pick mode),
                  admin/CategoryForm (category CRUD with thumbnail/icon library picker)
lib/              prisma client, auth, categories (DB category CRUD/resolve), catalog (defaults + art), products, directory, dealers,
                  matching, inquiries, sync, notify, format, site, action-state,
                  content (how-it-works steps + FAQs), seo (metadata + JSON-LD helpers),
                  storage (S3-compatible uploads), upload-rules (shared client/server rules)
prisma/           schema.prisma and idempotent seed.ts
scripts/          sync-dealers.ts, verify.ts
public/           logo and static assets
middleware.ts     cookie-based route guard
```

## Design

Tailwind v4 theme tokens and component classes live in `app/globals.css` (`btn`, `btn-primary`, `btn-outline`, `btn-ghost`, `btn-dark`, `btn-danger`, `btn-green`, `card`, `card-pad`, `input`, `select`, `textarea`, `label`, `badge`, `alert`, `data-table`, `kicker`, `display`, `lead`, …). Brand colours: ember `#ec740a`, ink `#17222e`, paper `#fffdf9`.

## Deployment notes

- Run on port 3001 behind a reverse proxy (nginx/Caddy) for `ecom.firmexpo.com` with TLS.
- Build with `npm run build` and run with `npm run start` (or a process manager such as systemd/PM2).
- Keep `firmexpo` and `firmexpo_ecom` as separate databases; the source connection only needs `SELECT` privileges.
- Set a strong `SESSION_SECRET` and an admin password different from the seed default.
- Health probe: `GET /api/health` returns `200` with `{ "ok": true, "status": "healthy" }` and `503` when the database is unreachable.
