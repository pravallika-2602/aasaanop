import { useLocation, useNavigate } from "react-router-dom";
import { Home, Search, CalendarDays, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

const navItems = [
  { to: "/", icon: Home, label: "Home", protected: false },
  { to: "/doctors", icon: Search, label: "Explore", protected: false },
  { to: "/bookings", icon: CalendarDays, label: "Bookings", protected: true },
  { to: "/profile", icon: User, label: "Profile", protected: true },
];

const MAIN_TABS = ["/", "/doctors", "/bookings", "/profile"];

export default function BottomNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  if (!MAIN_TABS.includes(pathname)) return null;

  const handleNav = (to: string, isProtected: boolean) => {
    if (isProtected && !isAuthenticated) {
      navigate("/login");
    } else {
      navigate(to);
    }
  };

  return (
    <nav className="fixed bottom-0 inset-x-0 z-50 bg-card border-t border-border md:hidden safe-area-pb">
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map(({ to, icon: Icon, label, protected: isProtected }) => {
          const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
          return (
            <button
              key={to}
              onClick={() => handleNav(to, isProtected)}
              className={cn(
                "flex flex-col items-center gap-0.5 flex-1 py-2 rounded-xl transition-all duration-200",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className={cn("w-5 h-5 transition-all", active && "scale-110")} />
              <span className={cn("text-[10px] font-medium", active && "font-semibold")}>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
