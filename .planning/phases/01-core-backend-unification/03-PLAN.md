---
phase: 01-core-backend-unification
plan: 03
type: execute
wave: 2
depends_on: ["02"]
files_modified: ["supabase/functions/api-wallet/index.ts", "src/pages/Booking.tsx"]
autonomous: true
requirements: ["CORE-01"]

must_haves:
  truths:
    - "Wallet balance deducts on Meta interactions"
    - "Patient booking interface invokes unified API instead of direct DB writes"
  artifacts:
    - path: "supabase/functions/api-wallet/index.ts"
      provides: "WhatsApp wallet deducting logic"
    - path: "src/pages/Booking.tsx"
      provides: "Existing form refactored for new Edge function"
  key_links:
    - from: "src/pages/Booking.tsx"
      to: "api-booking Edge Function"
      via: "supabase.functions.invoke"
---

<objective>
Refactor the Booking interface to use the new Unified APIs and finalize the Wallet API core logic.

Purpose: Prevent duplicate booking logic on the client by pointing it to the newly shipped edge functions. Ensure meta conversation wallet deductions are locked.
Output: Modified `Booking.tsx` and the final `api-wallet` Edge Function.
</objective>

<execution_context>
@./.gemini/get-shit-done/workflows/execute-plan.md
@./.gemini/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/ROADMAP.md
@.planning/STATE.md
@.planning/phases/01-core-backend-unification/02-SUMMARY.md
</context>

<tasks>

<task type="auto">
  <name>Task 1: Implement Wallet API</name>
  <files>supabase/functions/api-wallet/index.ts</files>
  <action>Create `api-wallet` Edge Function handling WhatsApp message initiations. It must check the clinic's wallet table and deduct cost according to the platform's conversation tracking model before sending the request out via MSG91.</action>
  <verify>Deno lints the function successfully.</verify>
  <done>Wallet constraint validation blocks sending if balance is insufficient.</done>
</task>

<task type="auto">
  <name>Task 2: Refactor Patient Booking UI</name>
  <files>src/pages/Booking.tsx</files>
  <action>Refactor internal submit handlers inside `Booking.tsx`. Strip out any direct `supabase.from('appointments').insert()` calls. Replace with `await supabase.functions.invoke('api-booking', { body: bookingData })`. Ensure loading UI remains responsive.</action>
  <verify>Typescript compilation succeeds on `src/pages/Booking.tsx`.</verify>
  <done>Client relies explicitly on Edge Functions for its database inserts.</done>
</task>

</tasks>

<verification>
Typescript does not report any client-side breaks.
</verification>

<success_criteria>
Booking.tsx relies on Edge Function. Wallet API created.
</success_criteria>

<output>
After completion, create `.planning/phases/01-core-backend-unification/01-03-SUMMARY.md`
</output>
