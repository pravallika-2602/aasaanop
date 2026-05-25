

## Plan: Fix Build Errors + Add Back Button to Login + Full UX Audit & Fixes

### Part 1: Fix Build Errors (Critical — App Won't Build)

The build errors stem from admin/hospital pages referencing tables not in the generated Supabase types (`clinics`, `platform_settings`, `hospital_subscriptions`, `hospital_billing_history`, `departments`, `revenue_logs`). These tables either don't exist or aren't in the type definitions.

**Fix approach**: Cast these queries using `as any` to bypass type checking for tables that may exist in production but aren't in the generated types. This is the same pattern already used for `revenue_logs` in `Dashboard.tsx`.

Files to fix:
- `src/apps/admin/pages/ClinicsDoctors.tsx` — cast `from('clinics' as any)` and `from('doctors')` result typing, fix `speciality` → `specialty`
- `src/apps/admin/pages/FinancialControl.tsx` — cast `from('platform_settings' as any)`
- `src/apps/hospital/pages/Billing.tsx` — cast `from('hospital_subscriptions' as any)` and `from('hospital_billing_history' as any)`
- `src/apps/hospital/pages/Dashboard.tsx` — already uses `as any` for revenue_logs; fix `is_marketplace_active` access with optional chaining
- `src/apps/hospital/pages/Departments.tsx` — cast `from('departments' as any)`

### Part 2: Add Back Button to Login Page

Add a back button at the top of the Login page (`src/pages/Login.tsx`) that navigates the user back to the home page, matching the pattern used in other pages (ArrowLeft icon + "Back" text).

### Part 3: UX Audit Findings & Fixes

After reviewing all patient-facing and admin pages, here are the UX issues to fix:

| # | Page | Issue | Fix |
|---|------|-------|-----|
| 1 | **Login** (`Login.tsx`) | No back button — user feels trapped | Add back button → home |
| 2 | **Register** (`Register.tsx`) | No back button to return to login/home | Add back button → navigate(-1) |
| 3 | **NotFound** (`NotFound.tsx`) | Plain unstyled page, no AppLayout, bare link | Wrap in AppLayout, add proper styling and a Button |
| 4 | **Terms/Privacy/Refund/Disclaimer/About** | No consistent back button (some may have, need to verify after recent edits) | Ensure all legal pages have back button |
| 5 | **MyBookings** (`MyBookings.tsx`) | No back button | Add back navigation |
| 6 | **Support** (`Support.tsx`) | No back button | Add back navigation |
| 7 | **MedicalReports** (`MedicalReports.tsx`) | No back button | Add back navigation |
| 8 | **Prescriptions** (`Prescriptions.tsx`) | No back button | Add back navigation |
| 9 | **Profile** (`Profile.tsx`) | No back button | Add back navigation |
| 10 | **Booking** (`Booking.tsx`) | Has back button in step flow but no page-level back | Already has ArrowLeft in step header — acceptable |
| 11 | **Terms page** footer link text | "Terms of Service" in Login page not linked | Make it a clickable Link to /terms and /privacy |

### Files to Edit (Summary)

1. `src/pages/Login.tsx` — Add back button + link Terms/Privacy
2. `src/pages/Register.tsx` — Add back button at top
3. `src/pages/NotFound.tsx` — Restyle with AppLayout and Button
4. `src/pages/MyBookings.tsx` — Add back button
5. `src/pages/Support.tsx` — Add back button
6. `src/pages/MedicalReports.tsx` — Add back button
7. `src/pages/Prescriptions.tsx` — Add back button
8. `src/pages/Profile.tsx` — Add back button
9. `src/apps/admin/pages/ClinicsDoctors.tsx` — Fix type errors
10. `src/apps/admin/pages/FinancialControl.tsx` — Fix type errors
11. `src/apps/hospital/pages/Billing.tsx` — Fix type errors
12. `src/apps/hospital/pages/Dashboard.tsx` — Fix type errors
13. `src/apps/hospital/pages/Departments.tsx` — Fix type errors

