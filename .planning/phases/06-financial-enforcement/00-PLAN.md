# Phase 06: Financial Enforcement & Subscription Automation

## 🎯 Strategic Objective
Transition Aasaanop from a functional prototype to a robust, commercially viable platform by implementing high-integrity financial logging, automated subscription enforcement, and precision wallet mechanics.

## 🛠️ Work Items

### 1. Financial Ledger & Commission Engine (Priority 1)
- **Database Schema**: Create `revenue_logs` to track gross, net, and commissions per transaction.
- **Trigger Logic**: Implement Postgres triggers or Edge Function logic to record financial entries immediately upon payment confirmation.
- **Accuracy Guarantee**: Handle refund adjustments and partial cancellations to prevent revenue leakage.

### 2. Autonomous Subscription Enforcement
- **Cron Job**: Deploy an Edge Function (`enforce-subscriptions`) triggered daily via Supabase Cron (pg_net/pg_cron).
- **Grace Period Logic**: Implement 3-day grace periods before disabling marketplace visibility.
- **Hard Enforcement**: Update `is_marketplace_active` on hospitals/clinics and ensure the slot engine respects this flag.

### 3. Precision WhatsApp Wallet Mechanics
- **Meta-window Logic**: Record conversation-based pricing (`meta_cost`), `charged_amount`, and `margin`.
- **Atomic Transactions**: Ensure deduplication and balance integrity using Postgres transactions for wallet debits.
- **Blocking Mechanism**: Hard-block WhatsApp notifications if wallet balance is below threshold.

### 4. System-Wide Audit & Financial States
- **State Machine**: Introduce `commission_state` and `wallet_state` to decouple financial status from operational booking status.
- **Global Audit Logs**: Implement `audit_logs` table to track sensitive administrative changes (e.g., wallet top-ups, refund approvals).

## 🚀 Execution Sequence

### Plan 1: Foundation for Financial Integrity
- [ ] **Migration**: Create `revenue_logs`, `audit_logs`, and enhanced `wallet_transactions`.
- [ ] **Logic**: Update `api-booking` and `webhook-phonepe` (mock) to populate the revenue ledger.

### Plan 2: Subscription Automation
- [ ] **Function**: Implement `enforce-subscriptions` Edge Function.
- [ ] **Integration**: Connect subscription expiry to the slot locking mechanism.

### Plan 3: Precision Wallet & Revenue Dashboard
- [ ] **Logic**: Refine wallet deduction logic for WhatsApp notifications.
- [ ] **UI (Admin)**: Create the Financial Control dashboard in `src/apps/admin` using real ledger data.

---

## ✅ Self-Check / Success Criteria
- [ ] Booking commission is logged automatically.
- [ ] Subscription expiry correctly sets `is_marketplace_active = false`.
- [ ] Refund logic reverses the specific commission entry for that `booking_id`.
- [ ] Wallet cannot go negative during concurrent WhatsApp requests.
