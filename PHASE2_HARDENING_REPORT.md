# Phase 2 SmartDrain Zambia — Hardening Report

**Date:** 2027-01-01 (UTC)  
**Branch:** `arena/4d6dea7e-smartdrainzambia`  
**Base:** `ca4ae752cf2d0a67f5947011faa84d740e8ed835`  
**Scope:** Web GIS, reporting, authentication, and authenticated dashboard workflow hardening.  
**Checkpoint status:** Application-level implementation and validation are complete. Production authentication and database persistence remain to be verified in a configured deployment.

## Executive Summary

This checkpoint replaces public-map demonstration behavior with real-data, role-aware GIS views and adds explicit reporting, authentication, and workflow feedback. Public output is restricted to approved, non-sensitive records. Operational inspections, maintenance, and engineering records remain authenticated and role scoped. No demonstration data is generated, and no Supabase operational or geospatial records were created, modified, or deleted during this work.

The current web build passes typechecking, linting, 48 unit tests, a production build, and the focused desktop/mobile browser checks listed below. These checks include mocked API contracts; they are not evidence of real production writes. Real protected workflows and persistence still require an authorized test account and legitimately supplied records in a configured Supabase environment.

## Implemented Changes

### Real-data GIS explorer

- Added shared GeoJSON/PostGIS parsing, geometry validation, operational-layer normalization, filtering, and provenance labels in `apps/web/lib/map-utils.ts`.
- Public map API (`apps/web/app/api/public/map/route.ts`) returns approved, eligible incidents and normalized approved asset, administrative-boundary, and verified rainfall layers. It does not select private report geometry, contact details, tracking hashes, inspection findings, or maintenance records.
- Because the public route uses the server-only Supabase client, it repeats the anonymous visibility filters explicitly: approved report publication and eligible status, verified/imported assets, and verified rainfall. Administrative boundaries remain publicly readable under the existing policy.
- Authenticated operational map API (`apps/web/app/api/dashboard/map/route.ts`) uses `getDashboardContext`, `canAccessDashboardModule("map", ...)`, and user-scoped Supabase queries. Inspection and maintenance records appear only when related report or asset geometry is available.
- Added responsive MapLibre and Google Maps rendering, public/operational layer toggles, record selection, fit-to-records behavior, verification filters, source/location-quality metadata, and user-initiated GPS controls.
- Restored selected-feature popups after marker rerenders. MapLibre incident popups use managed click behavior so selection does not immediately dismiss the restored popup. The MapLibre path was browser-tested; Google Maps still needs validation with a configured API key.
- Added clear empty-state, source, verification, and privacy copy to `apps/web/app/map/page.tsx` and `apps/web/app/dashboard/map/page.tsx`.
- Map centres and GPS positions are viewport/navigation aids, not incident records. Blank or missing coordinates are never coerced to `0,0`, and private report geometry is never used as a public-map fallback.

### Reporting, tracking, and authentication

- Added direct registration and recovery routes in `apps/web/app/register/page.tsx` and `apps/web/app/forgot-password/page.tsx` using the existing Supabase Auth flows.
- Improved report form location confirmation, GPS/manual-coordinate distinction, progress display, and backend-response validation.
- Report submission retains category/location requirements, optional contact fields, server-side photo validation, private tracking tokens, idempotent submission IDs, and backend-confirmed success.
- Tracking responses now validate the report shape and every history entry. Malformed JSON, malformed history rows, and incomplete successful responses fail closed instead of rendering partial data. Invalid coordinate pairs are never rendered as valid points.
- Saved-action confirmations use `role="status"` in `apps/web/components/incident-manager.tsx` and `apps/web/components/dashboard-resource.tsx`.

### Authenticated dashboard workflows

- Added role-aware row capability flags in dashboard list APIs without weakening server-side authorization.
- Added maintenance update and inspection submission forms in `apps/web/components/dashboard-actions.tsx`, using the existing authenticated maintenance PATCH and inspection submit endpoints.
- UI write controls are hidden for read-only rows and for completed/cancelled inspections; the API and RPC remain the final authorization authority.
- Added `apps/web/lib/dashboard-permissions.ts` display helpers and tests. These helpers do not replace or broaden API authorization.
- Added shared response-envelope validation in `apps/web/lib/dashboard-response.ts`. Dashboard resources, settings memberships, analytics collections, and their row entries are rejected when malformed rather than converted into trusted empty or partial data.
- Maintenance creation/update and inspection submission now confirm returned IDs, statuses, and supplied field values before reporting success. Inspection submission also reads back the completed inspection and linked report status.
- Success notices are deferred until the mutation response and the following real resource refresh both succeed.

### Security and data integrity

- Existing authenticated route guards and RLS boundaries remain in place.
- Public and operational queries remain fail-closed when Supabase configuration or authorization is unavailable.
- For tested report/tracking API calls, credentials are sent in request bodies or Authorization headers, not HTTP request URLs. The private tracking link keeps its access key in the URL fragment and does not send that fragment to the server.
- Tracking history is returned without reporter identity, contact details, photo paths, or staff identity information.
- Migration `006_fix_workflow_rpc_returns.sql` was reviewed read-only. Its `set_report_publication(uuid, boolean, double precision, double precision, text, text, uuid)` REVOKE/GRANT signature matches the seven-argument function and the live database ACL; no migration edit was needed.

## Validation Evidence

### Static and build checks

Run in `apps/web` against the current working tree:

| Check | Result |
|---|---|
| `npm run typecheck` | Exit 0 |
| `npm run lint` | Exit 0; no warnings |
| `npm test` | Exit 0; 48/48 tests passed |
| `npm run build` | Exit 0; Next.js 16.5.3; 22 routes generated |
| Mobile `npm run typecheck` | Exit 0 |
| Mobile `npm test` | Exit 0; 4/4 tests passed |
| `git diff --check` | Exit 0 |

The build output lists the expected `/map`, `/dashboard/map`, `/report`, `/register`, `/forgot-password`, dashboard resource, and protected API routes. The temporary `/dashboard-actions-test` component-only harness was removed.

### Desktop and mobile browser regression

Preview: `http://127.0.0.1:3013` (bound to `0.0.0.0`; local verification only).  
Harness: `/tmp/smartdrain-browser/living-city-deep-check.cjs`  
Current results: `/tmp/smartdrain-browser/phase2-current-regression.json`

The harness exited 0 with `failures: []`. It covered 69 desktop/mobile interactions, including navigation, report steps and photo processing, mocked private tracking UI, and unauthenticated dashboard redirect to `/login?next=/dashboard`. Mobile viewport width 390 reported no page errors.

### Focused GIS and popup checks

Harness: `/tmp/smartdrain-browser/phase2-gis-check.cjs`  
Current results: `/tmp/smartdrain-browser/phase2-current-gis.json`

Passed with `failures: []` and no page errors:

- GIS layers, filters, selection, and collapsible controls (mocked GIS responses).
- Mobile GIS layout at 390px with no horizontal overflow.
- Empty real-data state.
- Map error fallback.

Focused MapLibre checks used `/tmp/smartdrain-browser/phase2-location-popup-check.cjs` and `/tmp/smartdrain-browser/phase2-location-popup-results.json`. Both checks passed with `failures: []`:

- GPS-captured, manually selected, approximate-public, and exact-published location labels appeared in marker popups.
- A malformed HTTP-200 `{}` map response produced an incomplete-response alert rather than fabricated records.

### Focused authentication, reporting, and tracking checks

Harness: `/tmp/smartdrain-browser/phase2-auth-report-check.cjs`  
Current results: `/tmp/smartdrain-browser/phase2-current-auth-report.json`

Passed with `failures: []`:

- Registration, login, and recovery forms.
- Protected map route/API fail-closed behavior; local API status 503 with `recordsExposed: false` because local Supabase secrets were absent.
- Blank location validation, manual-coordinate confirmation/correction, and explicit GPS capture.
- Backend-confirmed report confirmation with a mocked successful response; `requestUrlHasCredentials: false`.

A separate mocked browser check, `/tmp/smartdrain-browser/phase2-tracking-malformed-check.cjs`, passed: a successful response containing `history: [null]` was rejected and its report details were not rendered. Results are in `/tmp/smartdrain-browser/phase2-tracking-malformed-results.json`.

These browser checks validate UI behavior and mocked network contracts. They do not establish production authentication or real database persistence.

### Earlier dashboard component checks

Development-only checks used a temporary component-only preview and mocked API responses for maintenance PATCH, inspection submission, read-only row gating, and completed-inspection gating. The temporary route was removed. Those checks are not final validation and are not evidence of real database writes.

## Read-only Supabase Review

The inspected project is `tthiswogertszeyoegah`. Read-only queries found:

- Operational/geospatial counts: `reports=0`, approved reports=0, `drainage_assets=0`, `administrative_areas=0`, `inspections=0`, `maintenance_actions=0`, and `rainfall_observations=0`.
- 17 relevant RLS policies were inspected. Public asset and rainfall policies retain their verification filters; report and operational reads remain authenticated/role scoped.
- Required map columns and the relevant foreign keys were inspected. The `data_sources` joins are supported by `source_id` foreign keys, and report/inspection/maintenance joins match the queried relationships.
- The workflow RPC signatures and ACLs for `assign_inspection`, `assign_report_organisation`, `create_maintenance_action`, `set_report_publication`, `submit_inspection_finding`, `transition_report_status`, and `update_maintenance_action` showed execute permission for `postgres` and `service_role`, not `anon` or `authenticated`.

These are read-only schema, policy, ACL, and count checks. No DML, migration, or live-data change was made.

## Live-Validation Limitations

- The local preview does not contain the production Supabase URL, publishable key, service-role key, or an authenticated user session. Real Supabase reads, writes, RLS enforcement, and authenticated production dashboard workflows therefore could not be exercised locally.
- Production `https://smartdrain-zambia.vercel.app` authorization was not independently verified. Do not infer it from the local fail-closed responses.
- GIS, auth/report, tracking, and dashboard interaction tests used mocked API responses where needed. Successful mocked submissions are not evidence of real database writes.
- The inspected project has no operational/geospatial rows, so real-data map rendering and real maintenance/inspection persistence remain unvalidated. No fixtures were inserted into the live project.
- The Google Maps renderer was not browser-tested without a configured Google Maps API key. The MapLibre renderer was tested.

## Files of Interest

- `apps/web/lib/map-utils.ts` and `apps/web/lib/map-utils.test.mjs` — GIS parsing, normalization, filtering, and coordinate tests.
- `apps/web/app/api/public/map/route.ts` — approved public map response.
- `apps/web/app/api/dashboard/map/route.ts` — authenticated role-scoped operational map response.
- `apps/web/components/map-explorer.tsx`, `drainage-map.tsx`, `maplibre-interactive.tsx`, `google-maps-interactive.tsx` — responsive GIS workspace and renderers.
- `apps/web/components/report-form.tsx`, `track-report.tsx`, `auth-form.tsx`, `incident-manager.tsx` — reporting/tracking/auth/workflow feedback.
- `apps/web/components/dashboard-actions.tsx`, `dashboard-resource.tsx` — role-aware workflow controls and refresh confirmation.
- `apps/web/lib/dashboard-permissions.ts`, `dashboard-response.ts`, `tracking-response.ts` and their tests — permission and fail-closed response helpers.
- `apps/web/app/api/dashboard/[resource]/route.ts`, `incidents/route.ts`, `maintenance/route.ts`, and `inspections/[id]/submit/route.ts` — authenticated dashboard APIs and mutation confirmations.
- `/tmp/smartdrain-browser/phase2-current-*.json` and focused popup/tracking result files — current browser evidence outside the repository.

## Conclusion

The Phase 2 application checkpoint is statically validated and browser-tested at the application/component level, with no demo data or production data changes. It is not yet fully production-verified. The remaining acceptance work is live deployment validation against a correctly configured Supabase environment with an authorized test user and legitimately supplied real records. Those checks must confirm production RLS/authorization, approved-record rendering, publication behavior, and real maintenance/inspection persistence before the workflow is called production-verified.
