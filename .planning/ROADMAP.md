# Roadmap

**5 phases** | **20 requirements mapped** | All v1 requirements covered ✓

| # | Phase | Goal | Requirements | Success Criteria |
|---|-------|------|--------------|------------------|
| 1 | Core & Backend Unification | Complete    | 2026-03-03 | 4 |
| 2 | Admin Control Panel | Complete    | 2026-03-03 | 4 |
| 3 | Hospital Dashboard | Complete    | 2026-03-03 | 3 |
| 4 | Clinic Dashboard | Build operational SaaS for small clinics including wallet and queue | CLIN-01, CLIN-02, CLIN-03, CLIN-04, CLIN-05 | 4 |
| 5 | Doctor Application | Build the core clinical tracking application for doctors | DOC-01, DOC-02, DOC-03 | 3 |

### Phase Details

### Phase 1: Core & Backend Unification
Goal: Set up RBAC, unify the slot engine, and configure global authentication
Requirements: CORE-01, CORE-02, CORE-03, CORE-04
Success criteria:
1. Patient app correctly uses the unified Edge Function slot engine without logic duplication.
2. Security tests confirm RLS prevents cross-tenant access.
3. Auth flows verify OTP for patients/clinics/doctors and Email/2FA for admins.
4. Commission constraints and limits effectively applied to booking logic.

### Phase 2: Admin Control Panel
Goal: Global system monitoring, policy adjustments, and override capabilities
Requirements: ADM-01, ADM-02, ADM-03, ADM-04
Success criteria:
1. Platform Admin can toggle specific city activations.
2. Suspended hospitals/clinics immediately disappear from the marketplace.
3. Wallet margins and flat fee values are configurable globally.
4. All actions create consistent trace entries in `audit_logs`.

### Phase 3: Hospital Dashboard
Goal: Build multi-doctor hospital management and service configurations
Requirements: HOSP-01, HOSP-02, HOSP-03, HOSP-04
Success criteria:
1. Hospital Admin can map a doctor and configure their slots.
2. Hospital revenue and specific commission logs are correctly loaded.
3. Scan/Lab services are properly toggled with attached pricing.

### Phase 4: Clinic Dashboard
Goal: Build operational SaaS for small clinics including wallet and queue
Requirements: CLIN-01, CLIN-02, CLIN-03, CLIN-04, CLIN-05
Success criteria:
1. Receptionist can add a walk-in patient and trigger a WhatsApp token message.
2. Clinic subscription status determines marketplace visibility.
3. Wallet properly deduces credits when a Meta conversation occurs.
4. Prescriptions are uploaded and securely accessible.

### Phase 5: Doctor Application
Goal: Build the core clinical tracking application for doctors
Requirements: DOC-01, DOC-02, DOC-03
Success criteria:
1. Doctor's "Today View" functions independently grouped by multiple mapped hospitals.
2. Detail view successfully displays reports and takes clinical notes.
3. Constraints proven: No subscription or financial configuration accessible.
