---
phase: 03-hospital-dashboard
plan: 01
type: execute
wave: 1
depends_on: []
files_modified: ["src/apps/hospital/App.tsx", "src/apps/hospital/pages/Login.tsx", "src/apps/hospital/pages/Dashboard.tsx", "src/apps/hospital/components/HospitalLayout.tsx", "supabase/functions/auth-email-2fa/index.ts"]
autonomous: true
requirements: ["HOSP-04"]

must_haves:
  truths:
    - "Hospital Admin authenticates securely via Email and 2FA."
    - "Dashboard limits data visibility specifically to the authenticated hospital context."
  artifacts:
    - path: "src/apps/hospital/App.tsx"
      provides: "Hospital application router"
    - path: "src/apps/hospital/pages/Dashboard.tsx"
      provides: "Financial and Booking Overview"
  key_links:
    - from: "src/apps/hospital/pages/Login.tsx"
      to: "supabase/functions/auth-email-2fa/index.ts"
      via: "Edge function login parsing target roles"
---

<objective>
Initialize the Hospital Control Panel shell, enforce Email+2FA authentication (generalizing the edge function to support `hospital_admin`), and build the primary Hospital Dashboard summarizing revenue and bookings (Requirement HOSP-04).

Purpose: Give Hospital Admins their dedicated entry point into the Aasaanop platform and a birds-eye view of their operations.
Output: Secure Router shell, Authentication flow, and the Summary Dashboard.
</objective>

<execution_context>
@./.gemini/get-shit-done/workflows/execute-plan.md
@./.gemini/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/ROADMAP.md
@.planning/STATE.md
@.planning/phases/03-hospital-dashboard/03-CONTEXT.md
</context>

<tasks>

<task type="auto">
  <name>Task 1: Generalize Auth Edge Function & Build Shell</name>
  <files>supabase/functions/auth-email-2fa/index.ts, src/apps/hospital/App.tsx, src/apps/hospital/components/HospitalLayout.tsx, src/apps/hospital/pages/Login.tsx</files>
  <action>Modify `auth-email-2fa/index.ts` to accept an optional `expectedRole` parameter in the payload, allowing it to authenticate either `platform_admin` or `hospital_admin`. If `hospital_admin`, ensure it checks mapping logic accurately (or cleanly injects the role mapping). Create `src/apps/hospital/App.tsx` router, building a `HospitalLayout.tsx` identical in design language to the Admin app but tailored via `hospital_admin` JWT requirements. Build `Login.tsx` passing `expectedRole: "hospital_admin"`.</action>
  <verify>Navigating to `/hospital` routes to Hospital Login. Submitting credentials correctly processes via generic edge function and grants a session scoped to a hospital.</verify>
  <done>Hospital Admins can securely log into their isolated dashboard ring.</done>
</task>

<task type="auto">
  <name>Task 2: Implement Top-Level Dashboard Summary</name>
  <files>src/apps/hospital/pages/Dashboard.tsx</files>
  <action>Create `Dashboard.tsx` displaying high-level metrics bound to the `hospital_id` extracted from the JWT user metadata: Total Bookings, Revenue Summary, Commissions, Subscription Status, and a generic Marketplace active status banner. Use Recharts for a clean visual representation of bookings over the last 7 days.</action>
  <verify>Dashboard renders without RLS crashes and correctly filters data scoped strictly to `auth.jwt() -> metadata -> hospital_id`.</verify>
  <done>Facility operators achieve instant situational awareness upon authentication.</done>
</task>

</tasks>

<verification>
Start the Vite local server. Navigate to `/hospital`. Log in using a mock Hospital Admin account mapping to an active hospital. Check that the dashboard loads the charts appropriately and no global data bleeds into this context.
</verification>

<success_criteria>
System accurately verifies two-factor authentication, establishes a segregated UI layout, and renders aggregated data within horizontal boundaries safely.
</success_criteria>

<output>
After completion, create `.planning/phases/03-hospital-dashboard/03-01-SUMMARY.md`
</output>
