# Phase 3: Hospital Dashboard - Context

**Gathered:** 2026-03-03
**Status:** Ready for planning
**Source:** PRD Express Path

<domain>
## Phase Boundary

The Hospital Dashboard is a SaaS application built for Hospital Administrators. It manages the hospital's profile, subscriptions, doctor assignments, department/services configuration, and unified slot management for appointments. Operations must integrate synchronously with the unified core backend.
</domain>

<decisions>
## Implementation Decisions

### Target Users & Authentication
- **Hospital Admin**: Authenticates via Email + Password.
- **Mandatory 2FA** is required upon login.
- **JWT Session** management using the unified auth architecture.

### Subscription Model
- **Plans available**: ₹6,999 or ₹12,999.
- **Onboarding offer**: 6-month Growth plan provided for free initially.
- **Auto-renew**: Enabled by default but users can cancel anytime.
- **Marketplace Visibility**: The hospital and its affiliated doctors are automatically disabled from the marketplace after subscription expiry.

### Modules Required
1. **Dashboard**: Shows Total bookings, Revenue summary, Commission summary, Subscription status, and Marketplace active indicator.
2. **Doctors Module**: Add doctors, map doctors to the hospital (multi-hospital mapping must be respected), soft remove mappings, and view individual doctor performance.
3. **Slot Management**: Configure slots per doctor per hospital, set consultation times/intervals, set max patients per slot, and **must strictly use the unified slot engine** established in Phase 1.
4. **Departments**: Manage specializations and map services.
5. **Scan/Lab Services**: Add services, set pricing, and manage availability.
6. **Billing**: View subscription details, commission logs, invoice history, and toggle auto-renew settings.

### Security & Access Rules
- Hospital cannot edit the platform commission rate.
- Hospital cannot modify WhatsApp/Wallet pricing.
- Hospital cannot view other hospitals' data (RLS enforcement).
- Doctor multi-hospital mapping must be fully respected across the ecosystem.

### Claude's Discretion
- Database schema expansions needed for Departments, and Scan/Lab Services mapped to hospitals.
- Specific layout implementations for the routing structure behind `/hospital/*` (similar to Admin shell).
- Invoice generation logic mock implementation until final billing phase.
</decisions>

<specifics>
## Specific Ideas
- Multi-hospital mapping: A doctor exists globally (`doctors` table) but is connected to the hospital likely via a junction relationship or array, meaning removal from one hospital does not delete the doctor.
- Use shadcn/ui and Recharts for the Dashboard summary view.
</specifics>

<deferred>
## Deferred Ideas
- None — PRD covers phase scope.
</deferred>

---

*Phase: 03-hospital-dashboard*
*Context gathered: 2026-03-03 via PRD Express Path*
