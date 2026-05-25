---
phase: 01-core-backend-unification
plan: 01
type: execute
wave: 1
depends_on: []
files_modified: ["supabase/migrations/20260303000000_rls_policies.sql", "supabase/functions/auth-email-2fa/index.ts"]
autonomous: true
requirements: ["CORE-02", "CORE-04"]

must_haves:
  truths:
    - "System enforces row-level security based on JWT metadata roles"
    - "Platform Admins can authenticate via email and 2FA"
  artifacts:
    - path: "supabase/migrations/20260303000000_rls_policies.sql"
      provides: "Global RLS policies"
    - path: "supabase/functions/auth-email-2fa/index.ts"
      provides: "Admin authentication logic"
  key_links:
    - from: "supabase/functions/auth-email-2fa/index.ts"
      to: "PostgreSQL auth schema"
      via: "Supabase generic server API"
---

<objective>
Establish the global row-level security foundation and construct the Email+2FA admin authentication Edge Function.

Purpose: Core functionality must be restricted to tenants properly, and Platform Admins need dedicated authenticated access to utilize the phase 2 dashboard.
Output: RLS migration script and `auth-email-2fa` function.
</objective>

<execution_context>
@./.gemini/get-shit-done/workflows/execute-plan.md
@./.gemini/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/ROADMAP.md
@.planning/STATE.md
</context>

<tasks>

<task type="auto">
  <name>Task 1: Generate RLS Migration Script</name>
  <files>supabase/migrations/20260303000000_rls_policies.sql</files>
  <action>Create a migration script enforcing Row Level Security on `hospitals`, `clinics`, `doctors`, `appointments`. Leverage `(auth.jwt() -> 'user_metadata' ->> 'role')` to verify whether the caller is a `platform_admin` (full access), a specific clinic (own data), or a patient (own records). Set up the foundation needed for Phase 2 Admin panel data querying.</action>
  <verify>File exists with valid PostgreSQL standard syntax.</verify>
  <done>Script created, encapsulating all role-based logic without separate table joins.</done>
</task>

<task type="auto">
  <name>Task 2: Implement Admin Auth Edge Function</name>
  <files>supabase/functions/auth-email-2fa/index.ts</files>
  <action>Create `auth-email-2fa` Edge Function handling Email + Password + 2FA token verification. Successful login must inject `role: 'platform_admin'` into user's JWT metadata to leverage the RLS built in Task 1.</action>
  <verify>Function compiles via Deno (`deno check`).</verify>
  <done>Edge function code is implemented with Deno / Supabase standard practices.</done>
</task>

</tasks>

<verification>
Migration script checks out syntactically. Function successfully compiles locally.
</verification>

<success_criteria>
RLS explicitly looks for JWT metadata rather than database joins. Admin authentication edge function ready for deployment.
</success_criteria>

<output>
After completion, create `.planning/phases/01-core-backend-unification/01-01-SUMMARY.md`
</output>
