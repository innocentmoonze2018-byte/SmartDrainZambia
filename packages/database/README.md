# SmartDrain database

The canonical schema is in `supabase/migrations`.

1. Apply `001_create_smartdrain_schema.sql`.
2. Apply `002_functions_and_rls.sql`.
3. Apply `003_reference_data.sql` for the eight categories and OpenStreetMap attribution metadata.
4. Apply `004_tighten_role_rls.sql` for assignment-scoped inspection access and separate read/write permissions.
5. Apply `005_secure_workflow_audit_and_publication.sql` for explicit public-map approval, audited workflow RPCs and private inspection-photo storage.
6. Apply `006_fix_workflow_rpc_returns.sql` for the runtime-tested composite-return corrections.
7. Apply `007_protect_last_system_administrator.sql` to protect the final system administrator from demotion or deletion.

The seed intentionally contains no demonstration incidents, organisations, or drainage assets. Import administrative boundaries and assets only from documented sources with provenance, licence, collection date, verification status and confidence level.

The workflow RPCs are server-only: `transition_report_status`, `assign_report_organisation`, `assign_inspection`, `submit_inspection_finding`, `create_maintenance_action`, `update_maintenance_action` and `set_report_publication`. They enforce roles and lifecycle transitions in Postgres and write status history and redacted audit records. Browser roles cannot execute them directly or write operational workflow tables directly.

`types.ts` mirrors all 17 applied tables, including row, insert and update shapes, PostGIS geometry values, workflow statuses and the server-only transition RPC. It can be refreshed with `npm run db:types` when Supabase CLI project access is available.
