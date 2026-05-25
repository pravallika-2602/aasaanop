import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
    LayoutDashboard,
    LogOut,
    ChevronLeft,
    ChevronRight,
    ShieldCheck,
    Settings,
    Users,
    CalendarCheck,
    FileText,
    Clock,
    IndianRupee,
    BarChart2,
    User,
    MessageSquare,
    Wallet,
    Activity,
    Building2,
    Calendar,
    MapPin,
    UserSquare,
    Layers,
    ShieldAlert,
    Stethoscope,
    Megaphone,
    History,
    CreditCard
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/shared/components/ui/tooltip";

interface SidebarItem {
    label: string;
    path: string;
    icon: LucideIcon;
}

interface SidebarSection {
    header: string;
    items: SidebarItem[];
}

interface DashboardSidebarProps {
    dashboard: 'clinic' | 'doctor' | 'hospital' | 'admin';
    role: string;
    onLogout: () => void;
    user: { name: string; email: string };
    collapsed?: boolean;
    onToggleCollapse?: () => void;
}

const clinicNavItems: SidebarItem[] = [
    { label: "Dashboard", path: "/clinic/dashboard", icon: LayoutDashboard },
    { label: "Patient Queue", path: "/clinic/queue", icon: Clock },
    { label: "Patients", path: "/clinic/patients", icon: Users },
    { label: "WhatsApp Chat", path: "/clinic/chat", icon: MessageSquare },
    // { label: "Follow-ups", path: "/clinic/followups", icon: CalendarCheck },
    // { label: "Prescriptions", path: "/clinic/prescriptions", icon: FileText },
    { label: "Wallet", path: "/clinic/wallet", icon: Wallet },
    { label: "Reports", path: "/clinic/reports", icon: BarChart2 },
    { label: "Settings", path: "/clinic/settings", icon: Settings },
];

const doctorNavItems: SidebarItem[] = [
    { label: "Today", path: "/doctor/dashboard", icon: LayoutDashboard },
    { label: "Patients", path: "/doctor/history", icon: Users },
    // { label: "Follow-ups", path: "/doctor/followups", icon: CalendarCheck },
    // { label: "Prescriptions", path: "/doctor/prescriptions", icon: FileText },
    { label: "Slots", path: "/doctor/slots", icon: Clock },
    { label: "Earnings", path: "/doctor/earnings", icon: IndianRupee },
    { label: "Analytics", path: "/doctor/analytics", icon: BarChart2 },
    { label: "Profile", path: "/doctor/profile", icon: User },
];

const hospitalNavItems: SidebarItem[] = [
    { label: "Overview", path: "/hospital/dashboard", icon: Activity },
    { label: "Staff", path: "/hospital/doctors", icon: Stethoscope },
    { label: "Departments", path: "/hospital/departments", icon: Building2 },
    { label: "Slots", path: "/hospital/slots", icon: Calendar },
    { label: "Services", path: "/hospital/services", icon: FileText },
    { label: "Billing", path: "/hospital/billing", icon: Settings },
    { label: "Wallet", path: "/hospital/wallet", icon: Activity },
    { label: "Payouts", path: "/hospital/payouts", icon: CreditCard },
];

const adminNavSections: SidebarSection[] = [
    {
        header: "Core",
        items: [
            { label: "Overview", path: "/admin/", icon: Activity },
            { label: "Infrastructure", path: "/admin/cities-hospitals", icon: MapPin },
            { label: "Providers", path: "/admin/clinics-doctors", icon: Users },
            { label: "Patients", path: "/admin/patients", icon: UserSquare },
            { label: "Bookings", path: "/admin/bookings", icon: CalendarCheck },
        ]
    },
    {
        header: "Financial",
        items: [
            { label: "Financial Ledger", path: "/admin/revenue", icon: IndianRupee },
            { label: "Messaging Wallet", path: "/admin/wallet", icon: Wallet },
            { label: "Revenue Controls", path: "/admin/commissions", icon: Settings },
            { label: "Settlements", path: "/admin/payouts", icon: CreditCard },
        ]
    },
    {
        header: "Operations",
        items: [
            { label: "Subscription Mgmt", path: "/admin/subscriptions", icon: Layers },
            { label: "Refund Center", path: "/admin/refunds", icon: ShieldAlert },
        ]
    },
    {
        header: "Compliance",
        items: [
            { label: "Medical Audit", path: "/admin/compliance", icon: Stethoscope },
            { label: "Growth Ops", path: "/admin/marketing", icon: Megaphone },
            { label: "Global Logs", path: "/admin/audit-logs", icon: History },
        ]
    },
];

export const adminNavItems: SidebarItem[] = adminNavSections.flatMap(s => s.items);

export default function DashboardSidebar({
    dashboard,
    role,
    onLogout,
    user,
    collapsed: externalCollapsed,
    onToggleCollapse
}: DashboardSidebarProps) {
    const flatItems = dashboard === 'clinic' ? clinicNavItems
        : dashboard === 'doctor' ? doctorNavItems
        : hospitalNavItems;

    const [internalCollapsed, setInternalCollapsed] = useState(false);
    const isCollapsed = externalCollapsed !== undefined ? externalCollapsed : internalCollapsed;
    const toggleCollapse = onToggleCollapse ?? (() => setInternalCollapsed(v => !v));

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
        "group flex items-center transition-all duration-200",
        isCollapsed
            ? "h-11 w-11 mx-auto justify-center rounded-xl"
            : "w-full gap-3 px-3 py-2 rounded-xl",

        isActive
            ? "bg-sky-500 text-white"
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    );

    const renderItem = (item: SidebarItem) => {
        const link = (
            <NavLink
                to={item.path}
                end={item.path === '/admin/' || item.path === '/admin'}
                className={navLinkClass}
            >
                <item.icon
                    className={cn(
                        "w-5 h-5 shrink-0",
                        isCollapsed && "stroke-[2.2]"
                    )}
                />
                <AnimatePresence mode="wait">
                    {!isCollapsed && (
                        <motion.span
                            initial={{ opacity: 0, x: -6 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -6 }}
                            transition={{ duration: 0.12 }}
                            className="whitespace-nowrap"
                        >
                            {item.label}
                        </motion.span>
                    )}
                </AnimatePresence>
            </NavLink>
        );

        if (!isCollapsed) return link;

        return (
            <Tooltip key={item.path} delayDuration={0}>
                <TooltipTrigger asChild>{link}</TooltipTrigger>
                <TooltipContent side="right" className="bg-slate-900 text-white border-none text-xs font-semibold">
                    {item.label}
                </TooltipContent>
            </Tooltip>
        );
    };

    return (
        <TooltipProvider delayDuration={0}>
            <motion.aside
                initial={false}
                animate={{ width: isCollapsed ? 72 : 224 }}
                style={{ minWidth: isCollapsed ? "72px" : "224px" }}
                transition={{ duration: 0.2, ease: "easeInOut" }}
               className="fixed inset-y-0 left-0 z-40 bg-white border-r border-slate-100 hidden md:flex flex-col overflow-visible"
            >
                {/* Brand header with collapse toggle */}
                <div className={cn(
                        "h-16 border-b border-slate-100 shrink-0 flex items-center",
                        isCollapsed
                            ? "justify-center px-0"
                            : "px-3 gap-2"
                    )}>
                    <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-4 h-4 text-white" />
                    </div>
                    <AnimatePresence mode="wait">
                        <motion.div
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -8 }}
                            transition={{ duration: 0.12 }}
                            className={cn(
                                "flex-1 flex flex-col whitespace-nowrap min-w-0 transition-all overflow-hidden",
                                isCollapsed && "hidden"
                            )}
                        >
                            <span className="font-bold text-slate-900 text-sm leading-none">
                                {isCollapsed ? "AO" : "Aasaanop"}
                            </span>

                            {!isCollapsed && (
                                <span className="text-[10px] uppercase tracking-wider text-slate-400 font-medium mt-0.5">
                                    {role.replace('_', ' ')}
                                </span>
                            )}
                        </motion.div>
                    </AnimatePresence>
                    {!isCollapsed && (
                        <button
                            onClick={toggleCollapse}
                        className="shrink-0 w-7 h-7 flex items-center justify-center rounded-md text-slate-400 hover:text-primary hover:bg-primary/5 transition-colors"
                    >
                        {isCollapsed
                            ? <ChevronRight className="w-4 h-4" />
                            : <ChevronLeft className="w-4 h-4" />
                        }
                    </button>
)}
                </div>

                            {isCollapsed && (
                <button
                    onClick={toggleCollapse}
                    className="absolute top-5 right-[-12px] z-50 w-6 h-6 rounded-full bg-white border border-slate-200 shadow flex items-center justify-center text-slate-500 hover:text-primary"
                >
                    <ChevronRight className="w-3 h-3" />
                </button>
            )}

                {/* Nav */}
                    <nav className={cn(
                        "flex-1 overflow-y-auto scrollbar-hide",
                        isCollapsed ? "py-4" : "py-3 px-2"
                    )}>
                    {dashboard === 'admin' ? (
                        adminNavSections.map((section) => (
                            <div key={section.header} className="mb-1">
                                <AnimatePresence>
                                    {!isCollapsed && (
                                        <motion.p
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            transition={{ duration: 0.1 }}
                                            className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400 px-3 pt-3 pb-1 first:pt-1"
                                        >
                                            {section.header}
                                        </motion.p>
                                    )}
                                </AnimatePresence>
                                <div className={cn(
                                    "space-y-1",
                                    isCollapsed && "flex flex-col items-center"
                                )}>
                                    {section.items.map((item) => (
                                        <div
                                        key={item.path}
                                        className={cn(
                                            isCollapsed && "w-full flex justify-center"
                                        )}
                                    >
                                        {renderItem(item)}
                                    </div>
                                    ))}
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className={cn(
                            "space-y-1",
                            isCollapsed && "flex flex-col items-center"
                        )}>
                            {flatItems.map((item) => (
                                <div
                                key={item.path}
                                className={cn(
                                    isCollapsed && "w-full flex justify-center"
                                )}
                            >
                                {renderItem(item)}
                            </div>
                            ))}
                        </div>
                    )}
                </nav>

                {/* Footer */}
                <div className="p-3 border-t border-slate-100 space-y-1">
                    <AnimatePresence>
                        {!isCollapsed && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="flex items-center gap-2.5 px-2 py-1.5"
                            >
                                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                                    {user.name[0]}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-xs font-semibold text-slate-800 truncate">{user.name}</p>
                                    <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <Tooltip delayDuration={0}>
                        <TooltipTrigger asChild>
                            <button
                                onClick={onLogout}
                                className={cn(
                                "flex items-center gap-3 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all text-sm font-medium",
                                isCollapsed
                                    ? "justify-center w-12 h-12 mx-auto"
                                    : "w-full px-3 py-2"
                            )}
                            >
                                <LogOut className="w-4 h-4 shrink-0" />
                                {!isCollapsed && <span>Sign out</span>}
                            </button>
                        </TooltipTrigger>
                        {isCollapsed && (
                            <TooltipContent side="right" className="bg-slate-900 text-white border-none text-xs font-semibold">
                                Sign out
                            </TooltipContent>
                        )}
                    </Tooltip>
                </div>
            </motion.aside>
        </TooltipProvider>
    );
}
