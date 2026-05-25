# External Integrations

**Analysis Date:** 2026-03-03

## APIs & External Services

**Supabase SDK & Platform:**
- Auth - User registration, login, and sessions (OTP-based).
- Database - PostgreSQL with RLS.
- Edge Functions (Deno) - Server-side logic (`send-otp`, `verify-otp`, `send-booking-confirmation`, etc.).
- SDK/Client: `@supabase/supabase-js`.
- Auth: `SUPABASE_PUBLISHABLE_KEY` (configured in Client.ts).

**Messaging & Notifications:**
- WhatsApp/SMS (via Edge Functions) - Used for OTP (`send-otp`) and notifications.
- Likely using Twilio or Meta WhatsApp API, integrated via Supabase Edge Functions.

## Data Storage

**Databases:**
- PostgreSQL (Supabase)
  - Connection: `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY`.
  - Client: `@supabase/supabase-js` (with `Database` type definitions).

**File Storage:**
- Supabase Storage (likely used for profile pictures, medical reports, prescriptions).

**Caching:**
- @tanstack/react-query - Client-side state and caching.

## Authentication & Identity

**Auth Provider:**
- Supabase Auth.
  - Implementation: OTP-based authentication (phone number).
  - Persistence: `localStorage`.
  - Token Management: `JWT` (handled automatically by Supabase client).

## Monitoring & Observability

**Error Tracking:**
- Not explicitly detected in `package.json` (no Sentry/Rollbar).
- Likely using Supabase Function logs.

**Logs:**
- Console logging detected in catch blocks of various components.
- Supabase edge function logs for backend monitoring.

## CI/CD & Deployment

**Hosting:**
- Likely using Lovable/Vercel (suggested by `lovable-tagger` and project name).

**CI Pipeline:**
- GitHub Actions (implied by typical Lovable workflow).

## Environment Configuration

**Required env vars:**
- `SUPABASE_URL`: Edge function/client endpoint.
- `SUPABASE_ANON_KEY`: Client access key.

**Secrets location:**
- Supabase Vault / Edge Function environment variables.

## Webhooks & Callbacks

**Incoming:**
- Supabase Auth Webhooks (not visible in client but likely configured).

**Outgoing:**
- External API calls via Supabase Edge Functions.

---

*Integration audit: 2026-03-03*
