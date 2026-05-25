---
phase: 02-admin-control-panel
plan: 03
type: execute
wave: 3
depends_on: ["02"]
files_modified: ["src/apps/admin/pages/RefundManagement.tsx", "src/apps/admin/pages/GlobalAuditLogs.tsx"]
autonomous: true
requirements: ["ADM-03", "ADM-04"]

must_haves:
  truths:
    - "Refund dispute approvals must be securely triggered by human platform operators."
    - "All administrative and critical actions map to a read-only global audit log interface."
  artifacts:
    - path: "src/apps/admin/pages/RefundManagement.tsx"
      provides: "Dispute UI for Operator Override"
    - path: "src/apps/admin/pages/GlobalAuditLogs.tsx"
      provides: "Immutable System Logs Table"
  key_links:
    - from: "src/apps/admin/pages/RefundManagement.tsx"
      to: "PostgreSQL Bookings status updates"
      via: "Row-Level explicit actions"
---

<objective>
Introduce the Refund Dispute handling module and the Global Audit Logging view to track actions securely.

Purpose: Automate the final human-in-the-loop loops for disputes and operational transparency requirements.
Output: Two high-impact analytic and operational pages in the Admin Portal.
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
  <name>Task 1: Refund Dispute Processing</name>
  <files>src/apps/admin/pages/RefundManagement.tsx</files>
  <action>Build an interface indexing `bookings` with a `status` of `disputed` or `refund_pending`. Provide primary action buttons corresponding to "Approve Refund" and "Deny Refund". Include the API mock functionality to call the PhonePe refund endpoint (mimicked for Phase 2, real in Phase 8) and updating the booking record concurrently.</action>
  <verify>Disputed bookings render accurately. Action buttons successfully toggle the localized status to `cancelled_refunded`.</verify>
  <done>Manual override of payment issues becomes exclusively accessible via this portal.</done>
</task>

<task type="auto">
  <name>Task 2: Global Audit Trail Dashboard</name>
  <files>src/apps/admin/pages/GlobalAuditLogs.tsx</files>
  <action>Create a read-only table analyzing high-value system events. If an `audit_logs` table doesn't formally exist via migration yet, add a simple 1-table up-migration `202603XX_audit_logs.sql` tracking `(user_id, action_type, entity_affected, previous_state, new_state)` and display it safely within this page (with pagination/filters).</action>
  <verify>Admin operations recorded in previous plans manifest visibly in this trail dashboard.</verify>
  <done>Super-users achieve 100% visibility into chronological application mutability.</done>
</task>

</tasks>

<verification>
Simulate a refund approval. The action should successfully persist as an entry inside the newly created Audit Log overview sequentially.
</verification>

<success_criteria>
Financial resolutions are logged, and platform history cannot be stealth-deleted by standard actors.
</success_criteria>

<output>
After completion, create `.planning/phases/02-admin-control-panel/02-03-SUMMARY.md`
</output>
