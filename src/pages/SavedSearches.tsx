import { Bell, Trash2, Search, Zap, Play, Clock } from "lucide-react";
import { toast } from "sonner";
import AppShell from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSavedSearches, SavedSearch } from "@/hooks/useSavedSearches";
import { useSubscription } from "@/hooks/useSubscription";
import { useNavigate } from "react-router-dom";
import ProGateModal from "@/components/ProGateModal";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

/** Build a human-readable summary for a saved search card. */
const buildSummary = (s: SavedSearch): string => {
  const parts: string[] = [];
  if (s.city && s.state) parts.push(`${s.city}, ${s.state}`);
  else if (s.city) parts.push(s.city);
  if (s.bedrooms !== null) parts.push(s.bedrooms === 0 ? "Studio" : `${s.bedrooms} bed`);
  if (s.max_budget) parts.push(`Under $${s.max_budget.toLocaleString()}`);
  if (s.pet_friendly) parts.push("Pet friendly");
  if (s.commute_address) parts.push(`Near ${s.commute_address}`);
  return parts.length ? parts.join(" • ") : s.search_query;
};

const frequencyLabel: Record<string, string> = {
  instant: "Instant",
  daily: "Daily",
  weekly: "Weekly",
};

const SavedSearches = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { savedSearches, loading, deleteSearch, refetch } = useSavedSearches();
  const { isPro } = useSubscription();
  const [showProModal, setShowProModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingFreqId, setUpdatingFreqId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    const { error } = await deleteSearch(id);
    setDeletingId(null);
    if (error) toast.error("Failed to delete saved search");
    else toast.success("Saved search removed");
  };

  const handleRunSearch = (s: SavedSearch) => {
    navigate("/home-finder", { state: { runSavedSearch: s } });
  };

  const handleFrequencyChange = async (id: string, value: string) => {
    if ((value === "instant" || value === "daily") && !isPro) {
      setShowProModal(true);
      return;
    }
    setUpdatingFreqId(id);
    await supabase
      .from("saved_searches")
      .update({ alert_frequency: value })
      .eq("id", id)
      .eq("user_id", user!.id);
    await refetch();
    setUpdatingFreqId(null);
    toast.success("Alert frequency updated");
  };

  return (
    <AppShell>
      <ProGateModal open={showProModal} onOpenChange={setShowProModal} />

      <div className="mb-6">
        <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
          <Bell className="text-primary" size={24} /> Saved Alerts
        </h1>
        <p className="text-muted-foreground mt-1">
          Get notified when new homes match your search filters
        </p>
      </div>

      {/* Free-user upsell banner */}
      {!isPro && savedSearches.length > 0 && (
        <div className="flex items-center gap-3 p-3 mb-5 rounded-lg bg-primary/5 border border-primary/20">
          <Zap size={18} className="text-primary shrink-0" />
          <p className="text-sm text-foreground flex-1">
            <span className="font-medium">Free plan: </span>
            1 saved search, weekly digest. Upgrade for unlimited searches and instant alerts.
          </p>
          <Button size="sm" className="text-xs shrink-0" onClick={() => setShowProModal(true)}>
            Upgrade to Pro
          </Button>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map(i => <Skeleton key={i} className="h-24 w-full rounded-lg" />)}
        </div>
      ) : savedSearches.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center gap-4">
          <div className="rounded-full bg-muted p-4">
            <Bell size={28} className="text-muted-foreground" />
          </div>
          <div>
            <p className="font-medium text-foreground">No saved searches yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Run a search and click <span className="font-medium">Save Search</span> to get notified about new matches.
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate("/home-finder")} className="gap-2">
            <Search size={16} /> Go to Home Finder
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {savedSearches.map(s => (
            <Card key={s.id} className="border border-border">
              <CardContent className="py-4 px-5">
                {/* Top row: summary + frequency badge */}
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {buildSummary(s)}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Saved {new Date(s.created_at).toLocaleDateString()}
                      {s.last_alert_sent_at && (
                        <> &middot; Last alert {new Date(s.last_alert_sent_at).toLocaleDateString()}</>
                      )}
                      {s.last_checked_at && (
                        <> &middot; <Clock size={10} className="inline mb-0.5" /> Checked {new Date(s.last_checked_at).toLocaleDateString()}</>
                      )}
                    </p>
                  </div>
                  <Badge variant="secondary" className="shrink-0 text-xs">
                    {frequencyLabel[s.alert_frequency] ?? "Weekly"}
                  </Badge>
                </div>

                {/* Bottom row: actions */}
                <div className="flex items-center gap-2">
                  {/* Run Search */}
                  <Button
                    size="sm"
                    className="gap-1.5 text-xs"
                    onClick={() => handleRunSearch(s)}
                  >
                    <Play size={12} /> Run Search
                  </Button>

                  {/* Alert frequency selector */}
                  <Select
                    value={s.alert_frequency}
                    onValueChange={val => handleFrequencyChange(s.id, val)}
                    disabled={updatingFreqId === s.id}
                  >
                    <SelectTrigger className="h-8 text-xs w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="daily">Daily {!isPro && "🔒"}</SelectItem>
                      <SelectItem value="instant">Instant {!isPro && "🔒"}</SelectItem>
                    </SelectContent>
                  </Select>

                  <div className="flex-1" />

                  {/* Delete */}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                    disabled={deletingId === s.id}
                    onClick={() => handleDelete(s.id)}
                    aria-label="Delete saved search"
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
};

export default SavedSearches;
