import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, Users, BarChart3, Crown, DollarSign } from "lucide-react";
import AppShell from "@/components/layout/AppShell";

interface UserProfile {
  user_id: string;
  display_name: string | null;
  created_at: string;
  subscription_plan: string;
  subscription_status: string;
  subscription_renewal_date: string | null;
  lemonsqueezy_customer_id: string | null;
  lemonsqueezy_subscription_id: string | null;
}

const Admin = () => {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [stats, setStats] = useState({ total: 0, recent: 0, free: 0, pro: 0 });

  useEffect(() => {
    if (!user) return;
    supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }).then(({ data }) => {
      if (data) {
        setIsAdmin(true);
        fetchData();
      }
      setLoading(false);
    });
  }, [user]);

  const fetchData = async () => {
    const { data: profs } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
    if (profs) {
      setProfiles(profs as UserProfile[]);
      const week = new Date();
      week.setDate(week.getDate() - 7);
      const proUsers = profs.filter(p => (p as any).subscription_plan === "pro" && (p as any).subscription_status === "active");
      setStats({
        total: profs.length,
        recent: profs.filter(p => new Date(p.created_at) > week).length,
        free: profs.length - proUsers.length,
        pro: proUsers.length,
      });
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 rounded-lg bg-gradient-primary animate-pulse" /></div>;
  if (!isAdmin) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Access denied</div>;

  const conversionRate = stats.total > 0 ? ((stats.pro / stats.total) * 100).toFixed(1) : "0";
  const projectedRevenue = stats.pro * 6;

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
          <Shield className="text-primary" size={24} /> Admin Panel
        </h1>
        <p className="text-muted-foreground mt-1">Manage users and view analytics</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="p-5">
          <p className="text-sm text-muted-foreground">Total Users</p>
          <p className="text-3xl font-display font-bold text-foreground">{stats.total}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-muted-foreground">Free Users</p>
          <p className="text-3xl font-display font-bold text-muted-foreground">{stats.free}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-muted-foreground">Pro Users</p>
          <p className="text-3xl font-display font-bold text-primary">{stats.pro}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-muted-foreground">New This Week</p>
          <p className="text-3xl font-display font-bold text-accent">{stats.recent}</p>
        </Card>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mb-6">
        <Card className="p-5">
          <p className="text-sm text-muted-foreground">Conversion Rate</p>
          <p className="text-2xl font-display font-bold text-foreground">{conversionRate}%</p>
          <p className="text-xs text-muted-foreground mt-1">Pro / Total Users</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-muted-foreground flex items-center gap-1"><DollarSign size={14} /> Projected Revenue</p>
          <p className="text-2xl font-display font-bold text-accent">${projectedRevenue}/mo</p>
          <p className="text-xs text-muted-foreground mt-1">{stats.pro} × $6/mo</p>
        </Card>
      </div>

      <Tabs defaultValue="users">
        <TabsList className="mb-4">
          <TabsTrigger value="users"><Users size={14} className="mr-1" /> Users</TabsTrigger>
          <TabsTrigger value="subscriptions"><Crown size={14} className="mr-1" /> Subscriptions</TabsTrigger>
          <TabsTrigger value="analytics"><BarChart3 size={14} className="mr-1" /> Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <div className="space-y-2">
            {profiles.map(p => (
              <Card key={p.user_id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-foreground">{p.display_name || "No name"}</p>
                  <p className="text-xs text-muted-foreground">ID: {p.user_id.slice(0, 8)}...</p>
                  <p className="text-xs text-muted-foreground">Joined: {new Date(p.created_at).toLocaleDateString()}</p>
                </div>
                <Badge variant={p.subscription_plan === "pro" ? "default" : "secondary"}>
                  {p.subscription_plan === "pro" ? "Pro" : "Free"}
                </Badge>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="subscriptions">
          <div className="space-y-2">
            {profiles.map(p => (
              <Card key={p.user_id} className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-semibold text-foreground">{p.display_name || "No name"}</p>
                  <Badge variant={p.subscription_plan === "pro" ? "default" : "secondary"}>
                    {p.subscription_plan === "pro" ? "Pro" : "Free"}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <p>Status: <span className="text-foreground">{p.subscription_status}</span></p>
                  <p>Renewal: <span className="text-foreground">{p.subscription_renewal_date || "—"}</span></p>
                  <p>LS Customer: <span className="text-foreground font-mono">{p.lemonsqueezy_customer_id || "—"}</span></p>
                  <p>LS Sub: <span className="text-foreground font-mono">{p.lemonsqueezy_subscription_id || "—"}</span></p>
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="analytics">
          <Card className="p-6">
            <h2 className="font-display font-semibold text-foreground mb-4">User Growth</h2>
            <div className="space-y-3">
              {profiles.slice(0, 10).map(p => (
                <div key={p.user_id} className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-primary" />
                  <span className="text-sm text-foreground flex-1">{p.display_name || "User"}</span>
                  <Badge variant="outline" className="text-xs">{p.subscription_plan}</Badge>
                  <span className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
};

export default Admin;
