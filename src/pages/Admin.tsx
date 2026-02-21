import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Shield, Users, BarChart3, Trash2, Edit, ArrowLeft } from "lucide-react";

interface UserProfile {
  user_id: string;
  display_name: string | null;
  created_at: string;
  email?: string;
}

const Admin = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [stats, setStats] = useState({ total: 0, recent: 0 });

  useEffect(() => {
    checkAdmin();
  }, [user]);

  const checkAdmin = async () => {
    if (!user) return;
    const { data } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
    if (data) {
      setIsAdmin(true);
      fetchData();
    }
    setLoading(false);
  };

  const fetchData = async () => {
    const { data: profs } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
    if (profs) {
      setProfiles(profs);
      setStats({
        total: profs.length,
        recent: profs.filter(p => {
          const d = new Date(p.created_at);
          const week = new Date();
          week.setDate(week.getDate() - 7);
          return d > week;
        }).length,
      });
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 rounded-lg bg-gradient-primary animate-pulse" /></div>;
  if (!isAdmin) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Access denied</div>;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard")}>
              <ArrowLeft size={16} />
            </Button>
            <Shield className="text-primary" size={20} />
            <span className="font-display font-bold text-foreground">Admin Panel</span>
          </div>
        </div>
      </header>

      <main className="container py-6 max-w-4xl">
        <div className="grid sm:grid-cols-2 gap-4 mb-6">
          <Card className="p-5">
            <p className="text-sm text-muted-foreground">Total Users</p>
            <p className="text-3xl font-display font-bold text-foreground">{stats.total}</p>
          </Card>
          <Card className="p-5">
            <p className="text-sm text-muted-foreground">New This Week</p>
            <p className="text-3xl font-display font-bold text-primary">{stats.recent}</p>
          </Card>
        </div>

        <Tabs defaultValue="users">
          <TabsList className="mb-4">
            <TabsTrigger value="users"><Users size={14} className="mr-1" /> Users</TabsTrigger>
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
                  <Badge variant="secondary">User</Badge>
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
                    <span className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Admin;
