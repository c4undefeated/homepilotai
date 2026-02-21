import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useSubscription } from "@/hooks/useSubscription";
import ProGateModal from "@/components/ProGateModal";
import { Search, Heart, MapPin, Bed, Bath, Ruler, Sparkles, Loader2, Eye, ClipboardList, Calendar } from "lucide-react";
import AppShell from "@/components/layout/AppShell";

interface Listing {
  title: string;
  address: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  sqft: number;
  price_score: number;
  neighborhood_score: number;
  commute_estimate: string;
  is_hidden_deal: boolean;
  highlights: string[];
}

const HomeFinder = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { isPro } = useSubscription();
  const [query, setQuery] = useState("");
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(false);
  const [showProModal, setShowProModal] = useState(false);

  useEffect(() => {
    const autoSearch = (location.state as any)?.autoSearch;
    if (autoSearch && typeof autoSearch === "string") {
      setQuery(autoSearch);
      window.history.replaceState({}, document.title);
      handleSearchWithQuery(autoSearch);
    }
  }, []);

  const enrichQuery = async (rawQuery: string): Promise<string> => {
    if (!user) return rawQuery;
    try {
      const { data } = await supabase
        .from("profiles")
        .select("preferred_location, budget_max, beds_preference, lifestyle_preferences")
        .eq("user_id", user.id)
        .single();
      if (!data || !data.preferred_location) return rawQuery;
      const isGeneric = rawQuery.split(" ").length <= 5;
      if (!isGeneric) return rawQuery;
      const parts: string[] = [rawQuery];
      if (data.preferred_location && !rawQuery.toLowerCase().includes(data.preferred_location.toLowerCase())) {
        parts.push(`in ${data.preferred_location}`);
      }
      if (data.budget_max && !rawQuery.match(/\$\d/)) {
        parts.push(`under $${data.budget_max}`);
      }
      if (data.beds_preference && !rawQuery.match(/bed|studio/i)) {
        parts.push(data.beds_preference);
      }
      if (data.lifestyle_preferences?.length && data.lifestyle_preferences.length <= 3) {
        parts.push(data.lifestyle_preferences.join(", "));
      }
      return parts.join(", ");
    } catch {
      return rawQuery;
    }
  };

  const handleSearchWithQuery = async (searchQuery: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("home-search", {
        body: { query: searchQuery },
      });
      if (error) throw error;
      setListings(data?.listings || []);
    } catch (e: any) {
      toast({ title: "Search failed", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!query.trim()) return;
    const enriched = await enrichQuery(query);
    handleSearchWithQuery(enriched);
  };

  const saveHome = async (listing: Listing) => {
    if (!user) return;
    const { error } = await supabase.from("saved_homes").insert({
      user_id: user.id, title: listing.title, address: listing.address,
      price: listing.price, bedrooms: listing.bedrooms, bathrooms: listing.bathrooms,
      sqft: listing.sqft, price_score: listing.price_score,
      neighborhood_score: listing.neighborhood_score, is_hidden_deal: listing.is_hidden_deal,
    });
    if (error) toast({ title: "Error saving", description: error.message, variant: "destructive" });
    else toast({ title: "Saved!", description: `${listing.title} added to favorites` });
  };

  const addToApplications = async (listing: Listing) => {
    if (!isPro) { setShowProModal(true); return; }
    if (!user) return;
    const { error } = await supabase.from("applications").insert({
      user_id: user.id, home_title: listing.title, address: listing.address, price: listing.price,
    });
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    else toast({ title: "Added!", description: "Property added to applications" });
  };

  const viewDetails = (listing: Listing) => {
    navigate("/property-details", { state: { listing } });
  };

  const planTour = (listing: Listing) => {
    if (!isPro) { setShowProModal(true); return; }
    navigate("/applications", { state: { scheduleTour: listing } });
  };

  const scoreColor = (score: number) => {
    if (score >= 8) return "text-accent";
    if (score >= 5) return "text-yellow-500";
    return "text-destructive";
  };

  return (
    <AppShell>
      <ProGateModal open={showProModal} onOpenChange={setShowProModal} />

      <div className="mb-6">
        <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
          <Sparkles className="text-primary" size={24} /> AI Home Finder
        </h1>
        <p className="text-muted-foreground mt-1">Describe what you're looking for in plain English</p>
      </div>

      <div className="flex gap-2 mb-6">
        <Input
          placeholder='e.g. "2 bed under $1500 near Raleigh, pet friendly"'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          className="flex-1"
        />
        <Button onClick={handleSearch} disabled={loading} className="bg-gradient-primary text-primary-foreground">
          {loading ? <Loader2 className="animate-spin" size={18} /> : <Search size={18} />}
        </Button>
      </div>

      {loading && (
        <div className="text-center py-12">
          <Loader2 className="animate-spin mx-auto text-primary mb-3" size={32} />
          <p className="text-muted-foreground">AI is searching for your perfect home...</p>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        {listings.map((listing, i) => (
          <Card key={i} className="p-5 hover:shadow-card-hover transition-all duration-300">
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="font-display font-semibold text-foreground">{listing.title}</h3>
                <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                  <MapPin size={14} /> {listing.address}
                </p>
              </div>
              {listing.is_hidden_deal && (
                <Badge className="bg-accent text-accent-foreground">Hidden Deal</Badge>
              )}
            </div>

            <p className="text-xl font-display font-bold text-primary mb-3">
              ${listing.price.toLocaleString()}/mo
            </p>

            <div className="flex gap-4 text-sm text-muted-foreground mb-3">
              <span className="flex items-center gap-1"><Bed size={14} /> {listing.bedrooms} bed</span>
              <span className="flex items-center gap-1"><Bath size={14} /> {listing.bathrooms} bath</span>
              <span className="flex items-center gap-1"><Ruler size={14} /> {listing.sqft} sqft</span>
            </div>

            <div className="flex gap-4 text-sm mb-3">
              <span>Price: <span className={`font-semibold ${scoreColor(listing.price_score)}`}>{listing.price_score}/10</span></span>
              <span>Area: <span className={`font-semibold ${scoreColor(listing.neighborhood_score)}`}>{listing.neighborhood_score}/10</span></span>
            </div>

            <p className="text-xs text-muted-foreground mb-3">{listing.commute_estimate}</p>

            <div className="flex flex-wrap gap-1 mb-4">
              {listing.highlights?.map((h, j) => (
                <Badge key={j} variant="secondary" className="text-xs">{h}</Badge>
              ))}
            </div>

            <div className="flex gap-2 flex-wrap">
              <Button variant="outline" size="sm" onClick={() => saveHome(listing)} className="rounded-full flex-1 min-w-0">
                <Heart size={14} className="mr-1 shrink-0" /> <span className="truncate">Save</span>
              </Button>
              <Button variant="outline" size="sm" onClick={() => viewDetails(listing)} className="rounded-full flex-1 min-w-0">
                <Eye size={14} className="mr-1 shrink-0" /> <span className="truncate">Details</span>
              </Button>
              <Button variant="outline" size="sm" onClick={() => addToApplications(listing)} className="rounded-full flex-1 min-w-0">
                <ClipboardList size={14} className="mr-1 shrink-0" /> <span className="truncate">Apply</span>
              </Button>
              <Button variant="outline" size="sm" onClick={() => planTour(listing)} className="rounded-full flex-1 min-w-0">
                <Calendar size={14} className="mr-1 shrink-0" /> <span className="truncate">Tour</span>
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {!loading && listings.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Search size={48} className="mx-auto mb-4 opacity-30" />
          <p>Try searching for something like:</p>
          <p className="text-sm mt-1">"Pet friendly 2 bed under $1500 near downtown"</p>
        </div>
      )}
    </AppShell>
  );
};

export default HomeFinder;
