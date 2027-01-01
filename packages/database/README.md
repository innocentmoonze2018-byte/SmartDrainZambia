# SmartDrain database

The canonical schema is in `supabase/migrations`.

1. Apply `001_create_smartdrain_schema.sql`.
2. Apply `002_functions_and_rls.sql`.
3. Apply `003_reference_data.sql` for the eight categories and OpenStreetMap attribution metadata.
4. Apply `004_tighten_role_rls.sql` for assignment-scoped inspection access and separate read/write permissions.

The seed intentionally contains no demonstration incidents, organisations, or drainage assets. Import administrative boundaries and assets only from documented sources with provenance, licence, collection date, verification status and confidence level.

`transition_report_status` is a server-only RPC. It enforces the lifecycle in Postgres and writes status history and audit records. Browser roles cannot execute it directly.

`types.ts` mirrors all 17 applied tables, including row, insert and update shapes, PostGIS geometry values, workflow statuses and the server-only transition RPC. It can be refreshed with `npm run db:types` when Supabase CLI project access is available.
