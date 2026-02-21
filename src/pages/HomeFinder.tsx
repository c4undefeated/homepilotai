import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useSubscription } from "@/hooks/useSubscription";
import ProGateModal from "@/components/ProGateModal";
import { Search, Heart, MapPin, Bed, Bath, Ruler, Sparkles, Loader2, Eye, ClipboardList, Calendar, Star, ExternalLink, Building } from "lucide-react";
import AppShell from "@/components/layout/AppShell";

interface Listing {
  place_id: string;
  title: string;
  address: string;
  lat: number;
  lng: number;
  rating: number | null;
  total_ratings: number | null;
  phone: string | null;
  website: string | null;
  opening_hours: string[] | null;
  photos: string[];
  google_maps_url: string;
  estimated_rent: string | null;
  match_score: number | null;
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
      if (!data?.listings?.length) {
        toast({ title: "No results", description: "Try a different city or broader search." });
      }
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
      user_id: user.id,
      title: listing.title,
      address: listing.address,
      image_url: listing.photos?.[0] || null,
      listing_url: listing.google_maps_url,
      notes: listing.place_id,
    });
    if (error) toast({ title: "Error saving", description: error.message, variant: "destructive" });
    else toast({ title: "Saved!", description: `${listing.title} added to favorites` });
  };

  const addToApplications = async (listing: Listing) => {
    if (!isPro) { setShowProModal(true); return; }
    if (!user) return;
    const { error } = await supabase.from("applications").insert({
      user_id: user.id, home_title: listing.title, address: listing.address,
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
        <div className="grid sm:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="p-5">
              <Skeleton className="h-40 w-full rounded-md mb-3" />
              <Skeleton className="h-5 w-3/4 mb-2" />
              <Skeleton className="h-4 w-full mb-3" />
              <Skeleton className="h-4 w-1/2 mb-3" />
              <div className="flex gap-2">
                <Skeleton className="h-8 flex-1" />
                <Skeleton className="h-8 flex-1" />
              </div>
            </Card>
          ))}
        </div>
      )}

      {!loading && (
        <div className="grid sm:grid-cols-2 gap-4">
          {listings.map((listing) => (
            <Card key={listing.place_id} className="overflow-hidden hover:shadow-card-hover transition-all duration-300">
              {/* Photo */}
              <div className="h-40 bg-muted relative">
                {listing.photos?.[0] ? (
                  <img
                    src={listing.photos[0]}
                    alt={listing.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Building size={48} className="text-muted-foreground/30" />
                  </div>
                )}
              </div>

              <div className="p-5">
                <div className="flex justify-between items-start mb-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display font-semibold text-foreground truncate">{listing.title}</h3>
                    <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                      <MapPin size={14} className="shrink-0" /> <span className="truncate">{listing.address}</span>
                    </p>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground mb-2">
                  {listing.estimated_rent ? (
                    <span className="font-medium text-foreground">{listing.estimated_rent} <span className="text-xs text-muted-foreground">(est.)</span></span>
                  ) : (
                    "Contact property for pricing"
                  )}
                </p>

                <div className="flex items-center gap-3 text-sm mb-3">
                  {listing.rating && (
                    <span className="flex items-center gap-1 text-foreground">
                      <Star size={14} className="text-yellow-500 fill-yellow-500" />
                      {listing.rating}
                      {listing.total_ratings && (
                        <span className="text-muted-foreground">({listing.total_ratings})</span>
                      )}
                    </span>
                  )}
                  <a
                    href={listing.google_maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary flex items-center gap-1 hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <ExternalLink size={12} /> View on Map
                  </a>
                </div>

                {/* Desktop: horizontal row */}
                <div className="hidden md:flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => saveHome(listing)} className="rounded-full flex-1">
                    <Heart size={14} className="mr-1 shrink-0" /> Save
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => viewDetails(listing)} className="rounded-full flex-1">
                    <Eye size={14} className="mr-1 shrink-0" /> Details
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => addToApplications(listing)} className="rounded-full flex-1">
                    <ClipboardList size={14} className="mr-1 shrink-0" /> Apply
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => planTour(listing)} className="rounded-full flex-1">
                    <Calendar size={14} className="mr-1 shrink-0" /> Tour
                  </Button>
                </div>
                {/* Mobile: 4-column grid with stacked icon + text */}
                <div className="grid grid-cols-4 gap-2 md:hidden">
                  <Button variant="outline" size="sm" onClick={() => saveHome(listing)} className="rounded-xl h-auto py-2 px-1 flex flex-col items-center gap-1">
                    <Heart size={16} />
                    <span className="text-xs leading-tight">Save</span>
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => viewDetails(listing)} className="rounded-xl h-auto py-2 px-1 flex flex-col items-center gap-1">
                    <Eye size={16} />
                    <span className="text-xs leading-tight">Details</span>
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => addToApplications(listing)} className="rounded-xl h-auto py-2 px-1 flex flex-col items-center gap-1">
                    <ClipboardList size={16} />
                    <span className="text-xs leading-tight">Apply</span>
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => planTour(listing)} className="rounded-xl h-auto py-2 px-1 flex flex-col items-center gap-1">
                    <Calendar size={16} />
                    <span className="text-xs leading-tight">Tour</span>
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {!loading && listings.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Search size={48} className="mx-auto mb-4 opacity-30" />
          <p>Try searching for something like:</p>
          <p className="text-sm mt-1">"Apartments in Raleigh NC"</p>
        </div>
      )}
    </AppShell>
  );
};

export default HomeFinder;
