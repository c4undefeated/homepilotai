import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { supabase } from "@/integrations/supabase/client";
import { invokeEdgeFunction } from "@/lib/invokeEdgeFunction";
import { Card } from "@/components/ui/card";
import { Users, UserPlus, Activity, Home } from "lucide-react";
import AdminLayout from "@/components/layout/AdminLayout";
import { Navigate } from "react-router-dom";

const AdminOverview = () => {
  const { user } = useAuth();
  const { isStaff, loading: roleLoading } = useUserRole();
  const [stats, setStats] = useState({ total: 0, newThisWeek: 0, activeRecent: 0, savedHomes: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || roleLoading || !isStaff) return;
    const fetchStats = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;
        const data = await invokeEdgeFunction("admin-operations", { action: "list_users" });
        const users = data.users || [];
        const week = new Date();
        week.setDate(week.getDate() - 7);
        const newThisWeek = users.filter((u: any) => new Date(u.created_at) > week).length;
        const activeRecent = users.filter((u: any) => u.last_sign_in_at && new Date(u.last_sign_in_at) > week).length;

        const { count } = await supabase.from("saved_homes").select("*", { count: "exact", head: true });

        setStats({ total: users.length, newThisWeek, activeRecent, savedHomes: count || 0 });
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    };
    fetchStats();
  }, [user, roleLoading, isStaff]);

  if (roleLoading) return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 rounded-lg bg-gradient-primary animate-pulse" /></div>;
  if (!isStaff) return <Navigate to="/dashboard" replace />;

  return (
    <AdminLayout title="Overview" subtitle="Platform metrics at a glance">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-primary/10"><Users size={18} className="text-primary" /></div>
            <p className="text-sm text-muted-foreground">Total Users</p>
          </div>
          <p className="text-3xl font-display font-bold text-foreground">{loading ? "—" : stats.total}</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-accent/10"><UserPlus size={18} className="text-accent" /></div>
            <p className="text-sm text-muted-foreground">New This Week</p>
          </div>
          <p className="text-3xl font-display font-bold text-foreground">{loading ? "—" : stats.newThisWeek}</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-primary/10"><Activity size={18} className="text-primary" /></div>
            <p className="text-sm text-muted-foreground">Active (7 days)</p>
          </div>
          <p className="text-3xl font-display font-bold text-foreground">{loading ? "—" : stats.activeRecent}</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-accent/10"><Home size={18} className="text-accent" /></div>
            <p className="text-sm text-muted-foreground">Total Saved Homes</p>
          </div>
          <p className="text-3xl font-display font-bold text-foreground">{loading ? "—" : stats.savedHomes}</p>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminOverview;
