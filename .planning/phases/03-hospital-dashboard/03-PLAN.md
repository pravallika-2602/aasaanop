---
phase: 03-hospital-dashboard
plan: 03
type: execute
wave: 3
depends_on: ["02"]
files_modified: ["supabase/migrations/20260303000004_billing_services_schema.sql", "src/apps/hospital/pages/Services.tsx", "src/apps/hospital/pages/Billing.tsx", "src/apps/hospital/App.tsx"]
autonomous: true
requirements: ["HOSP-03", "HOSP-04"]

must_haves:
  truths:
    - "Services mapped to the hospital must clearly reflect local pricing."
    - "Hospitals can view and configure subscription auto-renew status safely without editing global wallet rates."
  artifacts:
    - path: "supabase/migrations/20260303000004_billing_services_schema.sql"
      provides: "Billing history and Hospital services tables"
    - path: "src/apps/hospital/pages/Services.tsx"
      provides: "Scan and Lab Management"
    - path: "src/apps/hospital/pages/Billing.tsx"
      provides: "Subscriptions details & Invoices"
  key_links:
    - from: "src/apps/hospital/pages/Billing.tsx"
      to: "supabase/migrations/20260303000004_billing_services_schema.sql"
      via: "Subscription plans reading from read-only configurations"
---

<objective>
Execute the Facilities Ancillary Services and Fiscal Management modules (Scan/Lab Services, and Billing & Subscription).

Purpose: Conclude Phase 3 by empowering the Hospital Admin to set up revenue streams (tests, imaging) and continuously maintain their relationship with the Aasaanop Platform via Subscription and Invoice visibility.
Output: Services page, Billing history, Subscription Toggles, Database migration covering entity_services and invoice generation logic.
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
  <name>Task 1: Migration for Subscriptions & Entity Services</name>
  <files>supabase/migrations/20260303000004_billing_services_schema.sql</files>
  <action>Create a migration for `hospital_services` (imaging, lab targets for a specific hospital), `hospital_subscriptions` (current status, plan ID, expiry date, auto-renew flag), and `hospital_billing_history`. Apply row-level security ensuring Hospital Admins have Read/Insert over their own invoices, and Read/Update over their single active subscription record. The migration should also define basic ENUMs if needed.</action>
  <verify>Migration applies cleanly locally, adding necessary relational data layers for ancillary profit centers.</verify>
  <done>Database provides structured storage for facility non-consultation offerings and financial obligations.</done>
</task>

<task type="auto">
  <name>Task 2: Build Ancillary Services Interface</name>
  <files>src/apps/hospital/pages/Services.tsx, src/apps/hospital/App.tsx</files>
  <action>Create `Services.tsx` enabling the addition of unique Lab Tests and Scans, tied to `hospital_id` with specific `price` metrics dynamically mapped to the core application ecosystem. Add to the unified Hospital router.</action>
  <verify>UI layout effectively categorizes and segments Imaging versus Pathology.</verify>
  <done>Hospital administrators deploy physical service configurations to the global patient marketplace.</done>
</task>

<task type="auto">
  <name>Task 3: Implement Billing & Subscription Portal</name>
  <files>src/apps/hospital/pages/Billing.tsx, src/apps/hospital/App.tsx</files>
  <action>Create `Billing.tsx`. Displays the active plan (₹6,999/₹12,999 or Trial limits). Contains a locked toggle for auto-renew and reads the chronological tabular invoice history. Expose commission log aggregations statically retrieved from generic Phase 2 limits. Do not allow users to modify platform fees.</action>
  <verify>View strictly respects Platform constraints while exposing historical spending to the tenant.</verify>
  <done>Corporate accountability fulfilled with tenant statements accessible securely.</done>
</task>

</tasks>

<verification>
Start the Vite local server. Navigate to `/hospital`. Ensure the complete administrative sidebar maps correctly to Doctors, Departments, Slots, Services, and Billing. The UI should compile perfectly without lint errors.
</verification>

<success_criteria>
Hospitals can fully govern both human operators (doctors) and automated/machine processes (labs) across standard temporal restrictions, fully managing their platform SaaS payments transparently.
</success_criteria>

<output>
After completion, create `.planning/phases/03-hospital-dashboard/03-03-SUMMARY.md`
</output>
