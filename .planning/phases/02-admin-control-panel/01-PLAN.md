---
phase: 02-admin-control-panel
plan: 01
type: execute
wave: 1
depends_on: []
files_modified: ["src/apps/admin/App.tsx", "src/apps/admin/pages/Login.tsx", "src/apps/admin/pages/CitiesHospitals.tsx", "src/apps/admin/components/AdminLayout.tsx"]
autonomous: true
requirements: ["ADM-01"]

must_haves:
  truths:
    - "Admin app requires Email + Password + 2FA authentication"
    - "Platform Admin can toggle city activations and suspend hospitals"
  artifacts:
    - path: "src/apps/admin/App.tsx"
      provides: "Admin application entry point"
    - path: "src/apps/admin/pages/CitiesHospitals.tsx"
      provides: "City and Hospital management views"
  key_links:
    - from: "src/apps/admin/pages/Login.tsx"
      to: "supabase/functions/auth-email-2fa/index.ts"
      via: "Edge function invocation"
---

<objective>
Initialize the Admin Control Panel shell, enforce strict authentication, and build the Cities & Hospitals management module.

Purpose: Provide the foundational SaaS interface for the Platform Administrator to control the regional marketplace.
Output: Admin App shell, routing, login logic, and the first core entity management views.
</objective>

<execution_context>
@./.gemini/get-shit-done/workflows/execute-plan.md
@./.gemini/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/ROADMAP.md
@.planning/STATE.md
@.planning/phases/02-admin-control-panel/02-CONTEXT.md
</context>

<tasks>

<task type="auto">
  <name>Task 1: Build Admin Shell & Authentication</name>
  <files>src/apps/admin/App.tsx, src/apps/admin/components/AdminLayout.tsx, src/apps/admin/pages/Login.tsx</files>
  <action>Create a new application entry point `src/apps/admin/App.tsx` (or integrate via a `/admin` route in the existing Router). Build `Login.tsx` that calls the `auth-email-2fa` edge function. On success, route to a robust Sidebar `AdminLayout.tsx`. Ensure unauthenticated users are redirected back to login.</action>
  <verify>UI renders at `/admin`, rejects unauthenticated access, and sidebar displays navigation links.</verify>
  <done>Admin layout is locked behind explicit 2FA login flow.</done>
</task>

<task type="auto">
  <name>Task 2: Implement Cities & Hospitals Management</name>
  <files>src/apps/admin/pages/CitiesHospitals.tsx</files>
  <action>Build data tables to manage `cities` and `hospitals` tables using Shadcn UI. Implement toggles to update `is_active` status for cities and hospitals, effectively removing them from the patient marketplace. Include a form to create new hospitals.</action>
  <verify>Data tables fetch correctly from Supabase; toggling status updates the database via RLS (platform_admin context).</verify>
  <done>Platform Admin can fully control the visibility of regional entities.</done>
</task>

</tasks>

<verification>
Launch the local dev server. Navigate to `/admin`. Login using a seeded admin account (or mock). Verify that the Cities/Hospitals grid renders and a toggle click successfully mutates the backend.
</verification>

<success_criteria>
Admin interface is secure, inaccessible to patients/clinics, and successfully controls the marketplace boundaries.
</success_criteria>

<output>
After completion, create `.planning/phases/02-admin-control-panel/02-01-SUMMARY.md`
</output>
