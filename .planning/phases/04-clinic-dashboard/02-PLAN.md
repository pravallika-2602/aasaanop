---
phase: 04-clinic-dashboard
plan: 02
type: execute
wave: 2
depends_on: ["01"]
files_modified: ["supabase/migrations/20260303000005_clinic_queue.sql", "src/apps/clinic/pages/Queue.tsx", "src/apps/clinic/App.tsx", "supabase/functions/send-whatsapp-token/index.ts"]
autonomous: true
requirements: ["CLIN-02"]

must_haves:
  truths:
    - "Receptionists can add walk-in patients to a real-time queue."
    - "Queue status changes trigger WhatsApp notifications via Edge Functions."
  artifacts:
    - path: "supabase/migrations/20260303000005_clinic_queue.sql"
      provides: "Schema for walk-in queue management"
    - path: "src/apps/clinic/pages/Queue.tsx"
      provides: "Real-time queue dashboard for receptionists"
---

<objective>
Implement the Walk-in Queue management system and integrate WhatsApp token notifications (Requirement CLIN-02).

Purpose: Streamline clinic patient flow and modernize communication via WhatsApp.
Output: Queue Management UI, Backend Schema for Queues, and WhatsApp Notification Edge Function.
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
  <name>Task 1: Database Migration for Clinic Queues</name>
  <files>supabase/migrations/20260303000005_clinic_queue.sql</files>
  <action>Create a migration for `clinic_queues` table to track patients added manually by receptionists. Include status (waiting, in-progress, completed). Apply RLS ensuring clinics can only see their own queue entries.</action>
  <verify>Migration runs successfully and table is reachable via Supabase client.</verify>
  <done>Storage layer for real-time clinic queuing is established.</done>
</task>

<task type="auto">
  <name>Task 2: Build Queue Management UI</name>
  <files>src/apps/clinic/pages/Queue.tsx, src/apps/clinic/App.tsx</files>
  <action>Create `Queue.tsx`. Allow receptionists to: 1. Add walk-in patients (name, phone). 2. View current waiting list. 3. Update status to "Called" or "Completed". Link route in `ClinicApp.tsx`.</action>
  <verify>Interface allows adding a dummy patient and the row appears immediately in the waiting list.</verify>
  <done>Receptionists have a digital tool to manage physical patient flow.</done>
</task>

<task type="auto">
  <name>Task 3: WhatsApp Token Integration</name>
  <files>supabase/functions/send-whatsapp-token/index.ts</files>
  <action>Implement a Supabase Edge Function `send-whatsapp-token` that takes a phone number and token ID to send a WhatsApp message (using MSG91 or similar). Trigger this function from `Queue.tsx` when a patient is added.</action>
  <verify>Function is callable and logs indicate successful trigger (mocking the SMS provider if credits aren't live).</verify>
  <done>Automated communications via WhatsApp are enabled for the queue system.</done>
</task>

</tasks>

<verification>
Add a patient in the Queue UI. Verify they appear in the table and the console logs show the WhatsApp trigger request being dispatched.
</verification>

<success_criteria>
Walk-in queue functionality is fully operational and integrated with WhatsApp notifications.
</success_criteria>

<output>
After completion, create `.planning/phases/04-clinic-dashboard/04-02-SUMMARY.md`
</output>
