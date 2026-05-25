import { useState, useEffect } from "react";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import { authService } from "@/modules/auth/auth.service";
import { useAppAuth } from "@/shared/hooks/useAppAuth";
import DashboardSidebar from "@/shared/components/layout/DashboardSidebar";
import {
    Activity,
    Calendar,
    History,
    UserCircle,
    Stethoscope,
    BellRing,
    LayoutDashboard,
    Users,
    FileText,
    Clock,
    MapPin,
    ChevronDown
} from "lucide-react";
import { 
    Avatar, 
    AvatarFallback 
} from "@/shared/components/ui/avatar";
import { 
    Popover, 
    PopoverContent, 
    PopoverTrigger 
} from "@/shared/components/ui/popover";
import { doctorService } from "@/modules/doctor/doctor.service";
import DoctorBottomNav from "./DoctorBottomNav";
import { cn } from "@/lib/utils";

export default function DoctorLayout() {
    const navigate = useNavigate();
    const [userName, setUserName] = useState("Doctor");
    const [userEmail, setUserEmail] = useState("");
    const [clinics, setClinics] = useState<any[]>([]);
    const [activeClinic, setActiveClinic] = useState<any>(null);
    const [collapsed, setCollapsed] = useState(() => {
        const saved = localStorage.getItem("aasaan_doctor_sidebar");
        return saved === "true";
    });
    const [pageTitle, setPageTitle] = useState("Dashboard");
    const { pathname } = useLocation();

    const { isAuthorized, isLoading } = useAppAuth("doctor_token", "doctor", "/doctor/login");

    useEffect(() => {
        const path = pathname.split('/').pop() || "";
        const titleMap: Record<string, string> = {
            "": "Dashboard",
            "dashboard": "Dashboard",
            "analytics": "Analytics",
            "history": "Patient History",
            "followups": "Follow-ups",
            "prescriptions": "Prescriptions",
            "slots": "Slots",
            "earnings": "Earnings",
            "profile": "My Profile"
        };
        setPageTitle(titleMap[path] || "Clinical Workspace");
    }, [pathname]);

    useEffect(() => {
        if (isAuthorized) {
            const getContext = async () => {
                const { data: { session } } = await authService.getSession();
                const name = session?.user?.user_metadata?.name || "Practitioner";
                setUserName(name);
                setUserEmail(session?.user?.email || "doctor@aasaanop.com");

                // Fetch Linked Clinics
                const doctorId = session?.user?.id;
                if (doctorId) {
                    const { data: linkedClinics } = await doctorService.getMyClinics(doctorId);
                    if (linkedClinics && linkedClinics.length > 0) {
                        const formatted = linkedClinics.map((lc: any) => lc.hospitals);
                        setClinics(formatted);
                        
                        // Load active clinic from localStorage or default to first
                        const savedClinicId = localStorage.getItem("aasaan_doctor_active_clinic");
                        const initial = formatted.find((c: any) => c.id === savedClinicId) || formatted[0];
                        setActiveClinic(initial);
                    }
                }
            };
            getContext();
        }
    }, [isAuthorized]);

    useEffect(() => {
        localStorage.setItem("aasaan_doctor_sidebar", String(collapsed));
    }, [collapsed]);

    useEffect(() => {
        if (activeClinic) {
            localStorage.setItem("aasaan_doctor_active_clinic", activeClinic.id);
        }
    }, [activeClinic]);

    if (isLoading || !isAuthorized) {
        return (
            <div className="h-screen w-full flex items-center justify-center bg-slate-50">
                <div className="w-8 h-8 border-4 border-primary/20 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    const navigation = [
        { label: "Today's Schedule", path: "/doctor", icon: Calendar },
        { label: "Analytics", path: "/doctor/analytics", icon: Activity },
        { label: "Patient History", path: "/doctor/history", icon: History },
        { label: "My Profile", path: "/doctor/profile", icon: UserCircle },
    ];

    const handleLogout = async () => {
        authService.clearRoleTokens();
        await authService.signOut();
        navigate("/doctor/login");
    };

    const userInitials = userName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
            {/* Mobile Top Bar */}
            <header className="h-14 flex md:hidden items-center justify-between px-4 bg-white border-b border-slate-200 fixed top-0 inset-x-0 z-50">
                <div className="flex items-center gap-2">
                    <span className="font-black text-primary text-xl tracking-tighter">aasaanop</span>
                </div>
                
                <h2 className="text-xs font-bold text-slate-800 absolute left-1/2 -translate-x-1/2 truncate max-w-[120px]">
                    {pageTitle}
                </h2>

                <div className="flex items-center gap-3">
                    <button className="p-2 text-slate-400">
                        <BellRing className="w-5 h-5" />
                    </button>
                    <Avatar className="w-8 h-8 border border-slate-200">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                            {userInitials}
                        </AvatarFallback>
                    </Avatar>
                </div>
            </header>

            {/* Desktop Sidebar */}
            <DashboardSidebar
                dashboard="doctor"
                role="Doctor"
                onLogout={handleLogout}
                user={{ name: `Dr. ${userName}`, email: userEmail }}
                collapsed={collapsed}
                onToggleCollapse={() => setCollapsed(!collapsed)}
            />

            <div 
                className={cn(
                    "flex-1 flex flex-col min-w-0 transition-all duration-200",
                    "pt-14 md:pt-0", // Mobile top bar offset
                    "pb-20 md:pb-0", // Mobile bottom nav offset
                    collapsed ? "md:ml-16" : "md:ml-56" // Sidebar offset
                )}
            >
                {/* Desktop Header */}
                <header className="h-16 hidden md:flex items-center justify-between px-8 bg-white border-b border-slate-200 sticky top-0 z-20">
                    <div className="flex items-center gap-4">
                        <div className="p-2 bg-primary/10 rounded-lg">
                            <Stethoscope className="w-5 h-5 text-primary" />
                        </div>
                        <h2 className="text-sm font-bold text-slate-800 tracking-tight">Clinical Workspace</h2>
                        
                        {/* Clinic Selector Pill */}
                        {clinics.length > 0 && (
                            <Popover>
                                <PopoverTrigger asChild>
                                    <button className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-full hover:bg-slate-100 transition-all active:scale-[0.98]">
                                        <MapPin className="w-3.5 h-3.5 text-primary" />
                                        <span className="text-[11px] font-bold text-slate-700">{activeClinic?.name || "Select Clinic"}</span>
                                        <ChevronDown className="w-3 h-3 text-slate-400" />
                                    </button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[240px] p-2 rounded-2xl shadow-elevated border-slate-100" align="start">
                                    <div className="space-y-1">
                                        <p className="px-2 py-1 text-[10px] font-black text-slate-400 uppercase tracking-widest">Linked Clinics</p>
                                        {clinics.map((clinic) => (
                                            <button
                                                key={clinic.id}
                                                onClick={() => setActiveClinic(clinic)}
                                                className={cn(
                                                    "flex items-center gap-3 w-full p-2.5 rounded-xl text-left transition-all",
                                                    activeClinic?.id === clinic.id 
                                                        ? "bg-primary/10 text-primary" 
                                                        : "hover:bg-slate-50 text-slate-600"
                                                )}
                                            >
                                                <div className={cn(
                                                    "w-1.5 h-1.5 rounded-full",
                                                    activeClinic?.id === clinic.id ? "bg-primary" : "bg-slate-200"
                                                )} />
                                                <span className="text-xs font-bold">{clinic.name}</span>
                                            </button>
                                        ))}
                                    </div>
                                </PopoverContent>
                            </Popover>
                        )}
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="px-3 py-1 rounded-full bg-green-50 text-[10px] font-black text-green-600 uppercase tracking-widest border border-green-100 italic">Live Console: Connected</div>
                    </div>
                </header>

                <main className="flex-1 p-4 md:p-8">
                    <div className="max-w-7xl mx-auto">
                        <Outlet context={{ activeClinicId: activeClinic?.id }} />
                    </div>
                </main>
            </div>

            {/* Mobile Bottom Nav */}
            <DoctorBottomNav />
        </div>
    );
}
