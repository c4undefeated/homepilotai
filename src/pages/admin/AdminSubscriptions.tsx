import { useState, useEffect } from "react";
import { useUserRole } from "@/hooks/useUserRole";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/layout/AdminLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Crown, Loader2 } from "lucide-react";
import { Navigate } from "react-router-dom";
import { toast } from "sonner";

interface SubProfile {
  user_id: string;
  display_name: string | null;
  subscription_plan: string;
  subscription_status: string;
  subscription_renewal_date: string | null;
  lemonsqueezy_customer_id: string | null;
  lemonsqueezy_subscription_id: string | null;
  current_period_end: string | null;
  pro_since: string | null;
}

const AdminSubscriptions = () => {
  const { isAdmin, loading: roleLoading } = useUserRole();
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<SubProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin || roleLoading) return;
    const fetch = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("user_id, display_name, subscription_plan, subscription_status, subscription_renewal_date, lemonsqueezy_customer_id, lemonsqueezy_subscription_id, current_period_end, pro_since")
        .order("created_at", { ascending: false });
      if (data) setProfiles(data as SubProfile[]);
      setLoading(false);
    };
    fetch();
  }, [isAdmin, roleLoading]);

  const togglePlan = async (userId: string, currentPlan: string) => {
    const newPlan = currentPlan === "pro" ? "free" : "pro";
    const newStatus = newPlan === "pro" ? "active" : "inactive";
    const { error } = await supabase
      .from("profiles")
      .update({
        subscription_plan: newPlan,
        subscription_status: newStatus,
        pro_since: newPlan === "pro" ? new Date().toISOString() : null,
      })
      .eq("user_id", userId);
    if (error) {
      toast.error("Failed to update plan");
    } else {
      toast.success(`Plan set to ${newPlan}`);
      setProfiles(prev => prev.map(p => p.user_id === userId ? { ...p, subscription_plan: newPlan, subscription_status: newStatus } : p));
    }
  };

  if (roleLoading) return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 rounded-lg bg-gradient-primary animate-pulse" /></div>;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;

  return (
    <AdminLayout title="Subscriptions" subtitle="View and manage user subscriptions">
      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="animate-spin text-primary" size={32} /></div>
      ) : (
        <div className="space-y-3">
          {profiles.map(p => (
            <Card key={p.user_id} className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <p className="font-semibold text-foreground">{p.display_name || "No name"}</p>
                  <p className="text-xs text-muted-foreground font-mono">{p.user_id.slice(0, 8)}…</p>
                </div>
                <Badge variant={p.subscription_plan === "pro" ? "default" : "secondary"}>
                  {p.subscription_plan === "pro" ? "Pro" : "Free"}
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground mb-3">
                <p>Status: <span className="text-foreground">{p.subscription_status}</span></p>
                <p>Renewal: <span className="text-foreground">{p.subscription_renewal_date || "—"}</span></p>
                <p>LS Customer: <span className="text-foreground font-mono">{p.lemonsqueezy_customer_id || "—"}</span></p>
                <p>LS Sub: <span className="text-foreground font-mono">{p.lemonsqueezy_subscription_id || "—"}</span></p>
                <p>Pro Since: <span className="text-foreground">{p.pro_since ? new Date(p.pro_since).toLocaleDateString() : "—"}</span></p>
                <p>Period End: <span className="text-foreground">{p.current_period_end ? new Date(p.current_period_end).toLocaleDateString() : "—"}</span></p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl text-xs"
                onClick={() => togglePlan(p.user_id, p.subscription_plan)}
              >
                {p.subscription_plan === "pro" ? "Downgrade to Free" : "Upgrade to Pro"}
              </Button>
            </Card>
          ))}
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminSubscriptions;
