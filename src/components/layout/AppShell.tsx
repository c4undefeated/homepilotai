import { useNavigate, useLocation } from "react-router-dom";
import { Home, Search, ClipboardList, Truck, LayoutDashboard, FileText, Heart, Settings, DollarSign, Users, Calculator, UserCheck, Bell } from "lucide-react";
import { ReactNode } from "react";
import ProfileDropdown from "@/components/ProfileDropdown";
import { useJourneyStage } from "@/hooks/useJourneyStage";

const AppShell = ({ children }: { children: ReactNode }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { stage } = useJourneyStage();

  // Base nav always visible
  const baseNav = [
    { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard" },
    { icon: Search, label: "Home Finder", path: "/home-finder" },
    { icon: Heart, label: "Favorites", path: "/favorites" },
    { icon: ClipboardList, label: "Applications", path: "/applications" },
    { icon: Bell, label: "Saved Alerts", path: "/saved-searches" },
  ];

  // Progressive nav items
  const progressiveNav: { icon: typeof Home; label: string; path: string; minStage: string }[] = [
    { icon: Truck, label: "Moving", path: "/moving-planner", minStage: "applying" },
    { icon: DollarSign, label: "Finances", path: "/living-dashboard", minStage: "approved" },
    { icon: FileText, label: "Leases", path: "/lease-intelligence", minStage: "approved" },
  ];

  const stageOrder = ["browsing", "contacting", "applying", "approved"];
  const currentIdx = stageOrder.indexOf(stage);

  const visibleProgressiveNav = progressiveNav.filter(item => {
    const requiredIdx = stageOrder.indexOf(item.minStage);
    return currentIdx >= requiredIdx;
  });

  const allNavItems = [
    ...baseNav,
    ...visibleProgressiveNav,
    { icon: Calculator, label: "Budget", path: "/affordability" },
    { icon: UserCheck, label: "My Profile", path: "/rental-profile" },
    { icon: Settings, label: "Settings", path: "/settings" },
  ];

  // For mobile bottom nav, show first 4 base + any unlocked progressive (up to 5 total)
  const mobileNav = [...baseNav, ...visibleProgressiveNav].slice(0, 5);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 glass-nav border-b border-border/50">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => navigate("/dashboard")}>
            <div className="w-7 h-7 rounded-lg bg-gradient-primary flex items-center justify-center shadow-glow-sm">
              <span className="text-white font-display font-bold text-xs">LH</span>
            </div>
            <span className="font-display font-bold text-foreground tracking-tight hidden sm:block">LivifyHome</span>
          </div>
          <ProfileDropdown />
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className="hidden md:flex flex-col w-56 min-h-[calc(100vh-3.5rem)] border-r border-sidebar-border p-3 gap-0.5"
          style={{ background: "hsl(var(--sidebar-background))" }}
        >
          {allNavItems.map(item => {
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 ${
                  isActive
                    ? "bg-primary/15 text-primary font-semibold ring-1 ring-primary/20"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                }`}
              >
                <item.icon size={17} className={isActive ? "text-primary" : ""} />
                {item.label}
              </button>
            );
          })}
        </aside>

        <main className="flex-1 container py-8 max-w-4xl">
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 glass-nav border-t border-border/50 z-40">
        <div className="flex justify-around py-2">
          {mobileNav.map(item => {
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`flex flex-col items-center gap-0.5 px-2 py-1 text-xs transition-colors ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <item.icon size={20} />
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default AppShell;
