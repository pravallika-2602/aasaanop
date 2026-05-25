import { Routes, Route, Navigate } from "react-router-dom";
import ClinicLayout from "./components/ClinicLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Queue from "./pages/Queue";
import FollowUp from "./pages/FollowUp";
import Prescriptions from "./pages/Prescriptions";
import Reports from "./pages/Reports";
import Wallet from "./pages/Wallet";
import Subscription from "./pages/Subscription";
import Patients from "./pages/Patients";
import WhatsAppChat from "./pages/WhatsAppChat";
import Schedule from "./pages/Schedule";
import Settings from "./pages/Settings";

export default function ClinicApp() {
    return (
        <Routes>
            <Route path="login" element={<Login />} />
            <Route path="/" element={<ClinicLayout />}>
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="queue" element={<Queue />} />
                <Route path="walkin" element={<Queue />} />
                <Route path="followups" element={<FollowUp />} />
                <Route path="prescriptions" element={<Prescriptions />} />
                <Route path="patients" element={<Patients />} />
                <Route path="chat" element={<WhatsAppChat />} />
                <Route path="schedule" element={<Schedule />} />
                <Route path="wallet" element={<Wallet />} />
                <Route path="subscription" element={<Subscription />} />
                <Route path="reports" element={<Reports />} />
                <Route path="settings" element={<Settings />} />
            </Route>
            <Route path="*" element={<Navigate to="/clinic/dashboard" replace />} />
        </Routes>
    );
}
