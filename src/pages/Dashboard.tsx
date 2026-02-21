import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { LogOut, Home, ClipboardList, Truck, LayoutDashboard, Bell } from "lucide-react";

const Dashboard = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const quickActions = [
    { icon: Home, label: "Find Homes", description: "AI-powered home search", color: "bg-primary/10 text-primary" },
    { icon: ClipboardList, label: "Applications", description: "Track your applications", color: "bg-accent/10 text-accent" },
    { icon: Truck, label: "Moving Planner", description: "Plan your move", color: "bg-primary/10 text-primary" },
    { icon: LayoutDashboard, label: "Bills & Rent", description: "Manage expenses", color: "bg-accent/10 text-accent" },
    { icon: Bell, label: "Lease Alerts", description: "Renewal reminders", color: "bg-primary/10 text-primary" },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-primary flex items-center justify-center">
              <span className="text-primary-foreground font-display font-bold text-xs">HP</span>
            </div>
            <span className="font-display font-bold text-foreground">HomePilot</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:block">{user?.email}</span>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              <LogOut size={16} />
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-display font-bold text-foreground">
            Welcome back{user?.user_metadata?.display_name ? `, ${user.user_metadata.display_name}` : ""} 👋
          </h1>
          <p className="text-muted-foreground mt-1">Here's your renting overview</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickActions.map((action) => (
            <button
              key={action.label}
              className="p-5 rounded-2xl bg-card border border-border shadow-card hover:shadow-card-hover transition-all duration-300 text-left group"
            >
              <div className={`w-10 h-10 rounded-xl ${action.color} flex items-center justify-center mb-3`}>
                <action.icon size={20} />
              </div>
              <h3 className="font-display font-semibold text-foreground">{action.label}</h3>
              <p className="text-sm text-muted-foreground mt-0.5">{action.description}</p>
            </button>
          ))}
        </div>

        <div className="mt-8 p-6 rounded-2xl bg-card border border-border shadow-card">
          <h2 className="font-display font-semibold text-foreground mb-2">Getting Started</h2>
          <p className="text-sm text-muted-foreground">
            Start by searching for homes using our AI-powered finder, or set up your rent and bill tracking. Full features are coming soon!
          </p>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
