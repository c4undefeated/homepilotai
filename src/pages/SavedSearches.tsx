import { Bell, Trash2, Search, Zap } from "lucide-react";
import { toast } from "sonner";
import AppShell from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useSavedSearches, SavedSearch } from "@/hooks/useSavedSearches";
import { useSubscription } from "@/hooks/useSubscription";
import { useNavigate } from "react-router-dom";
import ProGateModal from "@/components/ProGateModal";
import { useState } from "react";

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

const SavedSearches = () => {
  const navigate = useNavigate();
  const { savedSearches, loading, deleteSearch } = useSavedSearches();
  const { isPro } = useSubscription();
  const [showProModal, setShowProModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    const { error } = await deleteSearch(id);
    setDeletingId(null);
    if (error) toast.error("Failed to delete saved search");
    else toast.success("Saved search removed");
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
            1 saved search, weekly digest. Upgrade for unlimited searches and instant hourly alerts.
          </p>
          <Button size="sm" className="text-xs shrink-0" onClick={() => setShowProModal(true)}>
            Upgrade to Pro
          </Button>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map(i => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}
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
              <CardContent className="flex items-center justify-between gap-4 py-4 px-5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {buildSummary(s)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Saved {new Date(s.created_at).toLocaleDateString()}
                    {s.last_alert_sent_at && (
                      <> &middot; Last alert {new Date(s.last_alert_sent_at).toLocaleDateString()}</>
                    )}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 text-muted-foreground hover:text-destructive"
                  disabled={deletingId === s.id}
                  onClick={() => handleDelete(s.id)}
                  aria-label="Delete saved search"
                >
                  <Trash2 size={16} />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
};

export default SavedSearches;
