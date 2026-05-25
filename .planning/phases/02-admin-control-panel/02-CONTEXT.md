# Phase 2: Admin Control Panel - Context

**Gathered:** 2026-03-03
**Status:** Ready for planning

<domain>
## Phase Boundary

Global system monitoring, policy adjustment, and override capabilities. A SaaS interface explicitly and exclusively for the Platform Administrator.
</domain>

<decisions>
## Implementation Decisions

### Authentication
- Platform Admins specifically authenticate with **Email + Password**.
- **Mandatory 2FA** is required upon login.
- Session timeout enforced at **30 minutes**.
- Audit logs are required for all authenticated admin actions.

### Feature Modules
1. **Cities**: Add city, activate/deactivate toggles, view city metrics.
2. **Hospitals**: Create hospital profile, assign subscription plan, override subscription, suspend hospital, view specific billing.
3. **Clinics**: Create clinic profile, assign plan, enable wallet usage, waive subscription (grace period).
4. **Doctors**: Create doctor profile, map doctor to multiple hospitals simultaneously, deactivate mappings, suspend doctor platform-wide.
5. **Subscription Control**: Modify raw pricing (e.g., ₹999 -> ₹1200), extend grace periods, lock early adopter pricing indefinitely, override auto-renew defaults.
6. **Commission Control**: Set values globally or specifically (OP ₹50, Scan ₹75, Lab ₹40).
7. **WhatsApp Wallet Control**: Set individual conversation price, view `meta_cost` vs platform `margin`, monitor platform SMS/WhatsApp usage limits.
8. **Refund Management**: Approve or deny dispute refunds (integrates with PhonePe history), track open disputes.
9. **Legal & Compliance**: Store read-only policy acceptance logs by users, handle explicit user data deletion requests, export audit logs in CSV/PDF formats.
10. **Analytics**: Revenue breakdown aggregators: City-wise bookings, subscription revenue vs commission revenue vs wallet revenue.

### Security
- Strict RLS enforced so standard clinics/hospitals cannot query these internal tables.
- No actual user data deletion upon expiry (only visibility toggled hidden).
- Export capabilities restricted to Platform Admin `role`.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- Shadcn UI components in `src/components/ui` will heavily accelerate the dashboard build (Tables, Cards, Badges, Tabs).
- React Router provides the layout structures needed.

### Application Boundaries
- Will live alongside the patient app in a Vite monorepo-style structure or within `src/apps/admin` to keep dependencies linked but UI separate.
</code_context>

<specifics>
## Specific Ideas
- "Build Admin Panel first. Then Hospital. Then Clinic. Then Doctor." (Build order confirmed).
- Utilize a classic robust sidebar navigation menu for the 10 distinct modules.
</specifics>

<deferred>
## Deferred Ideas
- None — all explicitly listed items are V1 requirements.
</deferred>

---

*Phase: 02-admin-control-panel*
*Context gathered: 2026-03-03*
