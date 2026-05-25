# Aasaanop - Unified Healthcare Marketplace

A SaaS platform for healthcare providers and a marketplace for patients in Andhra Pradesh and Telangana.

## 🏗️ Core Architecture
- **Frontend**: Vite + React + Tailwind + Framer Motion (Vercel)
- **Backend**: Supabase (PostgreSQL, RLS, Storage, Auth)
- **Business Logic**: Supabase Edge Functions (Deno/TypeScript)
- **Financials**: Atomic Ledger with Wallet Integration
- **Marketplace**: Unified Slot Engine with Atomic Locking

## 🚀 Setup & Development

### 🌍 Application Domains
- **Patient App**: `aasaanop.com`
- **Admin Hub**: `aasaanop.com/admin`
- **Hospital Dashboard**: `aasaanop.com/hospital`
- **Doctor Portal**: `aasaanop.com/doctor`
- **API Engine**: `api.aasaanop.com`

### 🛠️ Local Development

1. **Clone the repository**
   ```sh
   git clone <YOUR_GIT_URL>
   cd aasaanop
   ```

2. **Install dependencies**
   ```sh
   npm install
   ```

3. **Configure Environment**
   Create a `.env` file with the following:
   ```env
   VITE_SUPABASE_URL="https://api.aasaanop.com"
   VITE_SUPABASE_PUBLISHABLE_KEY="your-anon-key"
   ```

4. **Run the app**
   ```sh
   npm run dev
   ```

## 🔒 Security & Compliance
- **RLS (Row Level Security)**: Enforced across all tables.
- **JWT Auth**: Patient identity verified via Edge Functions.
- **Financial Audit**: Immutable revenue logs for payouts.

## 📈 Analytics & Scaling
- **Performance**: Atomic slot locking for high-concurrency booking.
- **Analytics**: Linear forecasting for facility revenue.
- **Regional Data**: Global city heatmap for admin oversight.

---
© 2026 Aasaanop Team. All rights reserved.
