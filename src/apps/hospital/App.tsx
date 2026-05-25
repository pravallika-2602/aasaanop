import { Routes, Route, Navigate } from "react-router-dom";
import HospitalLayout from "./components/HospitalLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Doctors from "./pages/Doctors";
import Departments from "./pages/Departments";
import SlotManagement from "./pages/SlotManagement";
import Services from "./pages/Services";
import Billing from "./pages/Billing";
import DiagnosticDashboard from "./pages/DiagnosticDashboard";
import DiagnosticServiceManagement from "./pages/DiagnosticServiceManagement";
import AdvancedAnalytics from "./pages/AdvancedAnalytics";
import Wallet from "./pages/Wallet";

import Payouts from "./pages/Payouts";

export default function HospitalApp() {
    return (
        <Routes>
            <Route path="login" element={<Login />} />
            <Route path="/" element={<HospitalLayout />}>
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="analytics" element={<AdvancedAnalytics />} />
                <Route path="diagnostic-hub" element={<DiagnosticDashboard />} />
                <Route path="diagnostic-services" element={<DiagnosticServiceManagement />} />
                <Route path="doctors" element={<Doctors />} />
                <Route path="departments" element={<Departments />} />
                <Route path="slots" element={<SlotManagement />} />
                <Route path="services" element={<Services />} />
                <Route path="billing" element={<Billing />} />
                <Route path="wallet" element={<Wallet />} />
                <Route path="payouts" element={<Payouts />} />
                {/* other routes will be added in further plans */}
            </Route>
            <Route path="*" element={<Navigate to="/hospital/dashboard" replace />} />
        </Routes>
    );
}
