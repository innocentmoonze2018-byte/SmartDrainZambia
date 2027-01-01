# SmartDrain Zambia

**Smarter Drainage. Safer Communities. Resilient Cities.**

SmartDrain Zambia is an independent CivilTech / CivicTech platform for making drainage problems visible, locatable and actionable. The initial pilot is Lusaka District, Lusaka Province, Zambia.

## Applications

- `apps/web` — Next.js 16, React, TypeScript, Tailwind CSS, Google Maps and Recharts. Contains the public website, reporting and private tracking, authentication, interactive GIS and the authenticated operations dashboard.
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

The seed contains only the eight legitimate incident categories and OpenStreetMap attribution metadata. It deliberately contains no fake incidents, organisations or real-world drainage assets. Import boundaries, assets, rainfall and other datasets only with documented provenance, licence, collection date, verification status and confidence level.

Required environment variables:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
SUPABASE_SECRET_KEY
NEXT_PUBLIC_SITE_URL
```

`SUPABASE_SECRET_KEY` is server-only and must never be exposed through a `NEXT_PUBLIC_*` variable. Classic `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are also supported.

`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is optional. With a browser-restricted Google Maps JavaScript API key, the map provides interactive markers, info windows, layers, clustering and click-to-select. Without a key—or if the API cannot load—the map uses a basic Google Maps embed; custom markers and map click selection are not available in that fallback.

### Security model

- PostgreSQL Row Level Security is enabled on application tables.
- Community members can read and create their own reports; guest reports are written only by the trusted server route.
- Reporter contact details are stored separately from incident data and have a stricter policy than research-readable incident records.
- Public map responses use a server-side allowlist and contain no reporter identity, contact details or private photo paths.
- Guest tracking requires a high-entropy access token; only its SHA-256 hash is stored. The token is placed after `#` in the private link so it is not sent in the URL request.
- Report photos use a private Supabase Storage bucket with size and MIME-type limits.
- `transition_report_status` is a server-only RPC. Postgres enforces the lifecycle and writes status history and audit records. Reports are not automatically verified or closed.
- Organisation membership and role checks are enforced by database policies; hiding frontend buttons is not treated as authorisation.

## Mobile data and offline behaviour

- Supabase sessions use Expo SecureStore on native devices and AsyncStorage on web.
- Report and inspection forms save local drafts continuously.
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
npm --prefix apps/web run build
npm --prefix apps/mobile run typecheck
```

The web production build and Android Expo export are validated in the development environment. Backend-dependent screens show configuration or empty states when no dedicated backend is available; they do not invent records or statistics.
