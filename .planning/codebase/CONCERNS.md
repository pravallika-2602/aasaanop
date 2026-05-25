# Codebase Concerns

**Analysis Date:** 2026-03-03

## Tech Debt

**Booking Page Logic:**
- Issue: Excessive logic within the `Booking.tsx` component (routing, state, slot locking, coupons, booking, edge function calls).
- Files: `src/pages/Booking.tsx`.
- Impact: Harder to test, maintain, and reuse logic.
- Fix approach: Extract booking logic into a custom `useBooking` hook. Move edge function URLs and calls into a dedicated service layer.

**Supabase Client usage:**
- Issue: Mixing `supabase.functions.invoke()` (recommended) with manual `fetch()` calls to Edge Function URLs.
- Files: `src/pages/Booking.tsx` (line 114).
- Impact: Inconsistent auth handling and error management.
- Fix approach: Use `supabase.functions.invoke('send-booking-confirmation', ...)` consistently.

**Duplicate Data Fetching:**
- Issue: Direct `supabase.from(...).select()` calls sprinkled across multiple page components instead of shared hooks.
- Files: `src/pages/Booking.tsx`, `src/pages/Doctors.tsx`, `src/pages/Hospitals.tsx`.
- Impact: Redundant code and inconsistent data shapes.
- Fix approach: Create shared React Query hooks for common entities (doctors, hospitals, slots).

## Known Bugs

**File Upload Placeholder:**
- Symptoms: The UI allows selecting files in the booking flow, but they are not actually uploaded or linked to the booking in `confirmBooking`.
- Files: `src/pages/Booking.tsx` (lines 36, 223, 96).
- Trigger: User selects files and confirms booking.
- Workaround: None. Reports are simply not saved.

## Security Considerations

**Hardcoded API Keys:**
- Risk: `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_URL` are hardcoded in `src/integrations/supabase/client.ts`.
- Files: `src/integrations/supabase/client.ts`.
- Current mitigation: None (standard for "anon" keys in SPAs, but should still use env vars).
- Recommendations: Move all keys to `.env` and reference via `import.meta.env`.

**RLS Gaps:**
- Risk: Potential for unauthorized access if RLS is not strictly enforced on the `slots` or `bookings` tables.
- Files: `supabase/migrations/`.
- Recommendations: Audit all migrations for proper `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` and `CREATE POLICY` statements.

## Performance Bottlenecks

**Slot Locking Latency:**
- Problem: Slot locking involves a round-trip to the DB before proceeding to the next step.
- Files: `src/pages/Booking.tsx` (line 72).
- Cause: Synchronous wait for update completion.
- Improvement path: Optimistic locking or a more robust reservation system in an Edge Function.

## Fragile Areas

**Booking Flow State:**
- Files: `src/pages/Booking.tsx`.
- Why fragile: Multi-step form state management using a single large component. If the page refreshes, progress is lost.
- Safe modification: Use a persistent state (URL params or local storage) for the booking flow steps.
- Test coverage: Minimal (only `example.test.ts` detected).

## Scaling Limits

**Slot Engine:**
- Current capacity: Sequential slot locking via Postgres updates.
- Limit: High-concurrency booking events may lead to race conditions or locking contention.
- Scaling path: Implement a specialized reservation queue or use Postgres advisory locks.

## Missing Critical Features

**Payment Integration:**
- Problem: "Payment gateway integration coming soon" (line 287). Bookings are confirmed without actual payment.
- Blocks: Monetization and real-world usage.

**Wallet Integration:**
- Problem: WhatsApp wallet mentioned in core architecture but not implemented in the patient app.
- Blocks: Unified payment/subscription model.

## Test Coverage Gaps

**Core Flows:**
- What's not tested: Auth flow, Booking flow, Profile updates.
- Files: `src/pages/`.
- Risk: Regressions in critical user paths could go unnoticed.
- Priority: High.

---

*Concerns audit: 2026-03-03*
