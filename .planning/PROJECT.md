# AASAANOP Multi-Application Platform

## What This Is
Aasaanop is a multi-application healthcare marketplace and SaaS operational platform operating in Andhra Pradesh and Telangana. It provides operational tools for clinics, hospitals, and doctors while facilitating patient bookings and communications. The platform acts solely as a technology facilitator with no medical liability.

## Core Value
A unified healthcare ecosystem where subscriptions control marketplace visibility, bookings are seamlessly managed, and communication is monetized via a WhatsApp wallet model.

## Requirements

### Validated

- ✓ Patient Web Application (Booking, Profiles, Hospitals listings) — V1 Existing

### Active

- [ ] Clinic Dashboard (Modules: Dashboard, Queue, Appointments, Prescription, Wallet, Subscription)
- [ ] Hospital Dashboard (Modules: Dashboard, Doctors, Slots, Departments, Services, Billing)
- [ ] Doctor Application (Modules: Today View, Appointment Detail, Patient History)
- [ ] Admin Control Panel (Modules: Cities, Hospitals, Clinics, Doctors, Subscription, Commission, Wallet, Refunds, Legal, Audit Logs)
- [ ] Unified Slot Engine (cross-app slot management)
- [ ] WhatsApp Wallet Integration (Meta conversation-based pricing integration)
- [ ] Payment & Commission Logic (Flat rate commissions, PhonePe integration)

### Out of Scope

- [Medical Advice] — Platform is a technology facilitator only.
- [Data Deletion on Expiry] — Data must be preserved even if subscription expires; only visibility is toggled.
- [Card Data Storage] — No card data stored on platform.
- [Duplicate Slot Engine] — Do not build separate slot engines; must unify existing one.

## Context
- The Patient Web Application has already been built using Lovable (React 19, Vite 7, Tailwind, Supabase) and acts as the foundation of the repo.
- Backend runs on Supabase (PostgreSQL, Edge Functions, RLS).
- JWT based cross-app authentication, with different methods per role (OTP vs Email/2FA).
- The platform operates on a business model of ₹999/₹1999 (Clinic) and ₹6999/₹12999 (Hospital) subscriptions, plus flat commissions on OP, Scans, and Labs.

## Constraints
- **Tech Stack**: React 19, Vite, Tailwind, Supabase ecosystem. — *Required for consistency with the existing Patient app.*
- **No duplicate logic**: Must use Edge Functions for critical logic (slots, auth, payments, constraints). — *System stability and security.*
- **Edge Functions Only**: All critical logic like bookings, auth, wallet deduction, must run in Edge functions. — *Security requirement.*

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Flat Commission Model | Predictable revenue and easier integration | — Pending |
| Unified Slot Engine | Avoid duplicate booking logic across 4 interfaces | ✓ Good |
| WhatsApp Wallet | Align cost with Meta's per-conversation model | — Pending |

---
*Last updated: 2026-03-03 after initialization*
