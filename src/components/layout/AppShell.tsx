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
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/dashboard")}>
            <div className="w-7 h-7 rounded-lg bg-gradient-primary flex items-center justify-center">
              <span className="text-primary-foreground font-display font-bold text-xs">LH</span>
            </div>
            <span className="font-display font-bold text-foreground hidden sm:block">LivifyHome</span>
          </div>
          <ProfileDropdown />
        </div>
      </header>

      <div className="flex">
        <aside className="hidden md:flex flex-col w-56 border-r border-border min-h-[calc(100vh-3.5rem)] p-3 gap-1">
          {allNavItems.map(item => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                location.pathname === item.path
                  ? "bg-primary/10 text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              <item.icon size={18} />
              {item.label}
            </button>
          ))}
        </aside>

        <main className="flex-1 container py-6 max-w-4xl">
          {children}
        </main>
      </div>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-background/90 backdrop-blur-lg border-t border-border z-40">
        <div className="flex justify-around py-2">
          {mobileNav.map(item => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 text-xs ${
                location.pathname === item.path ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <item.icon size={20} />
              {item.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
};

export default AppShell;
