import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Home, ClipboardList, Truck, LayoutDashboard, Search, FileText, Heart, CheckCircle2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import AppShell from "@/components/layout/AppShell";
import { useJourneyStage } from "@/hooks/useJourneyStage";
import { toast } from "sonner";

const journeySteps = [
  { key: "search", label: "Search", icon: Search },
  { key: "tour", label: "Tour", icon: Home },
  { key: "apply", label: "Apply", icon: ClipboardList },
  { key: "approved", label: "Approved", icon: CheckCircle2 },
  { key: "move", label: "Move", icon: Truck },
  { key: "living", label: "Living", icon: LayoutDashboard },
];

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { stage } = useJourneyStage();
  const [stats, setStats] = useState({ savedHomes: 0, applications: 0, tours: 0, approved: 0, movingTasks: 0, movingDone: 0 });
  const [journeyStage, setJourneyStage] = useState(0);

  // Handle Stripe payment=success redirect
  useEffect(() => {
    if (!user) return;
    if (searchParams.get("payment") !== "success") return;

    // Remove the query param
    setSearchParams({}, { replace: true });

    // Call verify-payment to confirm upgrade
    const verify = async () => {
      try {
        const { data, error } = await supabase.functions.invoke("verify-payment");
        if (data?.is_pro) {
          toast.success("Welcome to LivifyHome Pro! 🎉");
        } else {
          toast.info("Payment received — your Pro access will activate shortly.");
        }
      } catch {
        toast.info("Payment received — your Pro access will activate shortly.");
      }
    };
    verify();
  }, [user, searchParams, setSearchParams]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [homes, apps, tasks] = await Promise.all([
        supabase.from("saved_homes").select("id", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("applications").select("*").eq("user_id", user.id),
        supabase.from("moving_tasks").select("id, is_completed", { count: "exact" }).eq("user_id", user.id),
      ]);

      const appData = apps.data || [];
      const hasTour = appData.some(a => a.status === "tour_scheduled");
      const hasApplied = appData.some(a => a.status === "applied");
      const hasApproved = appData.some(a => a.status === "approved" || a.status === "signed_lease");
      const taskData = tasks.data || [];
      const hasTasks = taskData.length > 0;
      const allDone = hasTasks && taskData.every(t => t.is_completed);

      let s = 0;
      if ((homes.count || 0) > 0 || appData.length > 0) s = 1;
      if (hasTour) s = 2;
      if (hasApplied) s = 3;
      if (hasApproved) s = 4;
      if (hasTasks) s = 5;
      if (allDone) s = 6;

      setJourneyStage(s);
      setStats({
        savedHomes: homes.count || 0,
        applications: appData.length,
        tours: appData.filter(a => a.status === "tour_scheduled").length,
        approved: appData.filter(a => a.status === "approved" || a.status === "signed_lease").length,
        movingTasks: taskData.length,
        movingDone: taskData.filter(t => t.is_completed).length,
      });
    };
    load();
  }, [user]);

  const progressPct = Math.round((journeyStage / journeySteps.length) * 100);

  const quickActions = [
    { icon: Search, label: "Find Homes", description: "AI-powered home search", color: "bg-primary/10 text-primary", path: "/home-finder" },
    { icon: Heart, label: "Favorites", description: `${stats.savedHomes} saved homes`, color: "bg-destructive/10 text-destructive", path: "/favorites" },
    { icon: ClipboardList, label: "Applications", description: `${stats.applications} in pipeline`, color: "bg-accent/10 text-accent", path: "/applications" },
  ];

  if (stage === "applying" || stage === "approved") {
    quickActions.push({ icon: Truck, label: "Moving Planner", description: "Plan your move", color: "bg-primary/10 text-primary", path: "/moving-planner" });
  }
  if (stage === "approved") {
    quickActions.push({ icon: LayoutDashboard, label: "Bills & Rent", description: "Manage expenses", color: "bg-accent/10 text-accent", path: "/living-dashboard" });
    quickActions.push({ icon: FileText, label: "Lease Alerts", description: "Renewal reminders", color: "bg-primary/10 text-primary", path: "/lease-intelligence" });
  }

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-display font-bold text-foreground">
          Welcome back{user?.user_metadata?.display_name ? `, ${user.user_metadata.display_name}` : ""} 👋
        </h1>
        <p className="text-muted-foreground mt-1">Here's your renting overview</p>
      </div>

      {stage === "approved" && (
        <Card className="p-4 mb-6 bg-accent/10 border-accent/20">
          <p className="text-sm font-semibold text-accent text-center">
            🎉 Congrats on your new home! Unlock Moving Planner, Finances & more below.
          </p>
        </Card>
      )}

      <Card className="p-5 mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-semibold text-foreground text-sm">Home Journey Progress</h2>
          <span className="text-xs font-semibold text-primary">{progressPct}%</span>
        </div>
        <div className="h-2 bg-muted rounded-full mb-4 overflow-hidden">
          <div className="h-full bg-gradient-primary rounded-full transition-all duration-500" style={{ width: `${progressPct}%` }} />
        </div>
        <div className="flex justify-between">
          {journeySteps.map((step, i) => {
            const active = i < journeyStage;
            const current = i === journeyStage;
            return (
              <div key={step.key} className="flex flex-col items-center gap-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs transition-all ${
                  active ? "bg-gradient-primary text-primary-foreground" :
                  current ? "bg-primary/20 text-primary ring-2 ring-primary/30" :
                  "bg-muted text-muted-foreground"
                }`}>
                  <step.icon size={14} />
                </div>
                <span className={`text-[10px] ${active || current ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid grid-cols-3 gap-3 mb-6">
        <Card className="p-3 text-center">
          <p className="text-2xl font-display font-bold text-primary">{stats.savedHomes}</p>
          <p className="text-xs text-muted-foreground">Saved</p>
        </Card>
        <Card className="p-3 text-center">
          <p className="text-2xl font-display font-bold text-accent">{stats.applications}</p>
          <p className="text-xs text-muted-foreground">Applied</p>
        </Card>
        <Card className="p-3 text-center">
          <p className="text-2xl font-display font-bold text-foreground">{stats.tours}</p>
          <p className="text-xs text-muted-foreground">Tours</p>
        </Card>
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
    </AppShell>
  );
};

export default Dashboard;
