import { useState, useEffect } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useAppAuth } from "@/shared/hooks/useAppAuth";
import { authService } from "@/modules/auth/auth.service";
import DashboardSidebar from "@/shared/components/layout/DashboardSidebar";
import { BellRing } from "lucide-react";
import { Avatar, AvatarFallback } from "@/shared/components/ui/avatar";
import AdminBottomNav from "./AdminBottomNav";
import { cn } from "@/lib/utils";

export default function AdminLayout() {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const [pageTitle, setPageTitle] = useState("Admin Overview");
    const [adminUser, setAdminUser] = useState({ name: "Admin", email: "" });
    const [collapsed, setCollapsed] = useState(() => {
        return localStorage.getItem("aasaan_admin_sidebar") === "true";
    });

    const { isAuthorized, isLoading } = useAppAuth("admin_token", "platform_admin", "/admin/login");

    useEffect(() => {
        const path = pathname.split('/').pop() || "";
        const titleMap: Record<string, string> = {
            "": "System Overview",
            "cities-hospitals": "Infrastructure",
            "clinics-doctors": "Providers",
            "patients": "Patient Registry",
            "bookings": "Appointments",
            "revenue": "Financial Ledger",
            "wallet": "Messaging Wallet",
            "commissions": "Revenue Controls",
            "payouts": "Settlements",
            "subscriptions": "Subscription Mgmt",
            "refunds": "Refund Center",
            "compliance": "Medical Audit",
            "marketing": "Growth Ops",
            "audit-logs": "Global Logs"
        };
        setPageTitle(titleMap[path] || "Admin Console");
    }, [pathname]);

    useEffect(() => {
        if (isAuthorized) {
            authService.getSession().then(({ data: { session } }) => {
                const name = session?.user?.user_metadata?.name || session?.user?.email?.split('@')[0] || "Admin";
                const email = session?.user?.email || "";
                setAdminUser({ name, email });
            });
        }
    }, [isAuthorized]);

    useEffect(() => {
        localStorage.setItem("aasaan_admin_sidebar", String(collapsed));
    }, [collapsed]);

    if (isLoading || !isAuthorized) {
        return (
            <div className="h-screen w-full flex items-center justify-center bg-slate-50">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    const handleLogout = async () => {
        authService.clearRoleTokens();
        await authService.signOut();
        navigate("/admin/login");
    };

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
            {/* Mobile Top Bar */}
            <header className="h-14 flex md:hidden items-center justify-between px-4 bg-white border-b border-slate-200 fixed top-0 inset-x-0 z-50">
                <span className="font-black text-primary text-xl tracking-tighter">aasaanop</span>

                <h2 className="text-xs font-bold text-slate-800 absolute left-1/2 -translate-x-1/2 truncate max-w-[120px]">
                    {pageTitle}
                </h2>

                <div className="flex items-center gap-3">
                    <button className="p-2 text-slate-400">
                        <BellRing className="w-5 h-5" />
                    </button>
                    <Avatar className="w-8 h-8 border border-slate-200">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                            {adminUser.name[0]}
                        </AvatarFallback>
                    </Avatar>
                </div>
            </header>

            <DashboardSidebar
                dashboard="admin"
                role="Platform Admin"
                onLogout={handleLogout}
                user={adminUser}
                collapsed={collapsed}
                onToggleCollapse={() => setCollapsed(v => !v)}
            />

            <div className={cn(
                "flex-1 flex flex-col min-w-0 transition-all duration-200",
                "pt-14 md:pt-0",
                "pb-20 md:pb-0",
                collapsed ? "md:ml-16" : "md:ml-56"
            )}>
                <header className="h-16 hidden md:flex items-center justify-between px-8 bg-white border-b border-slate-100 sticky top-0 z-20">
                    <h2 className="text-sm font-semibold text-slate-700">{pageTitle}</h2>
                    <div className="flex items-center gap-3">
                        <div className="px-3 py-1 rounded-full bg-slate-100 text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                            Region: AP &amp; TG
                        </div>
                    </div>
                </header>

                <main className="flex-1 p-4 md:p-8">
                    <div className="max-w-7xl mx-auto">
                        <Outlet />
                    </div>
                </main>
            </div>

            <AdminBottomNav />
        </div>
    );
}
