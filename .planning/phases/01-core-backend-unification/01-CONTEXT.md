# Phase 1: Core & Backend Unification - Context

**Gathered:** 2026-03-03
**Status:** Ready for planning

<domain>
## Phase Boundary

Set up the global role-based access control (RLS) policies, centralize the slot booking engine in an Edge Function, and unify authentication logic (OTP for patients/clinics/doctors, Email+password+2fa for admins).
</domain>

<decisions>
## Implementation Decisions

### Auth & User Roles
- Store `role` (patient, clinic, doctor, hospital_admin, platform_admin) in the Supabase Auth JWT User Metadata.
- This allows native RLS policies to check the role natively in Postgres without needing complex foreign key joins to user tables.

### Slot Engine Conflict Resolution
- Use a dedicated Edge Function (`book-slot`) with PostgreSQL transaction tracking (or pessimistic row-level locking) to prevent multiple users from booking the same slot at the exact same millisecond. This ensures zero duplicate bookings across the platform interfaces.

### Edge Function Architecture
- Split Edge Functions logically by domain (e.g., `api-booking`, `api-wallet`, `webhook-phonepe`, `auth-email-2fa`) rather than routing everything through a single, massive API dispatcher. This avoids the 400 Bad Request scaling errors seen in prior app components.

### Payment Webhook Handling
- Integrations must use PhonePe.
- A public webhook Edge Function will receive the callback, verify its signature, unlock the booking, and subsequently distribute limits and commissions.
</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- Supabase client integration exists in `src/integrations/supabase/client.ts`.
- Booking form UI logic exists in the Patient app (`src/pages/Booking.tsx`), which MUST be refactored to point to the new unified Edge Functions.

### Established Patterns
- Heavy usage of `@tanstack/react-query` to fetch from Supabase.
- Direct database writes in components must be removed in favor of `supabase.functions.invoke()`.
</code_context>

<specifics>
## Specific Ideas
- Maintain historical appointment records intact even when subscriptions expire.
- Strict API input validation to avoid the Supabase Dispatcher errors.
</specifics>

<deferred>
## Deferred Ideas
- None — discussion stayed within phase scope
</deferred>

---

*Phase: 01-core-backend-unification*
*Context gathered: 2026-03-03*
