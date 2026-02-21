import { useUserRole } from "@/hooks/useUserRole";
import AdminLayout from "@/components/layout/AdminLayout";
import { Card } from "@/components/ui/card";
import { Crown } from "lucide-react";
import { Navigate } from "react-router-dom";

const AdminSubscriptions = () => {
  const { isStaff, isAdmin, loading } = useUserRole();

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 rounded-lg bg-gradient-primary animate-pulse" /></div>;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;

  return (
    <AdminLayout title="Subscriptions" subtitle="Manage billing and subscriptions">
      <Card className="p-12 text-center">
        <Crown size={48} className="text-muted-foreground/30 mx-auto mb-4" />
        <h2 className="font-display font-semibold text-foreground mb-2">Coming Soon</h2>
        <p className="text-muted-foreground text-sm max-w-md mx-auto">
          Subscription management will be available once Paddle billing is connected. You'll be able to view and manage all subscriber details here.
        </p>
      </Card>
    </AdminLayout>
  );
};

export default AdminSubscriptions;
