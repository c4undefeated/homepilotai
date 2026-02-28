import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useSubscription } from "@/hooks/useSubscription";
import ProGateModal from "@/components/ProGateModal";
import AffordabilityBadge, { getAffordabilityLevel } from "@/components/AffordabilityBadge";
import { Search, Heart, MapPin, Sparkles, Loader2, Eye, ClipboardList, Calendar, Star, ExternalLink, Building, Calculator, Pencil, Bell } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import ListingSafetyBadge from "@/components/ListingSafetyBadge";
import ApplicationPacketDialog from "@/components/ApplicationPacketDialog";
import { useRentalProfile } from "@/hooks/useRentalProfile";
import { useSearchState } from "@/hooks/useSearchState";
import { useSavedSearches } from "@/hooks/useSavedSearches";
import { searchService, type Listing } from "@/lib/searchService";

const parseRentToNumber = (rentStr: string | null): number | null => {
  if (!rentStr) return null;
  const nums = rentStr.match(/[\d,]+/g);
  if (!nums || nums.length === 0) return null;
  const parsed = nums.map(n => parseInt(n.replace(/,/g, ""), 10)).filter(n => !isNaN(n));
  if (parsed.length === 0) return null;
  if (parsed.length === 1) return parsed[0];
  return Math.round((parsed[0] + parsed[parsed.length - 1]) / 2);
};

const HomeFinder = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { isPro } = useSubscription();
  const searchState = useSearchState();
  const { saveSearch, getCount } = useSavedSearches();

  const [query, setQuery] = useState("");
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(false);
  const [showProModal, setShowProModal] = useState(false);
  const [savingSearch, setSavingSearch] = useState(false);
  const [recommendedMaxRent, setRecommendedMaxRent] = useState<number | null>(null);
  const [budgetLoaded, setBudgetLoaded] = useState(false);
  const [filterAffordableOnly, setFilterAffordableOnly] = useState(false);
  const [filterAffordableStretch, setFilterAffordableStretch] = useState(false);
  const [packetDialogOpen, setPacketDialogOpen] = useState(false);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const { profile, hasProfile } = useRentalProfile();

  // Track whether results were restored (so we don't overwrite on first render)
  const restoredRef = useRef(false);

  // ── On mount: restore previous search if the user navigated back ──────────
  useEffect(() => {
    const saved = searchState.load();
    if (saved && saved.results.length > 0 && !restoredRef.current) {
      restoredRef.current = true;
      setQuery(saved.query);
      setListings(saved.results);
      // Restore scroll position after React paints the restored results
      requestAnimationFrame(() => {
        window.scrollTo({ top: saved.scrollY, behavior: "instant" as ScrollBehavior });
      });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Load user's budget from profile ───────────────────────────────────────
  useEffect(() => {
    if (!user) return;
    const loadBudget = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("recommended_max_rent, budget_max")
        .eq("user_id", user.id)
        .single();
      if (data) {
        setRecommendedMaxRent(data.recommended_max_rent ?? data.budget_max ?? null);
      }
      setBudgetLoaded(true);
    };
    loadBudget();
  }, [user]);

  // ── autoSearch trigger (from Dashboard / Onboarding) ─────────────────────
  useEffect(() => {
    const autoSearch = (location.state as any)?.autoSearch;
    if (autoSearch && typeof autoSearch === "string") {
      setQuery(autoSearch);
      window.history.replaceState({}, document.title);
      handleSearchWithQuery(autoSearch);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Enrich a short query with user's saved preferences ───────────────────
  const enrichQuery = async (rawQuery: string): Promise<string> => {
    if (!user) return rawQuery;
    try {
      const { data } = await supabase
        .from("profiles")
        .select("preferred_location, budget_max, beds_preference, lifestyle_preferences, recommended_max_rent")
        .eq("user_id", user.id)
        .single();
      if (!data || !data.preferred_location) return rawQuery;
      const isGeneric = rawQuery.split(" ").length <= 5;
      if (!isGeneric) return rawQuery;
      const parts: string[] = [rawQuery];
      if (data.preferred_location && !rawQuery.toLowerCase().includes(data.preferred_location.toLowerCase())) {
        parts.push(`in ${data.preferred_location}`);
      }
      const effectiveBudget = data.recommended_max_rent ?? data.budget_max;
      if (effectiveBudget && !rawQuery.match(/\$\d/)) {
        parts.push(`under $${effectiveBudget}`);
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

  // ── Core search: calls searchService → home-search edge function ──────────
  const handleSearchWithQuery = async (searchQuery: string) => {
    setLoading(true);
    try {
      const result = await searchService.search(searchQuery);
      const results = result.listings || [];
      setListings(results);
      // Persist results so "Back" navigation restores them without re-searching
      searchState.save(searchQuery, results, 0);
      if (!results.length) {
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

  // ── Save current search filters as an alert subscription ─────────────────
  const handleSaveSearch = async () => {
    if (!query.trim() || !listings.length) {
      toast({ title: "Run a search first", description: "Search for homes before saving an alert." });
      return;
    }
    if (!isPro) {
      const count = await getCount();
      if (count >= 1) { setShowProModal(true); return; }
    }
    setSavingSearch(true);
    try {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("preferred_location, recommended_max_rent, budget_max, beds_preference, lifestyle_preferences")
        .eq("user_id", user!.id)
        .single();

      const locationStr = profileData?.preferred_location ?? "";
      const locationParts = locationStr.includes(",")
        ? locationStr.split(",").map((s: string) => s.trim())
        : [locationStr.trim() || null, null];
      const city = locationParts[0] || null;
      const state = locationParts[1] || null;

      const bedsMap: Record<string, number> = { "1bed": 1, "2bed": 2, "3bed+": 3, "Studio": 0 };
      const bedrooms = profileData?.beds_preference ? (bedsMap[profileData.beds_preference] ?? null) : null;
      const petFriendly = (profileData?.lifestyle_preferences ?? []).some(
        (p: string) => p.toLowerCase().replace(/[_\s]/g, "") === "petfriendly"
      );
      const maxBudget = profileData?.recommended_max_rent ?? profileData?.budget_max ?? null;

      const { error } = await saveSearch({
        search_query: query,
        city,
        state,
        max_budget: maxBudget,
        bedrooms,
        pet_friendly: petFriendly,
        commute_address: null,
      });

      if (error) toast({ title: "Error saving search", description: error, variant: "destructive" });
      else toast({ title: "Search saved!", description: "We'll notify you when new homes match." });
    } catch (e: any) {
      toast({ title: "Error", description: e?.message || "Something went wrong", variant: "destructive" });
    } finally {
      setSavingSearch(false);
    }
  };

  // ── Save scroll before navigating to PropertyDetails ─────────────────────
  const viewDetails = (listing: Listing) => {
    searchState.saveScroll(window.scrollY);
    navigate("/property-details", { state: { listing } });
  };

  // ── Favorites ─────────────────────────────────────────────────────────────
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

  // ── Application pipeline ──────────────────────────────────────────────────
  const doAddToApplications = async (listing: Listing) => {
    if (!user) return;
    const { error } = await supabase.from("applications").insert({
      user_id: user.id, home_title: listing.title, address: listing.address,
    });
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    else toast({ title: "Added!", description: "Property added to applications" });
  };

  const handleApply = (listing: Listing) => {
    if (!isPro) { setShowProModal(true); return; }
    if (!hasProfile) {
      searchState.saveScroll(window.scrollY);
      navigate("/rental-profile", { state: { returnTo: "/home-finder" } });
      return;
    }
    setSelectedListing(listing);
    setPacketDialogOpen(true);
  };

  const planTour = (listing: Listing) => {
    if (!isPro) { setShowProModal(true); return; }
    navigate("/applications", { state: { scheduleTour: listing } });
  };

  // ── Affordability filter ──────────────────────────────────────────────────
  const filteredListings = listings.filter(listing => {
    if (!filterAffordableOnly && !filterAffordableStretch) return true;
    const price = parseRentToNumber(listing.estimated_rent);
    const level = getAffordabilityLevel(price, recommendedMaxRent);
    if (filterAffordableOnly) return level === "affordable";
    if (filterAffordableStretch) return level === "affordable" || level === "stretch";
    return true;
  });

  return (
    <AppShell>
      <ProGateModal open={showProModal} onOpenChange={setShowProModal} />
      {selectedListing && profile && (
        <ApplicationPacketDialog
          open={packetDialogOpen}
          onOpenChange={setPacketDialogOpen}
          profile={profile}
          propertyName={selectedListing.title}
          onAddToApplications={() => doAddToApplications(selectedListing)}
        />
      )}

      <div className="mb-6">
        <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
          <Sparkles className="text-primary" size={24} /> AI Home Finder
        </h1>
        <p className="text-muted-foreground mt-1">Describe what you're looking for in plain English</p>
      </div>

      {/* Budget banner */}
      {budgetLoaded && (
        <div className="mb-4">
          {recommendedMaxRent ? (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-primary/5 border border-primary/15">
              <Calculator size={18} className="text-primary shrink-0" />
              <span className="text-sm font-medium text-foreground">
                Your Rent Budget: <span className="text-primary">${recommendedMaxRent.toLocaleString()}/mo</span>
              </span>
              <Button variant="ghost" size="sm" className="ml-auto text-xs h-7" onClick={() => navigate("/affordability")}>
                <Pencil size={12} className="mr-1" /> Edit
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted border border-border">
              <Calculator size={18} className="text-muted-foreground shrink-0" />
              <span className="text-sm text-muted-foreground">Know what you can afford</span>
              <Button variant="outline" size="sm" className="ml-auto text-xs h-7" onClick={() => navigate("/affordability")}>
                Set your rent budget
              </Button>
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2 mb-4">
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

      {/* Save Search button — shown after a successful search */}
      {listings.length > 0 && (
        <div className="mb-4">
          <Button
            variant="outline"
            size="sm"
            onClick={handleSaveSearch}
            disabled={savingSearch}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground"
          >
            {savingSearch ? <Loader2 size={15} className="animate-spin" /> : <Bell size={15} />}
            {savingSearch ? "Saving..." : "Save Search & Get Alerts"}
          </Button>
        </div>
      )}

      {/* Affordability filters */}
      {recommendedMaxRent && listings.length > 0 && (
        <div className="flex flex-wrap gap-4 mb-4 text-sm">
          <label className="flex items-center gap-2 cursor-pointer">
            <Checkbox
              checked={filterAffordableOnly}
              onCheckedChange={(v) => { setFilterAffordableOnly(!!v); if (v) setFilterAffordableStretch(false); }}
            />
            <span className="text-foreground">Only Affordable</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <Checkbox
              checked={filterAffordableStretch}
              onCheckedChange={(v) => { setFilterAffordableStretch(!!v); if (v) setFilterAffordableOnly(false); }}
            />
            <span className="text-foreground">Affordable + Stretch</span>
          </label>
        </div>
      )}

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
          {filteredListings.map((listing) => {
            const rentNum = parseRentToNumber(listing.estimated_rent);
            return (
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
                  {/* Badges overlay */}
                  <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
                    <AffordabilityBadge listingPrice={rentNum} recommendedMaxRent={recommendedMaxRent} />
                    <ListingSafetyBadge placeId={listing.place_id} lat={listing.lat} lng={listing.lng} address={listing.address} compact />
                  </div>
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

                  <div className="flex items-center gap-2 mb-2">
                    <p className="text-sm text-muted-foreground">
                      {listing.estimated_rent ? (
                        <span className="font-medium text-foreground">{listing.estimated_rent} <span className="text-xs text-muted-foreground">(est.)</span></span>
                      ) : (
                        "Contact property for pricing"
                      )}
                    </p>
                    {rentNum && recommendedMaxRent && (
                      <span className="text-xs text-muted-foreground">• Budget: ${recommendedMaxRent.toLocaleString()}</span>
                    )}
                  </div>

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
                    <Button variant="outline" size="sm" onClick={() => handleApply(listing)} className="rounded-full flex-1">
                      <ClipboardList size={14} className="mr-1 shrink-0" /> Apply
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => planTour(listing)} className="rounded-full flex-1">
                      <Calendar size={14} className="mr-1 shrink-0" /> Tour
                    </Button>
                  </div>
                  {/* Mobile: 4-column grid */}
                  <div className="grid grid-cols-4 gap-2 md:hidden">
                    <Button variant="outline" size="sm" onClick={() => saveHome(listing)} className="rounded-xl h-auto py-2 px-1 flex flex-col items-center gap-1">
                      <Heart size={16} />
                      <span className="text-xs leading-tight">Save</span>
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => viewDetails(listing)} className="rounded-xl h-auto py-2 px-1 flex flex-col items-center gap-1">
                      <Eye size={16} />
                      <span className="text-xs leading-tight">Details</span>
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleApply(listing)} className="rounded-xl h-auto py-2 px-1 flex flex-col items-center gap-1">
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
            );
          })}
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
