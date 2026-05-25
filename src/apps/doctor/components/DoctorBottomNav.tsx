import { useLocation, useNavigate } from "react-router-dom";
import { 
    LayoutDashboard, 
    Users, 
    FileText, 
    Clock, 
    CalendarCheck, 
    IndianRupee, 
    BarChart2, 
    User,
    MoreHorizontal 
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
    { label: "Today", path: "/doctor/dashboard", icon: LayoutDashboard },
    { label: "Patients", path: "/doctor/history", icon: Users },
    { label: "Rx", path: "/doctor/prescriptions", icon: FileText },
    { label: "Slots", path: "/doctor/slots", icon: Clock },
];

const secondaryNavItems = [
    { label: "Follow-ups", path: "/doctor/followups", icon: CalendarCheck },
    { label: "Earnings", path: "/doctor/earnings", icon: IndianRupee },
    { label: "Analytics", path: "/doctor/analytics", icon: BarChart2 },
    { label: "Profile", path: "/doctor/profile", icon: User },
];

export default function DoctorBottomNav() {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);

    const handleNav = (path: string) => {
        navigate(path);
        setOpen(false);
    };

    return (
        <nav className="fixed bottom-0 inset-x-0 z-50 bg-[#0B1527] border-t border-slate-800 md:hidden pb-safe">
            <div className="flex items-center justify-around h-16 px-2">
                {mainNavItems.map((item) => {
                    const active = pathname === item.path || (item.path === "/doctor/dashboard" && pathname === "/doctor");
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
                            <SheetTitle className="text-left text-slate-400 uppercase text-[10px] font-black tracking-[0.2em]">Clinical Workspace</SheetTitle>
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
