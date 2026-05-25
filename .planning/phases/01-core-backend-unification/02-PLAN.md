---
phase: 01-core-backend-unification
plan: 02
type: execute
wave: 1
depends_on: []
files_modified: ["supabase/functions/api-booking/index.ts", "supabase/functions/webhook-phonepe/index.ts"]
autonomous: true
requirements: ["CORE-01", "CORE-03"]

must_haves:
  truths:
    - "Slot bookings execute via a unified lock-safe Edge Function"
    - "Payment commissions and confirmations process via external webhook"
  artifacts:
    - path: "supabase/functions/api-booking/index.ts"
      provides: "Unified central slot booking logic"
    - path: "supabase/functions/webhook-phonepe/index.ts"
      provides: "PhonePe callback handling"
  key_links:
    - from: "supabase/functions/webhook-phonepe/index.ts"
      to: "PostgreSQL appointments table"
      via: "status trigger updates"
---

<objective>
Implement the unified slot booking logic and external payment webhook handling in robust Edge Functions.

Purpose: Prevent duplicate booking conflicts and centralize commission assignments logic. No more client-side transaction logic.
Output: Two Edge functions ready for invocation.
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
  <name>Task 1: Implement Unified Booking API</name>
  <files>supabase/functions/api-booking/index.ts</files>
  <action>Develop `api-booking` Edge Function taking `doctorId`, `slotTime`, `patientId`. Use pessimistic row-level locking or strict database UPSERT transaction logic to prevent double bookings if multiple users hit the specific timeslot simultaneously. Ensure functionality supports both Clinic/Hospital walkthrough bookings and Patient app bookings.</action>
  <verify>Deno linter passes on codebase.</verify>
  <done>Edge function code securely enforces slot locking exclusively via backend logic.</done>
</task>

<task type="auto">
  <name>Task 2: Implement PhonePe Webhook</name>
  <files>supabase/functions/webhook-phonepe/index.ts</files>
  <action>Develop `webhook-phonepe` Edge Function acting as a public callback URL. It must verify the X-VERIFY signature header, locate the `appointment` via transaction payload, update its status, and properly log the flat commission rates depending on the service (OP, Scan, Lab).</action>
  <verify>Deno check validates the syntax and edge runtime exports.</verify>
  <done>Webhook signature validation and DB updates are implemented securely.</done>
</task>

</tasks>

<verification>
File dependencies resolve and compile correctly in Deno. Edge functions successfully implement the architecture described in roadmap.
</verification>

<success_criteria>
Booking architecture is centralized into Supabase Edge Functions. PhonePe callbacks parse commissions dynamically.
</success_criteria>

<output>
After completion, create `.planning/phases/01-core-backend-unification/01-02-SUMMARY.md`
</output>
