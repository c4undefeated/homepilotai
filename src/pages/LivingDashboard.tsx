import { useSubscription } from "@/hooks/useSubscription";
import ProGateBanner from "@/components/ProGateBanner";
import AppShell from "@/components/layout/AppShell";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, DollarSign, Zap, Droplets, Wifi, Flame, Trash2, Users } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";

type RentPayment = Tables<"rent_payments">;
type Bill = Tables<"bills">;
type Roommate = Tables<"roommates">;

const billIcons: Record<string, any> = {
  electric: Zap, water: Droplets, internet: Wifi, gas: Flame, trash: Trash2, other: DollarSign,
};

const LivingDashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { isPro } = useSubscription();
  const [rent, setRent] = useState<RentPayment[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [roommates, setRoommates] = useState<Roommate[]>([]);
  const [rentOpen, setRentOpen] = useState(false);
  const [billOpen, setBillOpen] = useState(false);
  const [rmOpen, setRmOpen] = useState(false);
  const [rentForm, setRentForm] = useState({ amount: "", month: "" });
  const [billForm, setBillForm] = useState({ name: "", type: "electric" as Bill["type"], amount: "", month: "" });
  const [rmForm, setRmForm] = useState({ name: "", email: "", share: "50" });

  const fetchAll = async () => {
    if (!user) return;
    const [r, b, rm] = await Promise.all([
      supabase.from("rent_payments").select("*").eq("user_id", user.id).order("month", { ascending: false }),
      supabase.from("bills").select("*").eq("user_id", user.id).order("month", { ascending: false }),
      supabase.from("roommates").select("*").eq("user_id", user.id),
    ]);
    setRent(r.data || []);
    setBills(b.data || []);
    setRoommates(rm.data || []);
  };

  useEffect(() => { fetchAll(); }, [user]);

  if (!isPro) {
    return (
      <AppShell>
        <div className="mb-6">
          <h1 className="text-2xl font-display font-bold text-foreground">Living Dashboard</h1>
          <p className="text-muted-foreground mt-1">Manage rent, bills, and roommate splits</p>
        </div>
        <ProGateBanner message="Pro feature — upgrade to track rent payments, manage bills, and split costs with roommates." />
      </AppShell>
    );
  }

  const addRent = async () => {
    if (!user || !rentForm.amount || !rentForm.month) return;
    await supabase.from("rent_payments").insert({
      user_id: user.id, amount: Number(rentForm.amount), month: rentForm.month + "-01",
    });
    setRentForm({ amount: "", month: "" }); setRentOpen(false); fetchAll();
  };

  const toggleRentPaid = async (id: string, paid: boolean) => {
    await supabase.from("rent_payments").update({ is_paid: paid, paid_date: paid ? new Date().toISOString().split("T")[0] : null }).eq("id", id);
    fetchAll();
  };

  const addBill = async () => {
    if (!user || !billForm.name || !billForm.amount || !billForm.month) return;
    await supabase.from("bills").insert({
      user_id: user.id, name: billForm.name, type: billForm.type,
      amount: Number(billForm.amount), month: billForm.month + "-01",
    });
    setBillForm({ name: "", type: "electric", amount: "", month: "" }); setBillOpen(false); fetchAll();
  };

  const toggleBillPaid = async (id: string, paid: boolean) => {
    await supabase.from("bills").update({ is_paid: paid }).eq("id", id);
    fetchAll();
  };

  const addRoommate = async () => {
    if (!user || !rmForm.name) return;
    await supabase.from("roommates").insert({
      user_id: user.id, name: rmForm.name, email: rmForm.email || null,
      share_percentage: Number(rmForm.share),
    });
    setRmForm({ name: "", email: "", share: "50" }); setRmOpen(false); fetchAll();
  };

  const totalBills = bills.reduce((s, b) => s + Number(b.amount), 0);

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-display font-bold text-foreground">Living Dashboard</h1>
        <p className="text-muted-foreground mt-1">Manage rent, bills, and roommate splits</p>
      </div>

      <Tabs defaultValue="rent">
        <TabsList className="mb-4">
          <TabsTrigger value="rent">Rent</TabsTrigger>
          <TabsTrigger value="bills">Bills</TabsTrigger>
          <TabsTrigger value="roommates">Roommates</TabsTrigger>
        </TabsList>

        <TabsContent value="rent">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-muted-foreground">{rent.filter(r => r.is_paid).length}/{rent.length} paid</p>
            <Dialog open={rentOpen} onOpenChange={setRentOpen}>
              <DialogTrigger asChild><Button size="sm" className="bg-gradient-primary text-primary-foreground"><Plus size={14} className="mr-1" /> Add Rent</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Rent Payment</DialogTitle></DialogHeader>
                <div className="space-y-3 mt-2">
                  <Input placeholder="Amount" type="number" value={rentForm.amount} onChange={e => setRentForm(f => ({ ...f, amount: e.target.value }))} />
                  <Input type="month" value={rentForm.month} onChange={e => setRentForm(f => ({ ...f, month: e.target.value }))} />
                  <Button onClick={addRent} className="w-full bg-gradient-primary text-primary-foreground">Add</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          <div className="space-y-2">
            {rent.map(r => (
              <Card key={r.id} className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Checkbox checked={r.is_paid || false} onCheckedChange={(c) => toggleRentPaid(r.id, !!c)} />
                  <div>
                    <p className="font-semibold text-foreground">${Number(r.amount).toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">{r.month}</p>
                  </div>
                </div>
                <Badge className={r.is_paid ? "bg-accent/10 text-accent" : "bg-destructive/10 text-destructive"}>
                  {r.is_paid ? "Paid" : "Unpaid"}
                </Badge>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="bills">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-muted-foreground">Total: ${totalBills.toLocaleString()}</p>
            <Dialog open={billOpen} onOpenChange={setBillOpen}>
              <DialogTrigger asChild><Button size="sm" className="bg-gradient-primary text-primary-foreground"><Plus size={14} className="mr-1" /> Add Bill</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Bill</DialogTitle></DialogHeader>
                <div className="space-y-3 mt-2">
                  <Input placeholder="Bill name" value={billForm.name} onChange={e => setBillForm(f => ({ ...f, name: e.target.value }))} />
                  <Select value={billForm.type} onValueChange={(v: Bill["type"]) => setBillForm(f => ({ ...f, type: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="electric">Electric</SelectItem>
                      <SelectItem value="water">Water</SelectItem>
                      <SelectItem value="internet">Internet</SelectItem>
                      <SelectItem value="gas">Gas</SelectItem>
                      <SelectItem value="trash">Trash</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input placeholder="Amount" type="number" value={billForm.amount} onChange={e => setBillForm(f => ({ ...f, amount: e.target.value }))} />
                  <Input type="month" value={billForm.month} onChange={e => setBillForm(f => ({ ...f, month: e.target.value }))} />
                  <Button onClick={addBill} className="w-full bg-gradient-primary text-primary-foreground">Add</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          <div className="space-y-2">
            {bills.map(b => {
              const Icon = billIcons[b.type] || DollarSign;
              return (
                <Card key={b.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Checkbox checked={b.is_paid || false} onCheckedChange={(c) => toggleBillPaid(b.id, !!c)} />
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Icon size={16} className="text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{b.name}</p>
                      <p className="text-xs text-muted-foreground">{b.month}</p>
                    </div>
                  </div>
                  <p className="font-semibold text-foreground">${Number(b.amount).toLocaleString()}</p>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="roommates">
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-muted-foreground">{roommates.length} roommate(s)</p>
            <Dialog open={rmOpen} onOpenChange={setRmOpen}>
              <DialogTrigger asChild><Button size="sm" className="bg-gradient-primary text-primary-foreground"><Plus size={14} className="mr-1" /> Add Roommate</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Roommate</DialogTitle></DialogHeader>
                <div className="space-y-3 mt-2">
                  <Input placeholder="Name" value={rmForm.name} onChange={e => setRmForm(f => ({ ...f, name: e.target.value }))} />
                  <Input placeholder="Email (optional)" value={rmForm.email} onChange={e => setRmForm(f => ({ ...f, email: e.target.value }))} />
                  <Input placeholder="Share %" type="number" value={rmForm.share} onChange={e => setRmForm(f => ({ ...f, share: e.target.value }))} />
                  <Button onClick={addRoommate} className="w-full bg-gradient-primary text-primary-foreground">Add</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          <div className="space-y-2">
            {roommates.map(rm => (
              <Card key={rm.id} className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <Users size={16} className="text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{rm.name}</p>
                    {rm.email && <p className="text-xs text-muted-foreground">{rm.email}</p>}
                  </div>
                </div>
                <Badge variant="secondary">{rm.share_percentage}%</Badge>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
};

export default LivingDashboard;
