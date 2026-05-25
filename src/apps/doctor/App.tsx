import { Routes, Route, Navigate } from "react-router-dom";
import DoctorLayout from "./components/DoctorLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Analytics from "./pages/Analytics";
import AppointmentDetail from "./pages/AppointmentDetail";
import PatientHistory from "./pages/PatientHistory";
import Earnings from "./pages/Earnings";
import Profile from "./pages/Profile";
import Slots from "./pages/Slots";
import AIScribe from "./pages/AIScribe";
import Followups from "./pages/Followups";
import Prescriptions from "./pages/Prescriptions";
import { Clock, IndianRupee, ShieldAlert, FileText } from "lucide-react";
import { Card, CardContent } from "@/shared/components/ui/card";

const ComingSoon = ({ title, icon: Icon }: { title: string; icon: React.ElementType }) => (
    <div className="p-8 flex items-center justify-center min-h-[60vh]">
        <Card className="max-w-md w-full border-dashed border-2 border-slate-200 bg-white/50 backdrop-blur-sm rounded-[2rem]">
            <CardContent className="pt-10 pb-10 flex flex-col items-center text-center space-y-4">
                <div className="w-16 h-16 rounded-3xl bg-primary/5 flex items-center justify-center">
                    <Icon className="w-8 h-8 text-primary/30" />
                </div>
                <div className="space-y-1">
                    <h3 className="text-xl font-black text-slate-800 tracking-tight">{title}</h3>
                    <p className="text-sm text-slate-400 font-medium tracking-tight">
                        We're currently finalizing this module for the V2 deployment. <br />
                        Please check back shortly.
                    </p>
                </div>
                <div className="pt-2">
                    <div className="px-3 py-1 rounded-full bg-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                        <ShieldAlert className="w-3 h-3" />
                        Module In Development
                    </div>
                </div>
            </CardContent>
        </Card>
    </div>
);

export default function DoctorApp() {
    return (
        <Routes>
            <Route path="login" element={<Login />} />

            <Route element={<DoctorLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="analytics" element={<Analytics />} />
                <Route path="history" element={<PatientHistory />} />
                <Route path="followups" element={<Followups />} />
                <Route path="prescriptions" element={<Prescriptions />} />
                <Route path="slots" element={<Slots />} />
                <Route path="earnings" element={<Earnings />} />
                <Route path="profile" element={<Profile />} />
                <Route path="appointments/:id" element={<AppointmentDetail />} />
                <Route path="consultation/:id" element={<AIScribe />} />
            </Route>

            <Route path="*" element={<Navigate to="/doctor" replace />} />
        </Routes>
    );
}
