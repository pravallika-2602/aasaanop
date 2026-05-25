---
phase: 02-admin-control-panel
plan: 02
type: execute
wave: 2
depends_on: ["01"]
files_modified: ["src/apps/admin/pages/ClinicsDoctors.tsx", "src/apps/admin/pages/FinancialControl.tsx"]
autonomous: true
requirements: ["ADM-01", "ADM-02"]

must_haves:
  truths:
    - "Doctors can be mapped to multiple hospitals simultaneously."
    - "Wallet margins and transaction flat fees are globally configurable."
  artifacts:
    - path: "src/apps/admin/pages/ClinicsDoctors.tsx"
      provides: "Provider & Doctor Directory"
    - path: "src/apps/admin/pages/FinancialControl.tsx"
      provides: "Wallet & Subscription Controls"
  key_links:
    - from: "src/apps/admin/pages/FinancialControl.tsx"
      to: "Backend Settings Table"
      via: "PostgreSQL updates"
---

<objective>
Implement Clinics & Doctors management, plus the Financial Control panel for pricing, wallet margins, and base commissions.

Purpose: Allow platform administrators to directly manage the healthcare provider registry and modify platform financial variables dynamically.
Output: Clinics/Doctors UI tables and a dedicated Financial Settings form.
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
  <name>Task 1: Providers & Doctor Registry</name>
  <files>src/apps/admin/pages/ClinicsDoctors.tsx</files>
  <action>Build data tables to manage `clinics` and `doctors`. Provide functionality to create profiles, assign doctors to a specific `hospital_id` (representing the one-to-many model via multiple specific entries if necessary, or array mappings depending on Phase 1 schema), and deactivate listings.</action>
  <verify>Provider table accurately retrieves all clinics and doctors on the platform; toggle modifications commit to Database.</verify>
  <done>Admins can view and suspend any clinic or doctor across the entire ecosystem.</done>
</task>

<task type="auto">
  <name>Task 2: Financial Settings Center</name>
  <files>src/apps/admin/pages/FinancialControl.tsx</files>
  <action>Create a settings dashboard allowing admins to configure `whatsapp_wallet_margin_percentage`, `flat_fee_op`, `flat_fee_scan`, and `flat_fee_lab`. (Note: Because Phase 1 may not have created a dedicated settings table, execute a quick Supabase raw query using `.rpc` or just manage it inside a new `platform_settings` table that you create dynamically during task execution via a Supabase migration script).</action>
  <verify>Submitting the form overrides current system variables for all future calculations.</verify>
  <done>Platform operators can fine-tune pricing without touching code.</done>
</task>

</tasks>

<verification>
Create a test change in the Financial Control page and query the DB immediately after to confirm variables reflect the update. Ensure doctor mapped to a deactivated hospital shows appropriate 'warning' styling in the UI.
</verification>

<success_criteria>
Provider marketplace operates synchronously with Admin toggles. System-wide pricing is effectively modularized via DB state.
</success_criteria>

<output>
After completion, create `.planning/phases/02-admin-control-panel/02-02-SUMMARY.md`
</output>
