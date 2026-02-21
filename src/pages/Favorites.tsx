import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { Heart, MapPin, Bed, Bath, Ruler, Star, Trash2, StickyNote, BarChart3 } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const Favorites = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [homes, setHomes] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [pros, setPros] = useState("");
  const [cons, setCons] = useState("");
  const [rating, setRating] = useState(0);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const fetchHomes = async () => {
    if (!user) return;
    const { data } = await supabase.from("saved_homes").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    setHomes(data || []);
  };

  useEffect(() => { fetchHomes(); }, [user]);

  const deleteHome = async (id: string) => {
    await supabase.from("saved_homes").delete().eq("id", id);
    fetchHomes();
    toast({ title: "Removed from favorites" });
  };

  const openEdit = (home: any) => {
    setEditingId(home.id);
    setNotes(home.personal_notes || "");
    setPros((home.pros || []).join(", "));
    setCons((home.cons || []).join(", "));
    setRating(home.rating || 0);
  };

  const saveEdit = async () => {
    if (!editingId) return;
    await supabase.from("saved_homes").update({
      personal_notes: notes,
      pros: pros ? pros.split(",").map(s => s.trim()) : [],
      cons: cons ? cons.split(",").map(s => s.trim()) : [],
      rating,
    }).eq("id", editingId);
    setEditingId(null);
    fetchHomes();
    toast({ title: "Notes saved" });
  };

  const toggleCompare = (id: string) => {
    setCompareIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const goCompare = () => {
    const selected = homes.filter(h => compareIds.includes(h.id));
    navigate("/compare", { state: { homes: selected } });
  };

  return (
    <AppShell>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
            <Heart className="text-primary" size={24} /> Favorites
          </h1>
          <p className="text-muted-foreground mt-1">Your saved homes with notes & ratings</p>
        </div>
        {compareIds.length >= 2 && (
          <Button onClick={goCompare} className="rounded-full bg-gradient-primary text-primary-foreground">
            <BarChart3 size={16} className="mr-1" /> Compare ({compareIds.length})
          </Button>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {homes.map(home => (
          <Card key={home.id} className="p-5">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-display font-semibold text-foreground">{home.title}</h3>
                {home.address && (
                  <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                    <MapPin size={12} /> {home.address}
                  </p>
                )}
              </div>
              {home.is_hidden_deal && <Badge className="bg-accent text-accent-foreground text-xs">Deal</Badge>}
            </div>

            {home.price && <p className="text-lg font-display font-bold text-primary mb-2">${Number(home.price).toLocaleString()}/mo</p>}

            <div className="flex gap-3 text-sm text-muted-foreground mb-3">
              {home.bedrooms && <span className="flex items-center gap-1"><Bed size={12} /> {home.bedrooms}</span>}
              {home.bathrooms && <span className="flex items-center gap-1"><Bath size={12} /> {home.bathrooms}</span>}
              {home.sqft && <span className="flex items-center gap-1"><Ruler size={12} /> {home.sqft}</span>}
            </div>

            {/* Rating display */}
            {home.rating > 0 && (
              <div className="flex gap-0.5 mb-2">
                {[1, 2, 3, 4, 5].map(s => (
                  <Star key={s} size={14} className={s <= home.rating ? "text-yellow-500 fill-yellow-500" : "text-muted"} />
                ))}
              </div>
            )}

            {home.personal_notes && (
              <p className="text-xs text-muted-foreground bg-muted rounded-lg p-2 mb-3">{home.personal_notes}</p>
            )}

            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1 rounded-full" onClick={() => openEdit(home)}>
                <StickyNote size={14} className="mr-1" /> Notes
              </Button>
              <Button
                variant={compareIds.includes(home.id) ? "default" : "outline"}
                size="sm"
                className="rounded-full"
                onClick={() => toggleCompare(home.id)}
              >
                ⚖️
              </Button>
              <Button variant="ghost" size="icon" onClick={() => deleteHome(home.id)}>
                <Trash2 size={14} className="text-muted-foreground" />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {homes.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Heart size={48} className="mx-auto mb-4 opacity-30" />
          <p>No favorites yet. Save homes from the Home Finder!</p>
        </div>
      )}

      {/* Edit Notes Dialog */}
      <Dialog open={!!editingId} onOpenChange={() => setEditingId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Notes</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div>
              <label className="text-sm font-medium text-foreground mb-1 block">Rating</label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map(s => (
                  <button key={s} onClick={() => setRating(s)}>
                    <Star size={24} className={s <= rating ? "text-yellow-500 fill-yellow-500" : "text-muted"} />
                  </button>
                ))}
              </div>
            </div>
            <Textarea placeholder="Personal notes..." value={notes} onChange={e => setNotes(e.target.value)} />
            <Input placeholder="Pros (comma separated)" value={pros} onChange={e => setPros(e.target.value)} />
            <Input placeholder="Cons (comma separated)" value={cons} onChange={e => setCons(e.target.value)} />
            <Button onClick={saveEdit} className="w-full bg-gradient-primary text-primary-foreground">Save</Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

export default Favorites;
