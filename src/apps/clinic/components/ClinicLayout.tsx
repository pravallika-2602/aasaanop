import { useState, useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { authService } from "@/modules/auth/auth.service";
import { clinicService } from "@/modules/clinic/clinic.service";
import { useAppAuth } from "@/shared/hooks/useAppAuth";
import DashboardSidebar from "@/shared/components/layout/DashboardSidebar";
import ClinicBottomNav from "./ClinicBottomNav";
import {
    LayoutDashboard,
    Users,
    UserRound,
    Wallet,
    ShieldCheck,
    BellRing,
    UserPlus,
    CalendarCheck,
    FileText,
    Clock,
    BarChart2,
    Settings,
    MessageSquare,
    CalendarDays
} from "lucide-react";
import {
    Avatar,
    AvatarFallback,
} from "@/shared/components/ui/avatar";
import { cn } from "@/lib/utils";

export default function ClinicLayout() {
    const navigate = useNavigate();
    const [userName, setUserName] = useState("Clinic Admin");
    const [userEmail, setUserEmail] = useState("");
    const [clinicId, setClinicId] = useState<string | null>(null);
    const [isSubscribed, setIsSubscribed] = useState(true);
    const [collapsed, setCollapsed] = useState(() => {
        const saved = localStorage.getItem("aasaan_clinic_sidebar");
        return saved === "true";
    });

    const { isAuthorized, isLoading } = useAppAuth("clinic_token", "clinic", "/clinic/login");

    useEffect(() => {
        if (isAuthorized) {
            const getContext = async () => {
                try {
                    const { data: { session } } = await authService.getSession();
                    const name = session?.user?.user_metadata?.name || "Clinic Admin";
                    const cid = session?.user?.app_metadata?.clinic_id || session?.user?.user_metadata?.clinic_id;
                    setClinicId(cid || null);
                    setUserName(name);
                    setUserEmail(session?.user?.email || "clinic@aasaanop.com");

                    // Fetch actual subscription status to drive facility status
                    if (clinicId) {
                        const { data: subscription } = await clinicService.getSubscription(clinicId);
                        // @ts-ignore - dynamic status check
                        setIsSubscribed(subscription?.status === 'active' || subscription?.is_active === true);
                    }
                } catch (error) {
                    console.error("Error fetching context:", error);
                }
            };
            getContext();
        }
    }, [isAuthorized]);

    useEffect(() => {
        localStorage.setItem("aasaan_clinic_sidebar", String(collapsed));
    }, [collapsed]);

    if (isLoading || !isAuthorized) {
        return (
            <div className="h-screen w-full flex items-center justify-center bg-slate-50">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    const navigation = [
        { label: "Dashboard", path: "/clinic/dashboard", icon: LayoutDashboard },
        { label: "Patient Queue", path: "/clinic/queue", icon: Clock },
        { label: "Patients", path: "/clinic/patients", icon: Users },
        { label: "WhatsApp Chat", path: "/clinic/chat", icon: MessageSquare },
        { label: "Follow-ups", path: "/clinic/followups", icon: CalendarCheck },
        { label: "Prescriptions", path: "/clinic/prescriptions", icon: FileText },
        { label: "Schedule", path: "/clinic/schedule", icon: CalendarDays },
        { label: "Wallet", path: "/clinic/wallet", icon: Wallet },
        { label: "Reports", path: "/clinic/reports", icon: BarChart2 },
        { label: "Settings", path: "/clinic/settings", icon: Settings },
    ];

    const handleLogout = async () => {
        authService.clearRoleTokens();
        await authService.signOut();
        navigate("/clinic/login");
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
                <div className="flex items-center gap-3">
                    <button className="p-2 text-slate-400 hover:text-primary transition-colors">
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
                dashboard="clinic"
                role="Clinic"
                onLogout={handleLogout}
                user={{ name: userName, email: userEmail }}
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
                    <div className="flex items-center gap-2">
                        <div className="p-2 bg-primary/10 rounded-lg">
                            <ShieldCheck className="w-5 h-5 text-primary" />
                        </div>
                        <h2 className="text-sm font-bold text-slate-800 tracking-tight">Clinic Operations Hub</h2>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className={cn(
                            "px-3 py-1 rounded-full text-[10px] font-black uppercase border tracking-widest",
                            isSubscribed 
                                ? "bg-green-50 text-green-600 border-green-100" 
                                : "bg-red-50 text-red-600 border-red-100"
                        )}>
                            Facility Status: {isSubscribed ? "Active" : "Paused"}
                        </div>
                    </div>
                </header>

                <main className="flex-1 p-4 md:p-8">
                    <div className="max-w-7xl mx-auto">
                        <Outlet context={{ clinicId }} />
                    </div>
                </main>
            </div>

            {/* Mobile Bottom Nav */}
            <ClinicBottomNav />
        </div>
    );
}
