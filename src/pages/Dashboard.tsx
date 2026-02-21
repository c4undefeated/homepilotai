import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Home, ClipboardList, Truck, LayoutDashboard, Bell, Search, FileText } from "lucide-react";
import AppShell from "@/components/layout/AppShell";

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const quickActions = [
    { icon: Search, label: "Find Homes", description: "AI-powered home search", color: "bg-primary/10 text-primary", path: "/home-finder" },
    { icon: ClipboardList, label: "Applications", description: "Track your applications", color: "bg-accent/10 text-accent", path: "/applications" },
    { icon: Truck, label: "Moving Planner", description: "Plan your move", color: "bg-primary/10 text-primary", path: "/moving-planner" },
    { icon: LayoutDashboard, label: "Bills & Rent", description: "Manage expenses", color: "bg-accent/10 text-accent", path: "/living-dashboard" },
    { icon: FileText, label: "Lease Alerts", description: "Renewal reminders", color: "bg-primary/10 text-primary", path: "/lease-intelligence" },
  ];

  return (
    <AppShell>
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
            onClick={() => navigate(action.path)}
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
          Start by searching for homes using our AI-powered finder, or set up your rent and bill tracking.
        </p>
      </div>
    </AppShell>
  );
};

export default Dashboard;
