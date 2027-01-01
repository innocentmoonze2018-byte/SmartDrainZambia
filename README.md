# SmartDrain Zambia

**Smarter Drainage. Safer Communities. Resilient Cities.**

SmartDrain Zambia is an independent CivilTech / CivicTech platform for making drainage problems visible, locatable and actionable. The initial pilot is Lusaka District, Lusaka Province, Zambia.

## Applications

- `apps/web` — Next.js 16, React, TypeScript, Tailwind CSS, Google Maps/MapLibre and Recharts. Contains the public website, reporting and private tracking, authentication, interactive GIS and the authenticated operations dashboard.
- `apps/mobile` — Expo SDK 58 / React Native, Expo Router and TypeScript. Contains community and role-based engineering interfaces, camera and GPS capture, secure sessions, maps, notifications and offline drafts/queues.
- `supabase/migrations` — PostgreSQL, PostGIS, RLS, workflow and audit migrations.
- `packages/database` — shared database types and schema notes.

## Current deployment

The dedicated Vercel project is `smartdrain-zambia`, linked to `innocentmoonze2018-byte/SmartDrainZambia` with `apps/web` as its root directory.

- Web: https://smartdrain-zambia.vercel.app
- Session branch: `arena/4d6dea7e-smartdrainzambia`

Vercel hosts the web application and dashboard. Mobile binaries are built separately with Expo EAS; Vercel does not build the React Native app.

## Local development

Requirements: Node.js 22 or newer and npm.

```bash
npm install --prefix apps/web
npm install --prefix apps/mobile
cp .env.example .env.local
# Add the dedicated Supabase URL and keys to .env.local.
npm run dev
```

The web server binds to `0.0.0.0:3000`. For a device build, set `EXPO_PUBLIC_API_URL` to the public web origin; never use `localhost` or `127.0.0.1` from a physical device.

```bash
npm --prefix apps/mobile run typecheck
npm --prefix apps/mobile start
# Android bundle validation:
cd apps/mobile && npx expo export --platform android
```

## Supabase / PostGIS

Apply migrations in order to a **dedicated SmartDrain project**:

1. `001_create_smartdrain_schema.sql`
2. `002_functions_and_rls.sql`
3. `003_reference_data.sql`
4. `004_tighten_role_rls.sql`
5. `005_secure_workflow_audit_and_publication.sql` — explicit public-map publication, audited workflow RPCs and private inspection-photo storage.
6. `006_fix_workflow_rpc_returns.sql` — composite-return corrections verified by the rolled-back workflow test.
7. `007_protect_last_system_administrator.sql` — prevents removal or demotion of the final system administrator.

The seed contains only the eight legitimate incident categories and OpenStreetMap attribution metadata. It deliberately contains no fake incidents, organisations or real-world drainage assets. Import boundaries, assets, rainfall and other datasets only with documented provenance, licence, collection date, verification status and confidence level.

Required environment variables:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
SUPABASE_SECRET_KEY
NEXT_PUBLIC_SITE_URL
```

`SUPABASE_SECRET_KEY` is server-only and must never be exposed through a `NEXT_PUBLIC_*` variable. Classic `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are also supported.

`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is optional. With a browser-restricted Google Maps JavaScript API key, the map provides interactive markers, info windows, layers, clustering and click-to-select. Without a key—or if Google Maps cannot load—the map uses MapLibre with OpenStreetMap raster tiles, real record markers, asset/boundary layers, popups and click-to-select. The keyless fallback does not require a Google browser key. Map centres are reference points, never reporter locations.

### Security model

- PostgreSQL Row Level Security is enabled on application tables.
- Community members can read their own reports; report creation, including guest reports, is written only by the validated trusted server route.
- Reporter contact details are stored separately from incident data and have a stricter policy than research-readable incident records.
- Public map responses use a server-side allowlist and contain only explicitly administrator-approved points, with exact/approximate provenance and no reporter identity, contact details or private photo paths.
- Operational workflow tables no longer grant direct browser insert/update/delete privileges. Status, assignment, inspection, maintenance and publication changes use server-only RPCs; audit triggers remove private fields from audit payloads.
- Guest tracking requires a high-entropy access token; only its SHA-256 hash is stored. The token is placed after `#` in the private link so it is not sent in the URL request.
- Web and native clients send a cryptographically random UUID-v4 submission ID and retain it across retries and offline queue entries. New reports use that ID as the guest access secret and store only its SHA-256 hash in the existing unique `guest_tracking_token_hash` constraint. A concurrent or later retry returns the original reference and private tracking URL without creating a duplicate or storing the plaintext ID in the database. Existing reports with independently generated tracking tokens remain compatible.
- Community report photos and field inspection photos use separate private Supabase Storage buckets with size and MIME-type limits and role-scoped policies. Web photos are resized/compressed in the browser before upload; native photos are resized to approximately 1600 pixels wide and JPEG-compressed immediately before sending.
- `transition_report_status`, `assign_inspection`, `submit_inspection_finding`, `create_maintenance_action`, `update_maintenance_action`, `assign_report_organisation` and `set_report_publication` are server-only RPCs. Postgres enforces roles, lifecycle transitions, status history and audit records. Reports are not automatically verified, published or closed.
- Organisation membership and role checks are enforced by database policies; hiding frontend buttons is not treated as authorisation.

## Mobile data and offline behaviour

- Supabase sessions use Expo SecureStore on native devices and AsyncStorage on web.
- Report and inspection forms save local drafts continuously. Report drafts and queued items retain one submission ID across retries. On first read, a report draft with a missing, malformed, or non-canonical submission ID is assigned or normalized and saved back; an existing valid ID is preserved.
- Network failures create queued items, not submitted reports or inspections.
- A confirmation, reference number or “submitted” state is shown only after the backend succeeds.
- Queued items are retried when connectivity returns. Failed items retain their error and attempt count.
- Camera, location and notification permissions are requested only when the corresponding feature is used.

## Expo EAS

The project includes `eas.json` with development, preview and production profiles. After installing EAS CLI and linking an EAS project, run:

```bash
cd apps/mobile
npx eas-cli@latest build --platform android --profile preview
npx eas-cli@latest build --platform ios --profile production
```

Set the Expo public environment variables in EAS before building. Do not commit secrets or a placeholder EAS project ID.

## Verification

```bash
npm --prefix apps/web run typecheck
npm --prefix apps/web run lint
npm --prefix apps/web test
npm --prefix apps/web run build
npm --prefix apps/mobile run typecheck
npm --prefix apps/mobile test
```

`.github/workflows/web.yml` runs the web type-check, lint, tests and production build, plus the mobile type-check and tests, on every push and pull request. The web production build and Android Expo export are validated in the development environment. Backend-dependent screens show configuration or empty states when no dedicated backend is available; they do not invent records or statistics.

Automated checks do not replace live Supabase report/retry testing, physical-camera testing, legitimate-user Firewall testing, or a Vercel Firewall configuration. Those environment- and device-dependent checks must be verified separately.
