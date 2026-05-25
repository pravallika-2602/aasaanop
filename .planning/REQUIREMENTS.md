# Requirements

## v1 Requirements

### Core Architecture
- [x] **CORE-01**: Unified Slot Engine API in Edge Functions
- [x] **CORE-02**: JWT-based Authentication across applications (OTP/Email)
- [x] **CORE-03**: Payment integration via PhonePe & Commission Logic
- [x] **CORE-04**: Global Role-Based Access Control (RLS) enforcement

### Clinic Dashboard
- [ ] **CLIN-01**: Clinic Owner / Receptionist standard views
- [ ] **CLIN-02**: Walk-in queue management & WhatsApp token integration
- [ ] **CLIN-03**: Prescription upload & WhatsApp notification
- [ ] **CLIN-04**: Subscription auto-renew & cancellation toggle
- [ ] **CLIN-05**: Wallet recharge & Meta conversation tracking

### Hospital Dashboard
- [x] **HOSP-01**: Doctor to Hospital mapping and slot configuration
- [x] **HOSP-02**: Department & Services (Scan, Lab) management
- [x] **HOSP-03**: Subscriptions and Commission logs view
- [x] **HOSP-04**: Revenue and Bookings dashboard

### Doctor Application
- [ ] **DOC-01**: Today View grouped clearly by hospital
- [ ] **DOC-02**: Appointment detail (Complaint, Reports, Notes, Prescription)
- [ ] **DOC-03**: Patient history access (own patients only)

### Admin Control Panel
- [x] **ADM-01**: Cities, Clinics, Hospitals & Doctors management
- [x] **ADM-02**: Wallet margin control & pricing adjustments
- [x] **ADM-03**: Refund approval override
- [x] **ADM-04**: Global Audit Logs tracking

### Traceability
- CORE-01 → Phase 1
- CORE-02 → Phase 1 
- CORE-03 → Phase 1
- CORE-04 → Phase 1
- ADM-01 → Phase 2
- ADM-02 → Phase 2
- ADM-03 → Phase 2
- ADM-04 → Phase 2
- HOSP-01 → Phase 3
- HOSP-02 → Phase 3
- HOSP-03 → Phase 3
- HOSP-04 → Phase 3
- CLIN-01 → Phase 4
- CLIN-02 → Phase 4
- CLIN-03 → Phase 4
- CLIN-04 → Phase 4
- CLIN-05 → Phase 4
- DOC-01 → Phase 5
- DOC-02 → Phase 5
- DOC-03 → Phase 5

## v2 Requirements
- Support Video Consultation module
- Separate marketing module

## Out of Scope
- Slot editing by doctors (Must be done via hospital/clinic dashboard)
- Doctor revenue view within the Doctor app (Billing handled at clinic/hospital level)
