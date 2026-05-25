---
phase: 05-doctor-app
plan: 03
subsystem: doctor-app
tags:
  - history
  - patient-access
  - search
duration: 10 min
status: proposed
objective: Implement the Patient History Search and Doctor-Scoped Patient Records.
---

# Phase 05 Plan 03: Patient History & Federated Search

Doctors often need to see the history of patients they have treated, even if the patient's record belongs to a hospital whose membership has expired. This plan implements federated historical access.

## Tasks
1. **Patient History Search**:
   - Create `src/apps/doctor/pages/PatientHistory.tsx`.
   - Implement searchable patient list (Name/Phone).
   - Scope the list to only patients that have a successful booking with the logged-in `doctor_id`.

2. **Personal Medical Record (PMR) Review**:
   - Create `src/apps/doctor/pages/PatientHistoryDetail.tsx`.
   - Show all *own* notes and prescriptions for the selected patient.
   - Group by appointment date and hospital source.

3. **Historical Data Persistence**:
   - Verify that data access logic does not check for the *hospital's* subscription status when fetching *historical* (past) patient data.
   - Enforce that a doctor can see history from any hospital they worked at, regardless of that hospital's current status on the marketplace.

4. **Federated View Finalization**:
   - Ensure the UI clearly shows which hospital a past records belongs to for clinical context.

## Verification
- [ ] Patient search returns only patients previously consulted by the doctor.
- [ ] Historical records (Notes, Rx) are accessible even if the original hospital is inactive.
- [ ] No cross-doctor record visibility (cannot see notes by another doctor for the same patient).

## Success Criteria
- Doctor can search and find past patients reliably.
- Complete clinical profile of a patient is accessible across multiple hospitals and time periods.
- Full "Historical Access" requirement (DOCT-01) is fulfilled.
