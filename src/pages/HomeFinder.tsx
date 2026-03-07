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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useSubscription } from "@/hooks/useSubscription";
import { useIsMobile } from "@/hooks/use-mobile";
import ProGateModal from "@/components/ProGateModal";
import AffordabilityBadge, { getAffordabilityLevel } from "@/components/AffordabilityBadge";
import InAppBrowserModal from "@/components/InAppBrowserModal";
import TourRequestModal from "@/components/property/TourRequestModal";
import { Search, Heart, MapPin, Sparkles, Loader2, Eye, ClipboardList, Calendar, Star, ExternalLink, Building, Calculator, Pencil, Bell } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import ListingSafetyBadge from "@/components/ListingSafetyBadge";
import ApplicationPacketDialog from "@/components/ApplicationPacketDialog";
import ApplyIntentModal from "@/components/ApplyIntentModal";
import RentalProfileQuickMode from "@/components/RentalProfileQuickMode";
import InstantApplicationKit from "@/components/InstantApplicationKit";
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

// Stable per-listing jitter from place_id characters
const placeIdJitter = (placeId: string): number =>
  (Array.from(placeId).reduce((acc, c) => acc + c.charCodeAt(0), 0) % 100) / 100;

interface EnrichmentEntry {
  application_url: string | null;
  leasing_email: string | null;
}

const HomeFinder = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { isPro } = useSubscription();
  const isMobile = useIsMobile();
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
  // Total results the backend found (may exceed initial visible 20)
  const [totalFound, setTotalFound] = useState<number>(0);
  const [packetDialogOpen, setPacketDialogOpen] = useState(false);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const { profile, hasProfile } = useRentalProfile();

  // Apply flow state
  const [applyIntentOpen, setApplyIntentOpen] = useState(false);
  const [quickModeOpen, setQuickModeOpen] = useState(false);
  const [applyTargetListing, setApplyTargetListing] = useState<Listing | null>(null);
  const [applyTargetUrl, setApplyTargetUrl] = useState<string>("");

  // Instant Application Kit state
  const [kitVisible, setKitVisible] = useState(false);
  const [kitListingName, setKitListingName] = useState<string>("");

  // Search controls
  const [radiusMiles, setRadiusMiles] = useState<number>(20);
  const [visibleCount, setVisibleCount] = useState(20);
  const lastSearchTimeRef = useRef<number>(0);

  // Enrichment data (application_url + leasing_email per place_id)
  const [enrichmentMap, setEnrichmentMap] = useState<Record<string, EnrichmentEntry>>({});

  // InAppBrowser state (Part C)
  const [inAppBrowserOpen, setInAppBrowserOpen] = useState(false);
  const [inAppBrowserUrl, setInAppBrowserUrl] = useState("");

  // Tour modal state (Part B)
  const [tourModalOpen, setTourModalOpen] = useState(false);
  const [tourListing, setTourListing] = useState<Listing | null>(null);

  // Track whether results were restored
  const restoredRef = useRef(false);

  // ── On mount: restore previous search + re-fetch enrichment ─────────────
  useEffect(() => {
    const saved = searchState.load();
    if (saved && saved.results.length > 0 && !restoredRef.current) {
      restoredRef.current = true;
      setQuery(saved.query);
      setListings(saved.results);
      setTotalFound(saved.results.length);
      // Re-fetch enrichment so application_url is available after back-navigation
      fetchEnrichmentMap(saved.results.map(r => r.place_id));
      requestAnimationFrame(() => {
        window.scrollTo({ top: saved.scrollY, behavior: "instant" as ScrollBehavior });
      });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── On mount: restore IAK + prune stale dismiss flags ───────────────────
  useEffect(() => {
    const saved = sessionStorage.getItem("iak_active");
    if (saved) {
      setKitListingName(saved);
      setKitVisible(true);
    }
    // Prune applyFlowDismissed if older than 10 minutes
    try {
      const raw = sessionStorage.getItem("applyFlowDismissed");
      if (raw) {
        const { dismissedAt } = JSON.parse(raw);
        if (Date.now() - dismissedAt > 10 * 60 * 1000) {
          sessionStorage.removeItem("applyFlowDismissed");
        }
      }
    } catch { /* ignore */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── On app resume (PWA/mobile switch): clear modals + dismiss flag ───────
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        // Close any open apply modals — user returned from external site
        setApplyIntentOpen(false);
        setQuickModeOpen(false);
        // Clear the dismiss flag now that we've handled the return
        try { sessionStorage.removeItem("applyFlowDismissed"); } catch { /* ignore */ }
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Load user's budget ────────────────────────────────────────────────────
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

  // ── autoSearch trigger ────────────────────────────────────────────────────
  useEffect(() => {
    const state = location.state as any;

    // Legacy: autoSearch string from other parts of the app
    if (state?.autoSearch && typeof state.autoSearch === "string") {
      setQuery(state.autoSearch);
      window.history.replaceState({}, document.title);
      handleSearchWithQuery(state.autoSearch);
      return;
    }

    // Run Search: re-run a saved search with its stored parameters
    if (state?.runSavedSearch) {
      const params = state.runSavedSearch;
      // Prefer structured query from search_params, fall back to raw search_query
      const q: string = params.search_params?.query || params.search_query || "";
      const radius: number = params.search_params?.radius_miles ?? 20;
      window.history.replaceState({}, document.title);
      if (q) {
        setQuery(q);
        setRadiusMiles(radius);
        handleSearchWithQuery(q);
      }
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Batch-fetch enrichment for returned place_ids ─────────────────────────
  const fetchEnrichmentMap = async (placeIds: string[]) => {
    if (!placeIds.length) return;
    const { data } = await supabase
      .from("properties_enriched" as any)
      .select("place_id, application_url, leasing_email")
      .in("place_id", placeIds);
    if (data) {
      const map: Record<string, EnrichmentEntry> = {};
      (data as any[]).forEach(row => {
        map[row.place_id] = {
          application_url: row.application_url || null,
          leasing_email: row.leasing_email || null,
        };
      });
      setEnrichmentMap(map);
    }
  };

  // ── Enrich a short query with profile preferences ─────────────────────────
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

  // ── Core search ───────────────────────────────────────────────────────────
  const handleSearchWithQuery = async (searchQuery: string) => {
    const throttleMs = isPro ? 3000 : 8000;
    const timeSinceLast = Date.now() - lastSearchTimeRef.current;
    if (lastSearchTimeRef.current > 0 && timeSinceLast < throttleMs) {
      const waitSec = Math.ceil((throttleMs - timeSinceLast) / 1000);
      toast({ title: "Please wait", description: `Search again in ${waitSec}s.` });
      return;
    }
    lastSearchTimeRef.current = Date.now();
    setLoading(true);
    setVisibleCount(20);
    setTotalFound(0);
    setEnrichmentMap({});
    try {
      const result = await searchService.search(searchQuery, { radius_miles: radiusMiles });
      const results = result.listings || [];
      setListings(results);
      setTotalFound(result.total_found ?? results.length);
      searchState.save(searchQuery, results, 0);
      if (!results.length) {
        toast({ title: "No results", description: "Try a different city or broader search." });
      } else {
        // Fetch enrichment for all returned results (backend may return up to 40)
        fetchEnrichmentMap(results.map(r => r.place_id));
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

  // ── Save search alert ─────────────────────────────────────────────────────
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

      const lifestyleTags: string[] = profileData?.lifestyle_preferences ?? [];

      const { error } = await saveSearch({
        search_query: query,
        city,
        state,
        max_budget: maxBudget,
        bedrooms,
        pet_friendly: petFriendly,
        commute_address: null,
        alert_frequency: isPro ? "instant" : "weekly",
        search_params: {
          query,
          city,
          state,
          radius_miles: radiusMiles,
          budget: maxBudget,
          beds: bedrooms,
          baths: null,
          lifestyle_tags: lifestyleTags,
          sort_mode: "best_match",
        },
      });

      if (error) toast({ title: "Error saving search", description: error, variant: "destructive" });
      else toast({ title: "Search saved!", description: "We'll notify you when new homes match." });
    } catch (e: any) {
      toast({ title: "Error", description: e?.message || "Something went wrong", variant: "destructive" });
    } finally {
      setSavingSearch(false);
    }
  };

  // ── Navigation ────────────────────────────────────────────────────────────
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

  // ── Pipeline + activity log (fire-and-forget) ─────────────────────────────
  const logApplyClick = async (listing: Listing, applicationUrl: string | null) => {
    if (!user) return;
    const statusOrder = [
      "saved", "contacted", "tour_requested", "tour_scheduled",
      "applied", "approved", "rejected", "signed_lease",
    ];
    const applyingIdx = statusOrder.indexOf("applied");

    // Pipeline tracking
    try {
      const { data: existing } = await supabase
        .from("applications")
        .select("id, status")
        .eq("user_id", user.id)
        .eq("home_title", listing.title)
        .maybeSingle();

      if (!existing) {
        await supabase.from("applications").insert({
          user_id: user.id,
          home_title: listing.title,
          address: listing.address,
          status: "applied" as any,
          notes: "Apply clicked",
        });
      } else {
        const currentIdx = statusOrder.indexOf((existing as any).status as string);
        if (currentIdx < applyingIdx) {
          await supabase
            .from("applications")
            .update({ status: "applied" as any })
            .eq("id", existing.id);
        }
      }
    } catch {
      // Never block user
    }

    // Activity log
    try {
      await (supabase as any).from("inquiries").insert({
        user_id: user.id,
        property_name: listing.title,
        property_address: listing.address,
        inquiry_type: "apply_clicked",
        message_content: `place_id:${listing.place_id}`,
        contact_email_used: applicationUrl || "",
      });
    } catch {
      // Never block user
    }
  };

  // ── Open application URL (desktop: new tab, mobile: same tab) ────────────
  const openApplicationUrl = (url: string, listing: Listing) => {
    // Mark this listing's apply flow as dismissed so returning users aren't trapped
    try {
      sessionStorage.setItem("applyFlowDismissed", JSON.stringify({
        dismissedAt: Date.now(),
        dismissedListingId: listing.place_id,
      }));
    } catch { /* ignore */ }

    if (isMobile) {
      sessionStorage.setItem("iak_active", listing.title);
      setKitListingName(listing.title);
      setKitVisible(true);
      window.location.href = url;
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
      setKitListingName(listing.title);
      setKitVisible(true);
    }
  };

  // ── Apply (Part A) ────────────────────────────────────────────────────────
  const handleApply = async (listing: Listing) => {
    if (!isPro) { setShowProModal(true); return; }

    const enrichment = enrichmentMap[listing.place_id];
    const applicationUrl = enrichment?.application_url || null;

    // Log pipeline + activity immediately (fire-and-forget, never blocks)
    logApplyClick(listing, applicationUrl);

    // Always show intent modal. applyTargetUrl="" signals no external URL.
    // This prevents stale URL from a previous listing bleeding into this one.
    setApplyTargetListing(listing);
    setApplyTargetUrl(applicationUrl ?? "");
    setApplyIntentOpen(true);
  };

  // ── Apply Intent: "Skip & Continue" ───────────────────────────────────────
  const handleApplySkip = () => {
    setApplyIntentOpen(false);
    if (applyTargetListing && applyTargetUrl) {
      openApplicationUrl(applyTargetUrl, applyTargetListing);
    }
  };

  // ── Apply Intent: "Use My Rental Profile" ────────────────────────────────
  const handleApplyUseProfile = () => {
    setApplyIntentOpen(false);
    setQuickModeOpen(true);
  };

  // ── Quick Mode: "Continue to Application" ────────────────────────────────
  const handleQuickModeContinue = () => {
    setQuickModeOpen(false);
    if (!applyTargetListing) return;

    if (applyTargetUrl) {
      // Has external URL — open it + show IAK
      openApplicationUrl(applyTargetUrl, applyTargetListing);
    } else {
      // No external URL — fall back to in-app behavior
      if (!hasProfile) {
        searchState.saveScroll(window.scrollY);
        navigate("/rental-profile", { state: { returnTo: "/home-finder" } });
      } else {
        setSelectedListing(applyTargetListing);
        setPacketDialogOpen(true);
      }
    }
  };

  // ── Quick Mode: "Skip & Continue" ────────────────────────────────────────
  const handleQuickModeSkip = () => {
    setQuickModeOpen(false);
    // Skip only makes sense when there is an external URL (button is disabled otherwise)
    if (applyTargetListing && applyTargetUrl) {
      openApplicationUrl(applyTargetUrl, applyTargetListing);
    }
  };

  // ── Tour (Part B) ─────────────────────────────────────────────────────────
  const planTour = (listing: Listing) => {
    if (!isPro) { setShowProModal(true); return; }
    setTourListing(listing);
    setTourModalOpen(true);
  };

  // ── Blended sort + filter ─────────────────────────────────────────────────
  const blendedScore = (listing: Listing): number => {
    const ratingScore = listing.rating ? listing.rating / 5 : 0.5;
    const aiScore = listing.match_score ? listing.match_score / 100 : 0.5;
    const rentNum = parseRentToNumber(listing.estimated_rent);
    let budgetScore = 0.5;
    if (rentNum && recommendedMaxRent) {
      budgetScore = rentNum <= recommendedMaxRent
        ? 1
        : Math.max(0, 1 - (rentNum - recommendedMaxRent) / recommendedMaxRent);
    }
    const jitter = placeIdJitter(listing.place_id);
    return aiScore * 0.35 + ratingScore * 0.3 + budgetScore * 0.25 + jitter * 0.1;
  };

  const sortedListings = [...listings].sort((a, b) => blendedScore(b) - blendedScore(a));

  const filteredListings = sortedListings.filter(listing => {
    if (!filterAffordableOnly && !filterAffordableStretch) return true;
    const price = parseRentToNumber(listing.estimated_rent);
    const level = getAffordabilityLevel(price, recommendedMaxRent);
    if (filterAffordableOnly) return level === "affordable";
    if (filterAffordableStretch) return level === "affordable" || level === "stretch";
    return true;
  });

  const visibleListings = filteredListings.slice(0, visibleCount);
  const hasMore = visibleCount < filteredListings.length;

  return (
    <AppShell>
      <ProGateModal open={showProModal} onOpenChange={setShowProModal} />

      {/* Apply Intent Modal ("Apply in minutes") */}
      <ApplyIntentModal
        open={applyIntentOpen}
        onOpenChange={setApplyIntentOpen}
        hasApplicationUrl={!!applyTargetUrl}
        onUseProfile={handleApplyUseProfile}
        onSkip={handleApplySkip}
      />

      {/* Rental Profile Quick Mode overlay */}
      <RentalProfileQuickMode
        open={quickModeOpen}
        onOpenChange={setQuickModeOpen}
        profile={profile}
        onContinue={handleQuickModeContinue}
        onSkip={handleQuickModeSkip}
        onEditSection={() => {
          setQuickModeOpen(false);
          searchState.saveScroll(window.scrollY);
          navigate("/rental-profile", { state: { returnTo: "/home-finder" } });
        }}
      />

      {/* Instant Application Kit (floating panel / mobile drawer) */}
      {kitVisible && profile && (
        <InstantApplicationKit
          visible={kitVisible}
          profile={profile}
          listingName={kitListingName}
          defaultMinimized={!!(typeof window !== "undefined" && sessionStorage.getItem("iak_active"))}
          onDismiss={() => {
            setKitVisible(false);
            sessionStorage.removeItem("iak_active");
          }}
        />
      )}

      {selectedListing && profile && (
        <ApplicationPacketDialog
          open={packetDialogOpen}
          onOpenChange={setPacketDialogOpen}
          profile={profile}
          propertyName={selectedListing.title}
          onAddToApplications={async () => {
            if (!user) return;
            const { data: existing } = await supabase
              .from("applications")
              .select("id")
              .eq("user_id", user.id)
              .eq("home_title", selectedListing.title)
              .maybeSingle();
            if (!existing) {
              const { error } = await supabase.from("applications").insert({
                user_id: user.id, home_title: selectedListing.title, address: selectedListing.address,
              });
              if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
              else toast({ title: "Added!", description: "Property added to applications" });
            }
          }}
        />
      )}

      <InAppBrowserModal
        open={inAppBrowserOpen}
        onOpenChange={setInAppBrowserOpen}
        url={inAppBrowserUrl}
        label="Property Application"
      />

      {tourListing && (
        <TourRequestModal
          open={tourModalOpen}
          onOpenChange={setTourModalOpen}
          propertyName={tourListing.title}
          propertyAddress={tourListing.address}
          leasingEmail={enrichmentMap[tourListing.place_id]?.leasing_email}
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

      {/* Search row */}
      <div className="flex gap-2 mb-4">
        <Input
          placeholder='e.g. "2 bed under $1500 near Raleigh, pet friendly"'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          className="flex-1"
        />
        <Select value={String(radiusMiles)} onValueChange={v => setRadiusMiles(Number(v))}>
          <SelectTrigger className="w-[100px] shrink-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="10">10 mi</SelectItem>
            <SelectItem value="20">20 mi</SelectItem>
            <SelectItem value="30">30 mi</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={handleSearch} disabled={loading} className="bg-gradient-primary text-primary-foreground shrink-0">
          {loading ? <Loader2 className="animate-spin" size={18} /> : <Search size={18} />}
        </Button>
      </div>

      {/* Save Search button */}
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

      {/* Results count */}
      {!loading && filteredListings.length > 0 && (
        <p className="text-xs text-muted-foreground mb-3">
          Showing {visibleListings.length} of {filteredListings.length} results
        </p>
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
          {visibleListings.map((listing) => {
            const rentNum = parseRentToNumber(listing.estimated_rent);
            const enrichment = enrichmentMap[listing.place_id];
            const hasApplicationUrl = !!enrichment?.application_url;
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
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleApply(listing)}
                      className="rounded-full flex-1 flex-col h-auto py-1.5 gap-0"
                    >
                      <span className="flex items-center gap-1">
                        <ClipboardList size={14} className="shrink-0" /> Apply
                      </span>
                      {hasApplicationUrl && (
                        <span className="text-[10px] text-muted-foreground leading-none">Official site</span>
                      )}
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

      {/* Load More / End of results */}
      {!loading && filteredListings.length > 0 && (
        <div className="mt-6 text-center">
          {hasMore ? (
            <Button
              variant="outline"
              onClick={() => setVisibleCount(c => Math.min(c + 10, filteredListings.length))}
            >
              Load More ({filteredListings.length - visibleCount} remaining)
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground">
              {totalFound > 0
                ? `Showing all ${filteredListings.length} results in this area.`
                : "You've reached the end of this area."}
            </p>
          )}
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
