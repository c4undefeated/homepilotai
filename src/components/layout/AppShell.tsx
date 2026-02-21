import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { LogOut, Home, Search, ClipboardList, Truck, LayoutDashboard, FileText, Shield, Heart, Settings } from "lucide-react";
import { ReactNode, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard" },
  { icon: Search, label: "Home Finder", path: "/home-finder" },
  { icon: Heart, label: "Favorites", path: "/favorites" },
  { icon: ClipboardList, label: "Applications", path: "/applications" },
  { icon: Truck, label: "Moving", path: "/moving-planner" },
  { icon: Home, label: "Living", path: "/living-dashboard" },
  { icon: FileText, label: "Leases", path: "/lease-intelligence" },
];

const AppShell = ({ children }: { children: ReactNode }) => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }).then(({ data }) => {
      setIsAdmin(!!data);
    });
  }, [user]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const dynamicItems = [...navItems, { icon: Settings, label: "Settings", path: "/settings" }];
  const allNavItems = isAdmin
    ? [...dynamicItems, { icon: Shield, label: "Admin", path: "/admin" }]
    : dynamicItems;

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
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:block">{user?.email}</span>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              <LogOut size={16} />
            </Button>
          </div>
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
          {allNavItems.slice(0, 5).map(item => (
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
