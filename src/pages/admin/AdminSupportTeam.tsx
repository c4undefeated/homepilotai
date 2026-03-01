import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { supabase } from "@/integrations/supabase/client";
import { invokeEdgeFunction } from "@/lib/invokeEdgeFunction";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Search, ShieldPlus, ShieldMinus, Loader2, HeadsetIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import AdminLayout from "@/components/layout/AdminLayout";
import { Navigate } from "react-router-dom";

interface AdminUser {
  id: string;
  email: string;
  display_name: string | null;
  role: string;
  created_at: string;
}

const AdminSupportTeam = () => {
  const { user } = useAuth();
  const { isAdmin, loading: roleLoading } = useUserRole();
  const { toast } = useToast();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [promotingUser, setPromotingUser] = useState<AdminUser | null>(null);
  const [demotingUser, setDemotingUser] = useState<AdminUser | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const data = await invokeEdgeFunction("admin-operations", { action: "list_users" });
      setUsers(data.users || []);
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!user || roleLoading || !isAdmin) return;
    fetchUsers();
  }, [user, roleLoading, isAdmin]);

  const handleSetRole = async (userId: string, role: string) => {
    setActionLoading(true);
    try {
      await invokeEdgeFunction("admin-operations", { action: "set_role", user_id: userId, role });
      toast({ title: role === "support" ? "User promoted to Support" : "Support role removed" });
      setPromotingUser(null);
      setDemotingUser(null);
      fetchUsers();
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
    setActionLoading(false);
  };

  if (roleLoading) return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 rounded-lg bg-gradient-primary animate-pulse" /></div>;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;

  const supportUsers = users.filter(u => u.role === "support");
  const regularUsers = users.filter(u => u.role === "user" && u.email?.toLowerCase().includes(search.toLowerCase()));

  return (
    <AdminLayout title="Support Team" subtitle="Manage support employees">
      {/* Current Support Team */}
      <h2 className="font-display font-semibold text-foreground mb-3 flex items-center gap-2">
        <HeadsetIcon size={18} className="text-primary" /> Current Support Team
      </h2>
      {supportUsers.length === 0 ? (
        <Card className="p-6 text-center text-muted-foreground mb-8">No support team members yet.</Card>
      ) : (
        <Card className="overflow-hidden mb-8">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {supportUsers.map(u => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.display_name || "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" className="text-destructive" onClick={() => setDemotingUser(u)}>
                      <ShieldMinus size={14} className="mr-1" /> Remove
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Promote Users */}
      <h2 className="font-display font-semibold text-foreground mb-3">Promote User to Support</h2>
      <div className="mb-4 relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search users by email..." className="pl-9 rounded-xl" />
      </div>
      {search.length > 1 && (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {regularUsers.slice(0, 10).map(u => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.display_name || "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" className="bg-gradient-primary text-primary-foreground" onClick={() => setPromotingUser(u)}>
                      <ShieldPlus size={14} className="mr-1" /> Promote
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Promote Dialog */}
      <AlertDialog open={!!promotingUser} onOpenChange={() => setPromotingUser(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Promote to Support?</AlertDialogTitle>
            <AlertDialogDescription>
              {promotingUser?.email} will gain support-level access to the admin panel.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => promotingUser && handleSetRole(promotingUser.id, "support")} disabled={actionLoading} className="bg-gradient-primary text-primary-foreground">
              {actionLoading ? <Loader2 className="animate-spin" size={16} /> : "Promote"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Demote Dialog */}
      <AlertDialog open={!!demotingUser} onOpenChange={() => setDemotingUser(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Support Role?</AlertDialogTitle>
            <AlertDialogDescription>
              {demotingUser?.email} will lose support access.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => demotingUser && handleSetRole(demotingUser.id, "user")} disabled={actionLoading} className="bg-destructive text-destructive-foreground">
              {actionLoading ? <Loader2 className="animate-spin" size={16} /> : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default AdminSupportTeam;
