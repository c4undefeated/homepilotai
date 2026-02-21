import { useUserRole } from "@/hooks/useUserRole";
import AdminLayout from "@/components/layout/AdminLayout";
import { Card } from "@/components/ui/card";
import { Activity } from "lucide-react";
import { Navigate } from "react-router-dom";

const AdminActivity = () => {
  const { isStaff, isAdmin, loading } = useUserRole();

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 rounded-lg bg-gradient-primary animate-pulse" /></div>;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;

  return (
    <AdminLayout title="Activity Logs" subtitle="User activity and event history">
      <Card className="p-12 text-center">
        <Activity size={48} className="text-muted-foreground/30 mx-auto mb-4" />
        <h2 className="font-display font-semibold text-foreground mb-2">Coming Soon</h2>
        <p className="text-muted-foreground text-sm max-w-md mx-auto">
          Activity logs will show user login history, feature usage, and key events once analytics tracking is implemented.
        </p>
      </Card>
    </AdminLayout>
  );
};

export default AdminActivity;
