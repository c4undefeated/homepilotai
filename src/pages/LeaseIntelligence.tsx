import { useSubscription } from "@/hooks/useSubscription";
import ProGateBanner from "@/components/ProGateBanner";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, FileText, AlertTriangle, Bell } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import type { Tables } from "@/integrations/supabase/types";

type Lease = Tables<"leases">;

const LeaseIntelligence = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { isPro } = useSubscription();
  const [leases, setLeases] = useState<Lease[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    address: "", monthly_rent: "", start_date: "", end_date: "",
    landlord_name: "", landlord_email: "", landlord_phone: "",
  });

  const fetchLeases = async () => {
    if (!user) return;
    const { data } = await supabase.from("leases").select("*").eq("user_id", user.id).order("end_date");
    setLeases(data || []);
  };

  useEffect(() => { fetchLeases(); }, [user]);

  if (!isPro) {
    return (
      <AppShell>
        <div className="mb-6">
          <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
            <FileText className="text-primary" size={24} /> Lease Intelligence
          </h1>
          <p className="text-muted-foreground mt-1">Track leases and renewal deadlines</p>
        </div>
        <ProGateBanner message="Pro feature — upgrade to track leases, get renewal alerts, and manage landlord contacts." />
      </AppShell>
    );
  }

  const addLease = async () => {
    if (!user || !form.address || !form.monthly_rent || !form.start_date || !form.end_date) return;
    await supabase.from("leases").insert({
      user_id: user.id, address: form.address, monthly_rent: Number(form.monthly_rent),
      start_date: form.start_date, end_date: form.end_date,
      landlord_name: form.landlord_name || null, landlord_email: form.landlord_email || null,
      landlord_phone: form.landlord_phone || null,
    });
    setForm({ address: "", monthly_rent: "", start_date: "", end_date: "", landlord_name: "", landlord_email: "", landlord_phone: "" });
    setOpen(false); fetchLeases();
    toast({ title: "Lease added" });
  };

  const getDaysUntilEnd = (endDate: string) => {
    const diff = new Date(endDate).getTime() - Date.now();
    return Math.ceil(diff / 86400000);
  };

  const getUrgency = (days: number) => {
    if (days <= 30) return { label: "Urgent", color: "bg-destructive/10 text-destructive" };
    if (days <= 60) return { label: "Soon", color: "bg-yellow-100 text-yellow-800" };
    if (days <= 90) return { label: "Upcoming", color: "bg-primary/10 text-primary" };
    return { label: "Active", color: "bg-accent/10 text-accent" };
  };

  return (
    <AppShell>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
            <FileText className="text-primary" size={24} /> Lease Intelligence
          </h1>
          <p className="text-muted-foreground mt-1">Track leases and renewal deadlines</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-primary text-primary-foreground"><Plus size={16} className="mr-1" /> Add Lease</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Lease</DialogTitle></DialogHeader>
            <div className="space-y-3 mt-2">
              <Input placeholder="Address" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
              <Input placeholder="Monthly rent" type="number" value={form.monthly_rent} onChange={e => setForm(f => ({ ...f, monthly_rent: e.target.value }))} />
              <div className="grid grid-cols-2 gap-2">
                <div><label className="text-xs text-muted-foreground">Start</label><Input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} /></div>
                <div><label className="text-xs text-muted-foreground">End</label><Input type="date" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} /></div>
              </div>
              <Input placeholder="Landlord name" value={form.landlord_name} onChange={e => setForm(f => ({ ...f, landlord_name: e.target.value }))} />
              <Input placeholder="Landlord email" value={form.landlord_email} onChange={e => setForm(f => ({ ...f, landlord_email: e.target.value }))} />
              <Input placeholder="Landlord phone" value={form.landlord_phone} onChange={e => setForm(f => ({ ...f, landlord_phone: e.target.value }))} />
              <Button onClick={addLease} className="w-full bg-gradient-primary text-primary-foreground">Add Lease</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        {leases.map(lease => {
          const days = getDaysUntilEnd(lease.end_date);
          const urgency = getUrgency(days);
          return (
            <Card key={lease.id} className="p-5">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-display font-semibold text-foreground">{lease.address}</h3>
                  <p className="text-lg font-bold text-primary">${Number(lease.monthly_rent).toLocaleString()}/mo</p>
                </div>
                <Badge className={urgency.color}>{urgency.label}</Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground mb-3">
                <p>Start: {lease.start_date}</p>
                <p>End: {lease.end_date}</p>
              </div>
              {days <= 90 && days > 0 && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/5 text-sm">
                  <Bell size={16} className="text-primary" />
                  <span className="text-foreground">Lease ends in <strong>{days} days</strong>. Start planning your renewal or next move.</span>
                </div>
              )}
              {days <= 0 && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/5 text-sm">
                  <AlertTriangle size={16} className="text-destructive" />
                  <span className="text-foreground">Lease has expired. Contact your landlord about renewal.</span>
                </div>
              )}
              {lease.landlord_name && <p className="text-xs text-muted-foreground mt-2">Landlord: {lease.landlord_name}</p>}
            </Card>
          );
        })}
      </div>

      {leases.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <FileText size={48} className="mx-auto mb-4 opacity-30" />
          <p>No leases added yet. Add your lease to track renewal dates.</p>
        </div>
      )}
    </AppShell>
  );
};

export default LeaseIntelligence;
