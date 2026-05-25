---
phase: 04-clinic-dashboard
plan: 03
type: execute
wave: 3
depends_on: ["02"]
files_modified: ["supabase/migrations/20260303000006_clinic_wallet_subs.sql", "src/apps/clinic/pages/Prescriptions.tsx", "src/apps/clinic/pages/Wallet.tsx", "src/apps/clinic/pages/Subscription.tsx", "src/apps/clinic/App.tsx"]
autonomous: true
requirements: ["CLIN-03", "CLIN-04", "CLIN-05"]

must_haves:
  truths:
    - "Prescriptions uploaded are bound to patient and clinic via secure RLS."
    - "Wallet balance is deducted only on verified WhatsApp triggers."
    - "Marketplace visibility depends on active subscription status."
  artifacts:
    - path: "src/apps/clinic/pages/Wallet.tsx"
      provides: "Prepaid wallet management UI"
    - path: "src/apps/clinic/pages/Subscription.tsx"
      provides: "SaaS plan control panel"
---

<objective>
Finalize Phase 4 by implementing Prescription uploads, Wallet tracking, and Subscription management (Requirements CLIN-03, CLIN-04, CLIN-05).

Purpose: Provide full operational support and financial transparency for clinic partners.
Output: Prescription module, Wallet & Recharge UI, and Subscription management portal.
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
  <name>Task 1: Schema for Wallet & Subscription</name>
  <files>supabase/migrations/20260303000006_clinic_wallet_subs.sql</files>
  <action>Create tables for `clinic_wallet_transactions` (tracking balance) and `clinic_subscriptions` (status, plan, renew). Apply RLS ensuring clinic-specific access.</action>
  <verify>Migration applies cleanly. Data can be read/written by clinical users only.</verify>
  <done>Balance tracking and SaaS membership data structures are ready.</done>
</task>

<task type="auto">
  <name>Task 2: Implement Prescription Upload Module</name>
  <files>src/apps/clinic/pages/Prescriptions.tsx</files>
  <action>Build `Prescriptions.tsx`. Use Supabase Storage to allow PDF/Image uploads. Map these to the `medical_reports` table with clinical notes. Trigger notification upon upload.</action>
  <verify>A file can be uploaded and appears in the clinic's issued prescriptions list.</verify>
  <done>Clinics can digitize patient medical outputs securely.</done>
</task>

<task type="auto">
  <name>Task 3: Wallet & Subscription Pages</name>
  <files>src/apps/clinic/pages/Wallet.tsx, src/apps/clinic/pages/Subscription.tsx, src/apps/clinic/App.tsx</files>
  <action>Create `Wallet.tsx` showing current balance and recharge options. Create `Subscription.tsx` allowing clinics to view plan details (₹999/₹1999) and toggle auto-renew. Wire routes in `ClinicApp.tsx`.</action>
  <verify>Wallet loads correct balance. Subscription toggle updates individual record in `clinic_subscriptions`.</verify>
  <done>Clinic partners have full visibility over their financial and SaaS status.</done>
</task>

</tasks>

<verification>
Verify file upload to Storage. Check balance deduction in DB after mock trigger. Confirm subscription renew flag shifts on UI interaction.
</verification>

<success_criteria>
Clinical operations are fully supported with digital records, automated billing logs, and SaaS controls.
</success_criteria>

<output>
After completion, create `.planning/phases/04-clinic-dashboard/04-03-SUMMARY.md`
</output>
