# Phase 4: Clinic Dashboard - Context

**Gathered:** 2026-03-03
**Status:** Ready for planning
**Source:** PRD & Phase Requirements Mapping

<domain>
## Phase Boundary

The Clinic Dashboard is an operational SaaS tool meant for Clinic Owners and Receptionists. Unlike the Hospital ecosystem, it also strongly emphasizes Day-to-Day Operations like Walk-in Queue Management, WhatsApp notification triggers (token system), and a prepaid Wallet for sending those messages. It also handles basic Prescriptions, Subscriptions, and visibility on the broader Aasaanop marketplace.
</domain>

<decisions>
## Implementation Decisions

### Target Users & Authentication
- **Roles**: Clinic Owner / Receptionist.
- **Authentication**: JWT-based OTP authentication (via MSG91 usually) or Email fallback if configured.
- UI will live under `src/apps/clinic/`.

### Subscription & Wallet Management
- **Subscription**: Controls marketplace visibility. Features an auto-renew toggle and cancellation settings (Requirements CLIN-04).
- **Wallet**: A prepaid deduction model used to trigger WhatsApp messages to patients. Tracking Meta conversation credits per use (Requirements CLIN-05).

### Queue & Core Operations
- **Walk-in Queue**: Receptionists can add patients locally to the daily queue, producing a WhatsApp token alert directly to the patient's phone (Requirements CLIN-02).
- **Prescriptions**: Mechanism to securely upload an Rx document and optionally trigger a WhatsApp notification with a link to the patient (Requirements CLIN-03).
- **Core Views**: Standard dashboard providing operational stats similar to Hospital but scaled to a clinic level (Requirements CLIN-01).

### Security & Access Rules
- Clinics can only view and mutate their own queue, wallet, and prescription data via strict RLS.
- Must seamlessly interact with the global `bookings` table via the unified appointment mechanism defined in Phase 1 if applicable, but priority here is the offline-to-online walk-in queue logic.
- External triggers (MSG91 WhatsApp) should be handled via Supabase Edge Functions logically triggered from the client, securing API keys safely away from frontend environments.
</decisions>

<specifics>
## Specific Ideas
- The Wallet should show "Available Credits" and have an interface pointing to a recharge Stripe/PhonePe flow.
- A dedicated Queue screen where patients can be marked as "Waiting", "In-Consultation", or "Completed".
</specifics>

<deferred>
## Deferred Ideas
- Video Consultation specific workflows (deferred to v2).
</deferred>

---

*Phase: 04-clinic-dashboard*
*Context gathered: 2026-03-03*
