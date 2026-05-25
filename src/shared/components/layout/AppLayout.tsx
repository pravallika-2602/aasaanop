import { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import BottomNav from "./BottomNav";
import Footer from "./Footer";

const MAIN_TABS = ["/", "/doctors", "/bookings", "/profile"];

interface AppLayoutProps {
  children: ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const { pathname } = useLocation();
  const showBottomNav = MAIN_TABS.includes(pathname);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className={`flex-1 ${showBottomNav ? "pb-20 md:pb-0" : ""}`}>
        {children}
      </main>
      <div className="hidden md:block"><Footer /></div>
      <BottomNav />
    </div>
  );
}
