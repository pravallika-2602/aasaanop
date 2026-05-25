import { useLocation, useNavigate } from "react-router-dom";
import { 
    Activity, 
    MapPin, 
    Users, 
    UserSquare, 
    MoreHorizontal,
    CalendarCheck,
    IndianRupee,
    Wallet,
    Settings,
    CreditCard,
    Layers,
    ShieldAlert,
    Stethoscope,
    Megaphone,
    History
} from "lucide-react";
import { cn } from "@/lib/utils";
import { 
    Sheet, 
    SheetContent, 
    SheetHeader, 
    SheetTitle, 
    SheetTrigger 
} from "@/shared/components/ui/sheet";
import { useState } from "react";

const mainNavItems = [
    { label: "Overview", path: "/admin/", icon: Activity },
    { label: "Cities", path: "/admin/cities-hospitals", icon: MapPin },
    { label: "Clinics", path: "/admin/clinics-doctors", icon: Users },
    { label: "Patients", path: "/admin/patients", icon: UserSquare },
];

const secondaryNavItems = [
    { label: "Bookings", path: "/admin/bookings", icon: CalendarCheck },
    { label: "Revenue", path: "/admin/revenue", icon: IndianRupee },
    { label: "Wallet", path: "/admin/wallet", icon: Wallet },
    { label: "Commissions", path: "/admin/commissions", icon: Settings },
    { label: "Settlements", path: "/admin/payouts", icon: CreditCard },
    { label: "Subscriptions", path: "/admin/subscriptions", icon: Layers },
    { label: "Refunds", path: "/admin/refunds", icon: ShieldAlert },
    { label: "Compliance", path: "/admin/compliance", icon: Stethoscope },
    { label: "Marketing", path: "/admin/marketing", icon: Megaphone },
    { label: "Audit", path: "/admin/audit-logs", icon: History },
];

export default function AdminBottomNav() {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);

    const handleNav = (path: string) => {
        navigate(path);
        setOpen(false);
    };

    return (
        <nav className="fixed bottom-0 inset-x-0 z-50 bg-[#0B1527] border-t border-slate-800 lg:hidden pb-safe">
            <div className="flex items-center justify-around h-16 px-2">
                {mainNavItems.map((item) => {
                    const active = pathname === item.path;
                    return (
                        <button
                            key={item.path}
                            onClick={() => handleNav(item.path)}
                            className={cn(
                                "flex flex-col items-center justify-center gap-1 flex-1 h-full transition-all relative",
                                active ? "text-primary" : "text-slate-400"
                            )}
                        >
                            {active && (
                                <div className="absolute top-0 w-1 h-1 rounded-full bg-primary" />
                            )}
                            <item.icon className={cn("w-5 h-5", active && "scale-110")} />
                            <span className="text-[10px] font-medium">{item.label}</span>
                        </button>
                    );
                })}

                <Sheet open={open} onOpenChange={setOpen}>
                    <SheetTrigger asChild>
                        <button className="flex flex-col items-center justify-center gap-1 flex-1 h-full text-slate-400">
                            <MoreHorizontal className="w-5 h-5" />
                            <span className="text-[10px] font-medium">More</span>
                        </button>
                    </SheetTrigger>
                    <SheetContent side="bottom" className="rounded-t-[2rem] p-6 bg-white border-none max-h-[80vh] overflow-y-auto">
                        <SheetHeader className="mb-6">
                            <SheetTitle className="text-left text-slate-400 uppercase text-[10px] font-black tracking-[0.2em]">Platform Admin</SheetTitle>
                        </SheetHeader>
                        <div className="grid grid-cols-2 gap-2">
                            {secondaryNavItems.map((item) => (
                                <button
                                    key={item.path}
                                    onClick={() => handleNav(item.path)}
                                    className="flex items-center gap-3 w-full p-3 rounded-2xl hover:bg-slate-50 transition-all group active:scale-[0.98]"
                                >
                                    <div className="p-2 rounded-xl bg-slate-50 group-hover:bg-primary/10 transition-colors">
                                        <item.icon className="w-4 h-4 text-slate-600 group-hover:text-primary transition-colors" />
                                    </div>
                                    <span className="font-bold text-[11px] text-slate-700 group-hover:text-primary transition-colors truncate">{item.label}</span>
                                </button>
                            ))}
                        </div>
                    </SheetContent>
                </Sheet>
            </div>
        </nav>
    );
}
