---
phase: 05-doctor-app
plan: 02
subsystem: doctor-app
tags:
  - consultation
  - workflow
  - prescription
  - files
duration: 15 min
status: proposed
objective: Implement the Appointment Detail View and the Consultation Workflow (Clinical Notes, Follow-up, Rx Upload).
---

# Phase 05 Plan 02: Consultation Workflow & Consultation Detail

The core of the doctor's day is the consultation. This plan focuses on provide a focused, information-dense interface for clinical interactions.

## Tasks
1. **Appointment Detail View**:
   - Create `src/apps/doctor/pages/AppointmentDetail.tsx`.
   - Display patient chief complaint, historical reports, and own treated patient history.
   - Implement "Clinical Notes" field (persists to `bookings` or `medical_notes` table).

2. **Digital Prescription Integration**:
   - Implement prescription upload bridge (reusing file upload logic from Clinic Hub).
   - Ensure prescriptions are saved to `medical_reports` with `doctor_id` and `hospital_id` context.
   - Automatically link the Rx to the current appointment ID.

3. **Follow-up Scheduling**:
   - Implement "Add Follow-up" picker.
   - Send automatic patient reminder via WhatsApp/SMS triggering service (Requirement CLIN-03/DOCT-02).

4. **Restriction Check**:
   - Verify no access to revenue, slots, or external hospital data.
   - Enforce read-only patient history for the doctor's *own* past patients.

## Verification
- [ ] Clinical notes persist correctly to the database.
- [ ] Prescription uploads are successful and visible only in the relevant contexts.
- [ ] Follow-up dates are stored and trigger the notification engine (mock or real).
- [ ] RLS prevents accessing medical records from other doctors.

## Success Criteria
- Doctor can complete a full consultation cycle: Review History -> Add Notes -> Upload Rx -> Set Follow-up.
- All consultation data is stored as part of the Unified Patient Health Record.
