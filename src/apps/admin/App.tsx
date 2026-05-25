import { Routes, Route, Navigate } from "react-router-dom";
import AdminLayout from "./components/AdminLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import CitiesHospitals from "./pages/CitiesHospitals";
import ClinicsDoctors from "./pages/ClinicsDoctors";
import FinancialControl from "./pages/FinancialControl";
import RefundManagement from "./pages/RefundManagement";
import GlobalAuditLogs from "./pages/GlobalAuditLogs";
import RevenueInsights from "./pages/RevenueInsights";
import WalletManagement from "./pages/WalletManagement";
import PayoutManagement from "./pages/PayoutManagement";
import CityAnalytics from "./pages/CityAnalytics";
import SubscriptionManagement from "./pages/SubscriptionManagement";
import PatientsManagement from "./pages/PatientsManagement";
import BookingsOverride from "./pages/BookingsOverride";
import ComplianceLegal from "./pages/ComplianceLegal";
import MarketingDashboard from "./pages/MarketingDashboard";


export default function AdminApp() {
    return (
        <Routes>
            <Route path="login" element={<Login />} />
            <Route path="/" element={<AdminLayout />}>
                <Route index element={<Dashboard />} />
                {/* Infrastructure */}
                <Route path="cities-hospitals" element={<CitiesHospitals />} />
                <Route path="analytics" element={<CityAnalytics />} />
                <Route path="marketing" element={<MarketingDashboard />} />

                {/* Entities */}
                <Route path="clinics-doctors" element={<ClinicsDoctors />} />
                <Route path="patients" element={<PatientsManagement />} />
                {/* Bookings */}
                <Route path="bookings" element={<BookingsOverride />} />
                {/* Finance */}
                <Route path="revenue" element={<RevenueInsights />} />
                <Route path="wallet" element={<WalletManagement />} />
                <Route path="payouts" element={<PayoutManagement />} />
                <Route path="commissions" element={<FinancialControl />} />
                {/* Subscriptions */}
                <Route path="subscriptions" element={<SubscriptionManagement />} />
                {/* Disputes & Compliance */}
                <Route path="refunds" element={<RefundManagement />} />
                <Route path="compliance" element={<ComplianceLegal />} />
                {/* Logs */}
                <Route path="audit-logs" element={<GlobalAuditLogs />} />
            </Route>
            <Route path="*" element={<Navigate to="/admin/cities-hospitals" replace />} />
        </Routes>
    );
}
