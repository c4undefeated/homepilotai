import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import AdminLayout from "@/components/layout/AdminLayout";
import { Navigate } from "react-router-dom";
import {
  Search, MapPin, Star, Building, Mail, CheckCircle, XCircle,
  FileText, Plus, Trash2, GripVertical, ExternalLink, Loader2, LayoutGrid, Shield
} from "lucide-react";
import { Switch } from "@/components/ui/switch";

interface AdminListing {
  place_id: string;
  title: string;
  address: string;
  rating: number | null;
  total_ratings: number | null;
  phone: string | null;
  website: string | null;
  photos: string[];
  has_enrichment: boolean;
  has_verified_email: boolean;
  has_email: boolean;
  has_notes: boolean;
  has_floorplans: boolean;
}

interface Enrichment {
  id?: string;
  place_id: string;
  leasing_email: string;
  secondary_email: string;
  contact_name: string;
  contact_phone_override: string;
  contact_notes: string;
  verified_email: boolean;
  internal_tags: string[];
  safety_score: number | null;
  safety_label: string | null;
  safety_override: boolean;
  safety_override_value: number | null;
  application_url: string;
}

interface Floorplan {
  id?: string;
  place_id: string;
  label: string;
  beds: number | null;
  baths: number | null;
  sqft_min: number | null;
  sqft_max: number | null;
  rent_min: number | null;
  rent_max: number | null;
  url: string;
  is_all_floorplans: boolean;
  sort_order: number;
  is_active: boolean;
}

const emptyEnrichment = (placeId: string): Enrichment => ({
  place_id: placeId,
  leasing_email: "",
  secondary_email: "",
  contact_name: "",
  contact_phone_override: "",
  contact_notes: "",
  verified_email: false,
  internal_tags: [],
  safety_score: null,
  safety_label: null,
  safety_override: false,
  safety_override_value: null,
  application_url: "",
});

const emptyFloorplan = (placeId: string, sortOrder: number): Floorplan => ({
  place_id: placeId,
  label: "",
  beds: null,
  baths: null,
  sqft_min: null,
  sqft_max: null,
  rent_min: null,
  rent_max: null,
  url: "",
  is_all_floorplans: false,
  sort_order: sortOrder,
  is_active: true,
});

const AdminListings = () => {
  const { user } = useAuth();
  const { isAdmin, loading: roleLoading } = useUserRole();
  const { toast } = useToast();

  // Search state
  const [searchLocation, setSearchLocation] = useState("");
  const [radius, setRadius] = useState("10");
  const [listings, setListings] = useState<AdminListing[]>([]);
  const [searching, setSearching] = useState(false);

  // Detail panel state
  const [selectedListing, setSelectedListing] = useState<AdminListing | null>(null);
  const [enrichment, setEnrichment] = useState<Enrichment | null>(null);
  const [floorplans, setFloorplans] = useState<Floorplan[]>([]);
  const [saving, setSaving] = useState(false);
  const [tagInput, setTagInput] = useState("");

  if (roleLoading) return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 rounded-lg bg-gradient-primary animate-pulse" /></div>;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;

  const handleSearch = async () => {
    if (!searchLocation.trim()) return;
    setSearching(true);
    try {
      const { data, error } = await supabase.functions.invoke("admin-property-search", {
        body: { location: searchLocation, radius_miles: parseInt(radius) },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setListings(data?.listings || []);
      if (!data?.listings?.length) {
        toast({ title: "No results", description: "Try a different location or larger radius." });
      }
    } catch (e: any) {
      toast({ title: "Search failed", description: e.message, variant: "destructive" });
    } finally {
      setSearching(false);
    }
  };

  const openDetail = async (listing: AdminListing) => {
    setSelectedListing(listing);

    // Load enrichment
    const { data: enrichData } = await supabase
      .from("properties_enriched" as any)
      .select("*")
      .eq("place_id", listing.place_id)
      .maybeSingle();

    if (enrichData) {
      setEnrichment(enrichData as any);
    } else {
      setEnrichment(emptyEnrichment(listing.place_id));
    }

    // Load floorplans
    const { data: fpData } = await supabase
      .from("property_floorplans" as any)
      .select("*")
      .eq("place_id", listing.place_id)
      .order("sort_order", { ascending: true });

    setFloorplans((fpData as any[]) || []);
  };

  const saveEnrichment = async () => {
    if (!enrichment) return;
    setSaving(true);
    try {
      if (enrichment.id) {
        const { error } = await supabase
          .from("properties_enriched" as any)
          .update({
            leasing_email: enrichment.leasing_email || null,
            secondary_email: enrichment.secondary_email || null,
            contact_name: enrichment.contact_name || null,
            contact_phone_override: enrichment.contact_phone_override || null,
            contact_notes: enrichment.contact_notes || null,
            verified_email: enrichment.verified_email,
            internal_tags: enrichment.internal_tags,
            safety_override: enrichment.safety_override,
            safety_override_value: enrichment.safety_override ? enrichment.safety_override_value : null,
            application_url: enrichment.application_url || null,
          } as any)
          .eq("id", enrichment.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("properties_enriched" as any)
          .insert({
            place_id: enrichment.place_id,
            leasing_email: enrichment.leasing_email || null,
            secondary_email: enrichment.secondary_email || null,
            contact_name: enrichment.contact_name || null,
            contact_phone_override: enrichment.contact_phone_override || null,
            contact_notes: enrichment.contact_notes || null,
            verified_email: enrichment.verified_email,
            internal_tags: enrichment.internal_tags,
            safety_override: enrichment.safety_override,
            safety_override_value: enrichment.safety_override ? enrichment.safety_override_value : null,
            application_url: enrichment.application_url || null,
          } as any)
          .select()
          .single();
        if (error) throw error;
        if (data) setEnrichment(data as any);
      }
      toast({ title: "Enrichment saved!" });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const addFloorplan = () => {
    setFloorplans(prev => [...prev, emptyFloorplan(selectedListing!.place_id, prev.length)]);
  };

  const updateFloorplan = (index: number, updates: Partial<Floorplan>) => {
    setFloorplans(prev => prev.map((fp, i) => i === index ? { ...fp, ...updates } : fp));
  };

  const saveFloorplan = async (fp: Floorplan, index: number) => {
    try {
      if (fp.id) {
        const { error } = await supabase
          .from("property_floorplans" as any)
          .update({
            label: fp.label, url: fp.url, beds: fp.beds, baths: fp.baths,
            sqft_min: fp.sqft_min, sqft_max: fp.sqft_max,
            rent_min: fp.rent_min, rent_max: fp.rent_max,
            is_all_floorplans: fp.is_all_floorplans, sort_order: fp.sort_order,
            is_active: fp.is_active,
          } as any)
          .eq("id", fp.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("property_floorplans" as any)
          .insert({
            place_id: fp.place_id, label: fp.label, url: fp.url,
            beds: fp.beds, baths: fp.baths,
            sqft_min: fp.sqft_min, sqft_max: fp.sqft_max,
            rent_min: fp.rent_min, rent_max: fp.rent_max,
            is_all_floorplans: fp.is_all_floorplans, sort_order: fp.sort_order,
            is_active: fp.is_active,
          } as any)
          .select()
          .single();
        if (error) throw error;
        if (data) {
          setFloorplans(prev => prev.map((f, i) => i === index ? (data as any) : f));
        }
      }
      toast({ title: "Floorplan saved!" });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  const deleteFloorplan = async (fp: Floorplan, index: number) => {
    if (fp.id) {
      await supabase.from("property_floorplans" as any).delete().eq("id", fp.id);
    }
    setFloorplans(prev => prev.filter((_, i) => i !== index));
    toast({ title: "Floorplan removed" });
  };

  const addTag = () => {
    if (!tagInput.trim() || !enrichment) return;
    setEnrichment({ ...enrichment, internal_tags: [...enrichment.internal_tags, tagInput.trim()] });
    setTagInput("");
  };

  const removeTag = (tag: string) => {
    if (!enrichment) return;
    setEnrichment({ ...enrichment, internal_tags: enrichment.internal_tags.filter(t => t !== tag) });
  };

  return (
    <AdminLayout title="Listings Console" subtitle="Search and enrich property data">
      {/* Search Section */}
      <Card className="p-4 mb-6">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="ZIP code, city, or address..."
              value={searchLocation}
              onChange={e => setSearchLocation(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSearch()}
              className="pl-9"
            />
          </div>
          <Select value={radius} onValueChange={setRadius}>
            <SelectTrigger className="w-[130px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5 miles</SelectItem>
              <SelectItem value="10">10 miles</SelectItem>
              <SelectItem value="15">15 miles</SelectItem>
              <SelectItem value="25">25 miles</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={handleSearch} disabled={searching} className="bg-gradient-primary text-primary-foreground">
            {searching ? <Loader2 className="animate-spin mr-1" size={16} /> : <Search size={16} className="mr-1" />}
            Search
          </Button>
        </div>
      </Card>

      {/* Results List */}
      {listings.length > 0 && (
        <div className="space-y-3 mb-6">
          <p className="text-sm text-muted-foreground">{listings.length} properties found</p>
          {listings.map(listing => (
            <Card
              key={listing.place_id}
              className="p-4 cursor-pointer hover:shadow-card-hover transition-all"
              onClick={() => openDetail(listing)}
            >
              <div className="flex gap-3">
                {listing.photos?.[0] ? (
                  <img src={listing.photos[0]} alt="" className="w-16 h-16 rounded-md object-cover shrink-0" />
                ) : (
                  <div className="w-16 h-16 rounded-md bg-muted flex items-center justify-center shrink-0">
                    <Building size={24} className="text-muted-foreground/30" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display font-semibold text-foreground truncate">{listing.title}</h3>
                    {listing.rating && (
                      <span className="flex items-center gap-0.5 text-xs text-muted-foreground">
                        <Star size={12} className="text-yellow-500 fill-yellow-500" /> {listing.rating}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground truncate">{listing.address}</p>
                  <div className="flex gap-1.5 mt-1.5 flex-wrap">
                    {listing.has_verified_email && (
                      <Badge className="text-xs bg-green-500/10 text-green-600">
                        <CheckCircle size={10} className="mr-0.5" /> Verified Email
                      </Badge>
                    )}
                    {listing.has_email && !listing.has_verified_email && (
                      <Badge variant="secondary" className="text-xs">
                        <Mail size={10} className="mr-0.5" /> Has Email
                      </Badge>
                    )}
                    {!listing.has_email && (
                      <Badge variant="outline" className="text-xs text-destructive border-destructive/30">
                        <XCircle size={10} className="mr-0.5" /> Missing Email
                      </Badge>
                    )}
                    {listing.has_floorplans ? (
                      <Badge className="text-xs bg-primary/10 text-primary">
                        <LayoutGrid size={10} className="mr-0.5" /> Has Floorplans
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs text-muted-foreground">
                        No Floorplans
                      </Badge>
                    )}
                    {listing.has_notes && (
                      <Badge variant="secondary" className="text-xs">
                        <FileText size={10} className="mr-0.5" /> Notes
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {!searching && listings.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Building size={48} className="mx-auto mb-4 opacity-30" />
          <p>Search for properties by ZIP code or city to start enriching data</p>
        </div>
      )}

      {/* Property Detail Panel */}
      <Dialog open={!!selectedListing} onOpenChange={() => setSelectedListing(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building size={18} /> {selectedListing?.title}
            </DialogTitle>
          </DialogHeader>

          {selectedListing && enrichment && (
            <div className="space-y-6">
              {/* Google Data (Read-only) */}
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-2">Google Data (read-only)</h3>
                <div className="grid grid-cols-2 gap-2 text-sm bg-muted/50 rounded-lg p-3">
                  <div><span className="text-muted-foreground">Address:</span> {selectedListing.address}</div>
                  <div><span className="text-muted-foreground">Phone:</span> {selectedListing.phone || "—"}</div>
                  <div><span className="text-muted-foreground">Rating:</span> {selectedListing.rating || "—"} ({selectedListing.total_ratings || 0} reviews)</div>
                  <div>
                    <span className="text-muted-foreground">Website:</span>{" "}
                    {selectedListing.website ? (
                      <a href={selectedListing.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-0.5">
                        Visit <ExternalLink size={10} />
                      </a>
                    ) : "—"}
                  </div>
                  <div className="col-span-2 text-xs text-muted-foreground font-mono">place_id: {selectedListing.place_id}</div>
                </div>
                {selectedListing.photos.length > 0 && (
                  <div className="flex gap-2 mt-2 overflow-x-auto">
                    {selectedListing.photos.map((p, i) => (
                      <img key={i} src={p} alt="" className="w-20 h-14 rounded object-cover shrink-0" />
                    ))}
                  </div>
                )}
              </div>

              {/* Editable Enrichment Fields */}
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-2">Enrichment Data</h3>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground">Leasing Email</label>
                      <Input
                        value={enrichment.leasing_email}
                        onChange={e => setEnrichment({ ...enrichment, leasing_email: e.target.value })}
                        placeholder="leasing@property.com"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">Secondary Email</label>
                      <Input
                        value={enrichment.secondary_email}
                        onChange={e => setEnrichment({ ...enrichment, secondary_email: e.target.value })}
                        placeholder="backup@property.com"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">Contact Name</label>
                      <Input
                        value={enrichment.contact_name}
                        onChange={e => setEnrichment({ ...enrichment, contact_name: e.target.value })}
                        placeholder="John Smith"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground">Phone Override</label>
                      <Input
                        value={enrichment.contact_phone_override}
                        onChange={e => setEnrichment({ ...enrichment, contact_phone_override: e.target.value })}
                        placeholder="(555) 123-4567"
                        className="mt-1"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Application URL</label>
                    <Input
                      value={enrichment.application_url}
                      onChange={e => setEnrichment({ ...enrichment, application_url: e.target.value })}
                      placeholder="https://property.com/apply"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Contact Notes</label>
                    <Textarea
                      value={enrichment.contact_notes}
                      onChange={e => setEnrichment({ ...enrichment, contact_notes: e.target.value })}
                      placeholder="Internal notes about this property..."
                      className="mt-1"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <Checkbox
                      checked={enrichment.verified_email}
                      onCheckedChange={c => setEnrichment({ ...enrichment, verified_email: !!c })}
                    />
                    Verified email
                  </label>

                  {/* Tags */}
                  <div>
                    <label className="text-xs text-muted-foreground">Internal Tags</label>
                    <div className="flex gap-1 flex-wrap mt-1 mb-2">
                      {enrichment.internal_tags.map(tag => (
                        <Badge key={tag} variant="secondary" className="text-xs cursor-pointer" onClick={() => removeTag(tag)}>
                          {tag} ×
                        </Badge>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        value={tagInput}
                        onChange={e => setTagInput(e.target.value)}
                        placeholder="Add tag..."
                        className="flex-1"
                        onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addTag())}
                      />
                      <Button size="sm" variant="outline" onClick={addTag}>Add</Button>
                    </div>
                  </div>

                  <Button onClick={saveEnrichment} disabled={saving} className="w-full bg-gradient-primary text-primary-foreground">
                    {saving ? <Loader2 className="animate-spin mr-1" size={16} /> : null}
                    Save Enrichment
                  </Button>
                </div>
              </div>

              {/* Safety Score Override */}
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-1.5">
                  <Shield size={14} /> Safety Score
                </h3>
                <div className="bg-muted/50 rounded-lg p-3 space-y-3">
                  {enrichment.safety_score != null && (
                    <div className="text-sm">
                      <span className="text-muted-foreground">Calculated Score: </span>
                      <span className="font-semibold text-foreground">{enrichment.safety_score}</span>
                      {enrichment.safety_label && (
                        <span className="text-muted-foreground"> — {enrichment.safety_label}</span>
                      )}
                    </div>
                  )}
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={enrichment.safety_override}
                      onCheckedChange={c => setEnrichment({ ...enrichment, safety_override: c })}
                    />
                    <span className="text-sm text-foreground">Override Safety Score</span>
                  </div>
                  {enrichment.safety_override && (
                    <div>
                      <label className="text-xs text-muted-foreground">Override Value (0–10)</label>
                      <Input
                        type="number"
                        min={0}
                        max={10}
                        step={0.1}
                        value={enrichment.safety_override_value ?? ""}
                        onChange={e => setEnrichment({
                          ...enrichment,
                          safety_override_value: e.target.value ? parseFloat(e.target.value) : null,
                        })}
                        className="mt-1 w-32"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Floorplans Manager */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-foreground">Floorplans</h3>
                  <Button size="sm" variant="outline" onClick={addFloorplan}>
                    <Plus size={14} className="mr-1" /> Add Floorplan
                  </Button>
                </div>
                {floorplans.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">No floorplans yet</p>
                )}
                <div className="space-y-3">
                  {floorplans.map((fp, i) => (
                    <Card key={fp.id || `new-${i}`} className="p-3">
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <Input
                            value={fp.label}
                            onChange={e => updateFloorplan(i, { label: e.target.value })}
                            placeholder="e.g. 1 bed / 1 bath"
                            className="flex-1"
                          />
                          <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteFloorplan(fp, i)}>
                            <Trash2 size={14} />
                          </Button>
                        </div>
                        <Input
                          value={fp.url}
                          onChange={e => updateFloorplan(i, { url: e.target.value })}
                          placeholder="https://property.com/floorplans/..."
                        />
                        <div className="grid grid-cols-4 gap-2">
                          <div>
                            <label className="text-xs text-muted-foreground">Beds</label>
                            <Input type="number" value={fp.beds ?? ""} onChange={e => updateFloorplan(i, { beds: e.target.value ? parseInt(e.target.value) : null })} />
                          </div>
                          <div>
                            <label className="text-xs text-muted-foreground">Baths</label>
                            <Input type="number" step="0.5" value={fp.baths ?? ""} onChange={e => updateFloorplan(i, { baths: e.target.value ? parseFloat(e.target.value) : null })} />
                          </div>
                          <div>
                            <label className="text-xs text-muted-foreground">Sqft Min</label>
                            <Input type="number" value={fp.sqft_min ?? ""} onChange={e => updateFloorplan(i, { sqft_min: e.target.value ? parseInt(e.target.value) : null })} />
                          </div>
                          <div>
                            <label className="text-xs text-muted-foreground">Sqft Max</label>
                            <Input type="number" value={fp.sqft_max ?? ""} onChange={e => updateFloorplan(i, { sqft_max: e.target.value ? parseInt(e.target.value) : null })} />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-xs text-muted-foreground">Rent Min ($)</label>
                            <Input type="number" value={fp.rent_min ?? ""} onChange={e => updateFloorplan(i, { rent_min: e.target.value ? parseInt(e.target.value) : null })} />
                          </div>
                          <div>
                            <label className="text-xs text-muted-foreground">Rent Max ($)</label>
                            <Input type="number" value={fp.rent_max ?? ""} onChange={e => updateFloorplan(i, { rent_max: e.target.value ? parseInt(e.target.value) : null })} />
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <label className="flex items-center gap-2 text-xs cursor-pointer">
                            <Checkbox
                              checked={fp.is_all_floorplans}
                              onCheckedChange={c => updateFloorplan(i, { is_all_floorplans: !!c })}
                            />
                            "See all" link
                          </label>
                          <label className="flex items-center gap-2 text-xs cursor-pointer">
                            <Checkbox
                              checked={fp.is_active}
                              onCheckedChange={c => updateFloorplan(i, { is_active: !!c })}
                            />
                            Active
                          </label>
                          <div className="flex-1" />
                          <Button size="sm" onClick={() => saveFloorplan(fp, i)} disabled={!fp.label || !fp.url}>
                            Save
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminListings;
