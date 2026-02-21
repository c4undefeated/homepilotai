import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useSubscription } from "@/hooks/useSubscription";
import ProGateModal from "@/components/ProGateModal";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, MapPin, Calendar, Trash2, StickyNote, ChevronRight, PartyPopper } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import type { Tables } from "@/integrations/supabase/types";

type Application = Tables<"applications">;

const statuses = ["saved", "contacted", "tour_requested", "tour_scheduled", "applied", "approved", "rejected", "signed_lease"] as const;
const statusLabels: Record<string, string> = {
  saved: "Saved", contacted: "Contacted", tour_requested: "Tour Requested",
  applied: "Applied", tour_scheduled: "Tour Scheduled",
  approved: "Approved", rejected: "Rejected", signed_lease: "Signed Lease 🎉"
};
const statusColors: Record<string, string> = {
  saved: "bg-muted text-muted-foreground", contacted: "bg-blue-100 text-blue-800",
  tour_requested: "bg-purple-100 text-purple-800", applied: "bg-primary/10 text-primary",
  tour_scheduled: "bg-yellow-100 text-yellow-800", approved: "bg-accent/10 text-accent",
  rejected: "bg-destructive/10 text-destructive", signed_lease: "bg-accent text-accent-foreground"
};

// Stages that require Pro
const proOnlyStatuses = ["applied", "approved", "rejected", "signed_lease"];
// Free users can use these stages
const freeStatuses = ["saved", "contacted", "tour_requested", "tour_scheduled"];

const Applications = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { isPro } = useSubscription();
  const location = useLocation();
  const [apps, setApps] = useState<Application[]>([]);
  const [open, setOpen] = useState(false);
  const [showProModal, setShowProModal] = useState(false);
  const [form, setForm] = useState({ home_title: "", address: "", price: "", tour_date: "" });
  const [notesDialog, setNotesDialog] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");
  const [tourDialog, setTourDialog] = useState(false);
  const [tourForm, setTourForm] = useState({ home_title: "", address: "", price: "", tour_date: "", tour_notes: "" });

  const fetchApps = async () => {
    if (!user) return;
    const { data } = await supabase.from("applications").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    setApps(data || []);
  };

  useEffect(() => { fetchApps(); }, [user]);

  useEffect(() => {
    const scheduleTour = (location.state as any)?.scheduleTour;
    if (scheduleTour) {
      setTourForm({
        home_title: scheduleTour.title || "",
        address: scheduleTour.address || "",
        price: scheduleTour.price?.toString() || "",
        tour_date: "",
        tour_notes: "",
      });
      setTourDialog(true);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const addApp = async () => {
    if (!user || !form.home_title) return;
    await supabase.from("applications").insert({
      user_id: user.id, home_title: form.home_title, address: form.address || null,
      price: form.price ? Number(form.price) : null,
      tour_date: form.tour_date ? new Date(form.tour_date).toISOString() : null,
      status: form.tour_date ? "tour_scheduled" as any : "saved" as any,
    });
    setForm({ home_title: "", address: "", price: "", tour_date: "" });
    setOpen(false);
    fetchApps();
    toast({ title: "Application added" });
  };

  const addTour = async () => {
    if (!user || !tourForm.home_title || !tourForm.tour_date) return;
    await supabase.from("applications").insert({
      user_id: user.id, home_title: tourForm.home_title, address: tourForm.address || null,
      price: tourForm.price ? Number(tourForm.price) : null,
      tour_date: new Date(tourForm.tour_date).toISOString(),
      tour_notes: tourForm.tour_notes || null,
      status: "tour_scheduled" as any,
    });
    setTourDialog(false);
    setTourForm({ home_title: "", address: "", price: "", tour_date: "", tour_notes: "" });
    fetchApps();
    toast({ title: "Tour scheduled!" });
  };

  const updateStatus = async (id: string, status: string) => {
    // Gate pro-only statuses for free users
    if (!isPro && proOnlyStatuses.includes(status)) {
      setShowProModal(true);
      return;
    }

    await supabase.from("applications").update({
      status: status as Application["status"],
      applied_date: status === "applied" ? new Date().toISOString().split("T")[0] : undefined,
    }).eq("id", id);

    if (status === "approved") {
      toast({
        title: "🎉 You got approved!",
        description: "Head to Moving Planner to start your move!",
      });
    }

    fetchApps();
  };

  const saveNotes = async () => {
    if (!notesDialog) return;
    await supabase.from("applications").update({ notes: noteText }).eq("id", notesDialog);
    setNotesDialog(null);
    fetchApps();
    toast({ title: "Notes saved" });
  };

  const deleteApp = async (id: string) => {
    await supabase.from("applications").delete().eq("id", id);
    fetchApps();
  };

  const nextStatus = (current: string) => {
    const idx = statuses.indexOf(current as any);
    return idx < statuses.length - 1 ? statuses[idx + 1] : null;
  };

  // Filter visible statuses for select dropdown based on plan
  const availableStatuses = isPro ? statuses : statuses.filter(s => freeStatuses.includes(s));

  return (
    <AppShell>
      <ProGateModal open={showProModal} onOpenChange={setShowProModal} />

      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Applications</h1>
          <p className="text-muted-foreground mt-1">Track your rental pipeline</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={tourDialog} onOpenChange={setTourDialog}>
            <DialogContent>
              <DialogHeader><DialogTitle>Schedule a Tour</DialogTitle></DialogHeader>
              <div className="space-y-3 mt-2">
                <Input placeholder="Property name" value={tourForm.home_title} onChange={e => setTourForm(f => ({ ...f, home_title: e.target.value }))} />
                <Input placeholder="Address" value={tourForm.address} onChange={e => setTourForm(f => ({ ...f, address: e.target.value }))} />
                <Input placeholder="Monthly rent" type="number" value={tourForm.price} onChange={e => setTourForm(f => ({ ...f, price: e.target.value }))} />
                <Input type="datetime-local" value={tourForm.tour_date} onChange={e => setTourForm(f => ({ ...f, tour_date: e.target.value }))} />
                <Textarea placeholder="Tour notes (what to look for, questions...)" value={tourForm.tour_notes} onChange={e => setTourForm(f => ({ ...f, tour_notes: e.target.value }))} />
                <Button onClick={addTour} className="w-full bg-gradient-primary text-primary-foreground">Schedule Tour</Button>
              </div>
            </DialogContent>
          </Dialog>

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
                <Input type="datetime-local" value={form.tour_date} onChange={e => setForm(f => ({ ...f, tour_date: e.target.value }))} placeholder="Tour date (optional)" />
                <Button onClick={addApp} className="w-full bg-gradient-primary text-primary-foreground">Add Application</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Pipeline */}
      {statuses.map(status => {
        const filtered = apps.filter(a => a.status === status);
        if (filtered.length === 0) return null;
        return (
          <div key={status} className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <Badge className={`${statusColors[status]} text-xs`}>{statusLabels[status]}</Badge>
              <span className="text-xs text-muted-foreground">({filtered.length})</span>
            </div>
            <div className="space-y-2">
              {filtered.map(app => (
                <Card key={app.id} className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-display font-semibold text-foreground">{app.home_title}</h3>
                      {app.address && <p className="text-sm text-muted-foreground flex items-center gap-1"><MapPin size={12} /> {app.address}</p>}
                      {app.price && <p className="text-sm text-primary font-semibold mt-0.5">${Number(app.price).toLocaleString()}/mo</p>}
                      {app.tour_date && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                          <Calendar size={12} /> Tour: {new Date(app.tour_date).toLocaleDateString()} {new Date(app.tour_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      )}
                      {app.notes && <p className="text-xs text-muted-foreground mt-1 bg-muted rounded p-1.5">{app.notes}</p>}
                    </div>
                    <div className="flex items-center gap-1 ml-2 shrink-0">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setNotesDialog(app.id); setNoteText(app.notes || ""); }}>
                        <StickyNote size={14} className="text-muted-foreground" />
                      </Button>
                      {nextStatus(app.status) && (
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => updateStatus(app.id, nextStatus(app.status)!)}>
                          <ChevronRight size={14} className="text-primary" />
                        </Button>
                      )}
                      <Select value={app.status} onValueChange={(v) => updateStatus(app.id, v)}>
                        <SelectTrigger className="w-[120px] h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {statuses.map(s => (
                            <SelectItem key={s} value={s} disabled={!isPro && proOnlyStatuses.includes(s)}>
                              {statusLabels[s]} {!isPro && proOnlyStatuses.includes(s) ? "🔒" : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => deleteApp(app.id)}>
                        <Trash2 size={14} className="text-muted-foreground" />
                      </Button>
                    </div>
                  </div>

                  {status === "approved" && (
                    <div className="mt-3 p-3 rounded-lg bg-accent/10 border border-accent/20">
                      <p className="text-sm font-semibold text-accent flex items-center gap-1">
                        <PartyPopper size={14} /> Congratulations! Ready to plan your move?
                      </p>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          </div>
        );
      })}

      {apps.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Calendar size={48} className="mx-auto mb-4 opacity-30" />
          <p>No applications yet. Search for homes to get started!</p>
        </div>
      )}

      {/* Notes Dialog */}
      <Dialog open={!!notesDialog} onOpenChange={() => setNotesDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Application Notes</DialogTitle></DialogHeader>
          <Textarea value={noteText} onChange={e => setNoteText(e.target.value)} placeholder="Add notes, reminders, documents to track..." className="min-h-[120px]" />
          <Button onClick={saveNotes} className="w-full bg-gradient-primary text-primary-foreground">Save Notes</Button>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

export default Applications;
