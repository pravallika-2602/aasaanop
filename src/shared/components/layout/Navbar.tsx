import { useNavigate, Link } from "react-router-dom";
import { Bell, UserCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/shared/components/ui/button";
import CitySelector from "@/shared/components/CitySelector";
import { NavLink } from "@/shared/components/NavLink";

/**
 * Navbar component for AasaanOp
 */
export default function Navbar() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const navLinks = [
    { to: "/doctors", label: "Doctors" },
    { to: "/hospitals", label: "Hospitals" },
    { to: "/scans", label: "Scans" },
    { to: "/labs", label: "Labs" },
  ];

  return (
    <header className="sticky top-0 z-40 bg-card/95 backdrop-blur border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between relative">
        {/* 1. Brand Placement (Left) */}
        <div className="flex items-center shrink-0">
          <Link to="/" className="flex items-center">
            <span className="font-extrabold text-primary text-2xl tracking-tighter">aasaanop</span>
          </Link>
        </div>

        {/* 4. Desktop Navigation (Center) - Only on Desktop */}
        <nav className="hidden lg:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
          {navLinks.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className="text-sm font-semibold text-muted-foreground hover:text-primary transition-colors"
              activeClassName="text-primary font-bold"
            >
              {label}
            </NavLink>
          ))}
        </nav>

        {/* 2 & 3. Location & Auth Actions (Right) */}
        <div className="flex items-center gap-3">
          {/* 3. Location Selector */}
          {/* <CitySelector /> */}

          {/* 2. Authentication-Based Header Behavior */}
          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <button
                className="group relative flex items-center justify-center w-10 h-10 rounded-full bg-secondary/80 hover:bg-secondary transition-all active:scale-95 border border-border/50"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5 text-secondary-foreground" />
                <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-primary rounded-full border-2 border-white shadow-sm" />
              </button>
              
              <Link 
                to="/profile" 
                className="w-10 h-10 rounded-full border-2 border-primary/20 hover:border-primary transition-all p-0.5 overflow-hidden active:scale-95 shadow-sm"
              >
                <div className="w-full h-full rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
                  <UserCircle className="w-6 h-6 text-primary" />
                </div>
              </Link>
            </div>
          ) : (
            <Button
              size="sm"
              className="rounded-full px-6 font-semibold shadow-sm transition-all active:scale-95"
              onClick={() => navigate("/login")}
            >
              Login
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
