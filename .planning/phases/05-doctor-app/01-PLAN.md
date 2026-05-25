---
phase: 05-doctor-app
plan: 01
subsystem: doctor-app
tags:
  - backend
  - auth
  - mobile
  - multi-hospital
duration: 15 min
status: proposed
objective: Initialize the Doctor App shell, implement OTP-based authentication, and create the multi-hospital grouped dashboard.
---

# Phase 05 Plan 01: Doctor Shell & Multi-Hospital Auth

Initialize the specialized Doctor workspace within the Aasaanop platform. Doctors require a clean, medical-grade interface that seamlessly handles their affiliation across multiple hospitals.

## Tasks
1. **App Shell & Routing**:
   - Create `src/apps/doctor` structure.
   - Implement `DoctorLayout.tsx` with hospital-selection and quick stats.
   - Integrate `/doctor/*` routes into the main application.

2. **Secure Authentication**:
   - Leverage the `auth-otp` Edge Function with `expectedRole: 'doctor'`.
   - Update `Login.tsx` for the Doctor app to handle phone login.

3. **Multi-Hospital Dashboard**:
   - Create `Dashboard.tsx`.
   - Implement "Hospital Sections" in the UI to group today's appointments.
   - Fetch real-time bookings scoped to the logged-in `doctor_id`.

4. **Schema Review**:
   - Ensure `hospital_doctors` mapping exists and is correctly populated for multi-hospital testing.

## Verification
- [ ] OTP login generates JWT with `doctor_id` metadata.
- [ ] Dashboard displays appointments segmented by hospital (including names and logos).
- [ ] Correctly scopes data to the individual doctor only (no cross-doctor data).
- [ ] UI reflects a premium, clinical aesthetic.

## Success Criteria
- Doctor can login and see which hospital they are seeing patients for today.
- Historical bookings remain visible even if a hospital's subscription status changes.
- Seamless navigation between hospital-managed patient lists.
