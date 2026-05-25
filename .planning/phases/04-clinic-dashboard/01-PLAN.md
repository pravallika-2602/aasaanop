---
phase: 04-clinic-dashboard
plan: 01
type: execute
wave: 1
depends_on: []
files_modified: ["src/apps/clinic/App.tsx", "src/apps/clinic/components/ClinicLayout.tsx", "src/apps/clinic/pages/Login.tsx", "src/apps/clinic/pages/Dashboard.tsx", "src/App.tsx"]
autonomous: true
requirements: ["CLIN-01"]

must_haves:
  truths:
    - "Clinic Owner/Receptionist authenticates securely via OTP."
    - "Dashboard displays metrics scoped to the specific clinic_id."
  artifacts:
    - path: "src/apps/clinic/App.tsx"
      provides: "Clinic application router"
    - path: "src/apps/clinic/pages/Dashboard.tsx"
      provides: "Operational summary for clinics"
---

<objective>
Initialize the Clinic Dashboard shell, implement OTP-based authentication, and build the primary Clinic Dashboard summarizing clinical operations (Requirement CLIN-01).

Purpose: Establishment of a dedicated workspace for Clinic owners and front-desk staff.
Output: Secure Router shell, Auth flow, and the Summary Dashboard.
</objective>

<execution_context>
@./.gemini/get-shit-done/workflows/execute-plan.md
@./.gemini/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/ROADMAP.md
@.planning/STATE.md
@.planning/phases/04-clinic-dashboard/04-CONTEXT.md
</context>

<tasks>

<task type="auto">
  <name>Task 1: Build Clinic App Shell & Router</name>
  <files>src/apps/clinic/App.tsx, src/apps/clinic/components/ClinicLayout.tsx, src/apps/clinic/pages/Login.tsx, src/App.tsx</files>
  <action>Create `src/apps/clinic` directory structure. Build `ClinicApp.tsx` router and `ClinicLayout.tsx` with a professional medical aesthetic. Implement `Login.tsx` using the platform's OTP-based auth flow (mocked or using existing supabase auth if applicable). Mount the app under `/clinic/*` in the main `src/App.tsx`.</action>
  <verify>Navigating to `/clinic` redirects to login correctly. Login yields a session scoped to a clinic.</verify>
  <done>Clinic app shell is live and accessible via secure login.</done>
</task>

<task type="auto">
  <name>Task 2: Implement Clinic Dashboard View</name>
  <files>src/apps/clinic/pages/Dashboard.tsx</files>
  <action>Build a comprehensive `Dashboard.tsx` displaying: Today's Appointments, Active Queue count, Available Wallet Balance, and Subscription Status. Use cards and icons for a premium feel.</action>
  <verify>Dashboard renders metrics filtered by the `clinic_id` found in the user's JWT metadata.</verify>
  <done>Clinic staff can see their daily operational status at a glance.</done>
</task>

</tasks>

<verification>
Ensure the routing works correctly. Mock a clinic session and verify that the dashboard loads with relevant placeholder or real data (if available).
</verification>

<success_criteria>
Clinic app is mounted correctly, auth is functional, and the dashboard provides a high-level operational overview.
</success_criteria>

<output>
After completion, create `.planning/phases/04-clinic-dashboard/04-01-SUMMARY.md`
</output>
