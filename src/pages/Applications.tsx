import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, MapPin, Calendar, Trash2 } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import type { Tables } from "@/integrations/supabase/types";

type Application = Tables<"applications">;
const statuses = ["saved", "applied", "tour_scheduled", "approved", "rejected"] as const;
const statusLabels: Record<string, string> = {
  saved: "Saved", applied: "Applied", tour_scheduled: "Tour Scheduled", approved: "Approved", rejected: "Rejected"
};
const statusColors: Record<string, string> = {
  saved: "bg-muted text-muted-foreground", applied: "bg-primary/10 text-primary",
  tour_scheduled: "bg-yellow-100 text-yellow-800", approved: "bg-accent/10 text-accent",
  rejected: "bg-destructive/10 text-destructive"
};

const Applications = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [apps, setApps] = useState<Application[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ home_title: "", address: "", price: "" });

  const fetchApps = async () => {
    if (!user) return;
    const { data } = await supabase.from("applications").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    setApps(data || []);
  };

  useEffect(() => { fetchApps(); }, [user]);

  const addApp = async () => {
    if (!user || !form.home_title) return;
    await supabase.from("applications").insert({
      user_id: user.id, home_title: form.home_title, address: form.address || null,
      price: form.price ? Number(form.price) : null,
    });
    setForm({ home_title: "", address: "", price: "" });
    setOpen(false);
    fetchApps();
    toast({ title: "Application added" });
  };

  const updateStatus = async (id: string, status: string) => {
    await supabase.from("applications").update({
      status: status as Application["status"],
      applied_date: status === "applied" ? new Date().toISOString().split("T")[0] : undefined,
    }).eq("id", id);
    fetchApps();
  };

  const deleteApp = async (id: string) => {
    await supabase.from("applications").delete().eq("id", id);
    fetchApps();
  };

  return (
    <AppShell>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Applications</h1>
          <p className="text-muted-foreground mt-1">Track your rental applications</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-primary text-primary-foreground"><Plus size={16} className="mr-1" /> Add</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Application</DialogTitle></DialogHeader>
            <div className="space-y-3 mt-2">
              <Input placeholder="Property name" value={form.home_title} onChange={e => setForm(f => ({ ...f, home_title: e.target.value }))} />
              <Input placeholder="Address" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
              <Input placeholder="Monthly rent" type="number" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} />
              <Button onClick={addApp} className="w-full bg-gradient-primary text-primary-foreground">Add Application</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {statuses.map(status => {
        const filtered = apps.filter(a => a.status === status);
        if (filtered.length === 0) return null;
        return (
          <div key={status} className="mb-6">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">{statusLabels[status]} ({filtered.length})</h2>
            <div className="space-y-2">
              {filtered.map(app => (
                <Card key={app.id} className="p-4 flex items-center justify-between">
                  <div>
                    <h3 className="font-display font-semibold text-foreground">{app.home_title}</h3>
                    {app.address && <p className="text-sm text-muted-foreground flex items-center gap-1"><MapPin size={12} /> {app.address}</p>}
                    {app.price && <p className="text-sm text-primary font-semibold">${Number(app.price).toLocaleString()}/mo</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Select value={app.status} onValueChange={(v) => updateStatus(app.id, v)}>
                      <SelectTrigger className="w-[140px] h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {statuses.map(s => <SelectItem key={s} value={s}>{statusLabels[s]}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Button variant="ghost" size="icon" onClick={() => deleteApp(app.id)}>
                      <Trash2 size={14} className="text-muted-foreground" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        );
      })}

      {apps.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Calendar size={48} className="mx-auto mb-4 opacity-30" />
          <p>No applications yet. Add one to start tracking!</p>
        </div>
      )}
    </AppShell>
  );
};

export default Applications;
