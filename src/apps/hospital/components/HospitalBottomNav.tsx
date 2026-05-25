import { useLocation, useNavigate } from "react-router-dom";
import { 
    Activity, 
    Stethoscope, 
    FileText, 
    Wallet, 
    MoreHorizontal,
    Building2,
    Calendar,
    Settings,
    CreditCard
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
    { label: "Overview", path: "/hospital/dashboard", icon: Activity },
    { label: "Doctors", path: "/hospital/doctors", icon: Stethoscope },
    { label: "Services", path: "/hospital/services", icon: FileText },
    { label: "Wallet", path: "/hospital/wallet", icon: Wallet },
];

const secondaryNavItems = [
    { label: "Departments", path: "/hospital/departments", icon: Building2 },
    { label: "Slots", path: "/hospital/slots", icon: Calendar },
    { label: "Billing", path: "/hospital/billing", icon: Settings },
    { label: "Payouts", path: "/hospital/payouts", icon: CreditCard },
];

export default function HospitalBottomNav() {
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
                    <SheetContent side="bottom" className="rounded-t-[2rem] p-6 bg-white border-none">
                        <SheetHeader className="mb-6">
                            <SheetTitle className="text-left text-slate-400 uppercase text-[10px] font-black tracking-[0.2em]">Partner Command</SheetTitle>
                        </SheetHeader>
                        <div className="grid grid-cols-1 gap-2">
                            {secondaryNavItems.map((item) => (
                                <button
                                    key={item.path}
                                    onClick={() => handleNav(item.path)}
                                    className="flex items-center gap-4 w-full p-4 rounded-2xl hover:bg-slate-50 transition-all group active:scale-[0.98]"
                                >
                                    <div className="p-2.5 rounded-xl bg-slate-50 group-hover:bg-primary/10 transition-colors">
                                        <item.icon className="w-5 h-5 text-slate-600 group-hover:text-primary transition-colors" />
                                    </div>
                                    <span className="font-bold text-slate-700 group-hover:text-primary transition-colors">{item.label}</span>
                                </button>
                            ))}
                        </div>
                    </SheetContent>
                </Sheet>
            </div>
        </nav>
    );
}
