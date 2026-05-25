---
phase: 03-hospital-dashboard
plan: 02
type: execute
wave: 2
depends_on: ["01"]
files_modified: ["supabase/migrations/20260303000003_hospital_doctors_slots.sql", "src/apps/hospital/pages/Doctors.tsx", "src/apps/hospital/pages/SlotManagement.tsx", "src/apps/hospital/pages/Departments.tsx"]
autonomous: true
requirements: ["HOSP-01", "HOSP-02"]

must_haves:
  truths:
    - "Doctors can work in multiple hospitals securely."
    - "Hospital slots must utilize the unified phase 1 slot engine semantics."
  artifacts:
    - path: "supabase/migrations/20260303000003_hospital_doctors_slots.sql"
      provides: "Schema adjustments for multi-hospital mappings and generic slot config"
    - path: "src/apps/hospital/pages/Doctors.tsx"
      provides: "Hospital-level doctor tracking"
    - path: "src/apps/hospital/pages/SlotManagement.tsx"
      provides: "Unified core slot definition interface"
  key_links:
    - from: "src/apps/hospital/pages/Doctors.tsx"
      to: "supabase/migrations/20260303000003_hospital_doctors_slots.sql"
      via: "Junction table mapping"
---

<objective>
Execute the Medical Management module comprising Multi-Hospital Doctor Mappings, Department categorization, and the core unified Slot Configuration engine (Requirements HOSP-01, HOSP-02).

Purpose: Give Hospital Admins control over their practitioner roster and available time blocks while rigidly adhering to the strict platform requirement that doctors can float between multiple facilities without creating duplicate user data.
Output: Doctors page, Slot Settings page, Departments page, and necessary mapping Database Migrations.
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
  <name>Task 1: Migration for Multi-Mapping & Departments</name>
  <files>supabase/migrations/20260303000003_hospital_doctors_slots.sql</files>
  <action>Create a migration that establishes a `hospital_doctors` junction table (if not using array). This allows multiple mappings. Add `departments` table referencing `hospital_id`. Apply RLS policies to allow `hospital_admin` context to view and manage their specific junction records.</action>
  <verify>Migration runs smoothly and provides RLS protection dynamically.</verify>
  <done>Database strictly enforces multi-hospital availability logically without duplicating doctor entities.</done>
</task>

<task type="auto">
  <name>Task 2: Build Providers & Departments Pages</name>
  <files>src/apps/hospital/pages/Doctors.tsx, src/apps/hospital/pages/Departments.tsx, src/apps/hospital/App.tsx</files>
  <action>Create `Doctors.tsx` and `Departments.tsx`. `Doctors.tsx` shows practitioners currently active at the facility and supports mapping new ones via global ID query/soft-removal. `Departments.tsx` handles simple CRUD of specializations/wards. Connect both routes to `hospital/App.tsx` router.</action>
  <verify>UI renders empty state/mock data locally parsing JWT constraints inherently.</verify>
  <done>Visual interfaces deployed for managing physical medical capacity.</done>
</task>

<task type="auto">
  <name>Task 3: Implement Slot Engine Controller</name>
  <files>src/apps/hospital/pages/SlotManagement.tsx, src/apps/hospital/App.tsx</files>
  <action>Create `SlotManagement.tsx` to configure consultation recurring slots per mapped doctor for the calling `hospital_id`. Integrate the route. Utilize Supabase standard table schemas assumed in Phase 1 (start_time, end_time, capacity). Prevent duplicate/overlapping configurations.</action>
  <verify>Slot configuration layout renders successfully and integrates with the router, ensuring all calls strictly attach `hospital_id` parameter constraints.</verify>
  <done>Centralized availability blocks established for patient apps to later consume.</done>
</task>

</tasks>

<verification>
Ensure all three interfaces appear in the Hospital Layout sidebar and render correctly without console errors or RLS violations using standard Supabase mock data methodologies via Vite.
</verification>

<success_criteria>
Schema upgraded for M:N doctor/hospital relations securely, mappings controllable through UI, and granular booking configurations exposed to the operators.
</success_criteria>

<output>
After completion, create `.planning/phases/03-hospital-dashboard/03-02-SUMMARY.md`
</output>
