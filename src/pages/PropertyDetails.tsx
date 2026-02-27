import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useContactLimit } from "@/hooks/useContactLimit";
import { useSafetyScore } from "@/hooks/useSafetyScore";
import { getScoreStyle } from "@/components/SafetyScoreBadge";
import ProGateModal from "@/components/ProGateModal";
import ContactPropertyModal from "@/components/property/ContactPropertyModal";
import ContactFeedbackModal from "@/components/property/ContactFeedbackModal";
import { Heart, MapPin, ArrowLeft, Star, Building, Mail, ExternalLink, Phone, Globe, Clock, Shield, ChevronDown, ClipboardList, Copy, Download, UserCheck } from "lucide-react";
import AppShell from "@/components/layout/AppShell";
import FloorplansButton from "@/components/property/FloorplansButton";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useRentalProfile } from "@/hooks/useRentalProfile";
import { generatePacketText } from "@/components/ApplicationPacketDialog";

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

const PropertyDetails = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { canContact } = useContactLimit();
  const [showProModal, setShowProModal] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [propertyEmail, setPropertyEmail] = useState<string | undefined>();
  const [activePhoto, setActivePhoto] = useState(0);
  const listing = location.state?.listing as Listing | undefined;

  const { profile, hasProfile } = useRentalProfile();
  const { safety_score, safety_label, loading: safetyLoading } = useSafetyScore(
    listing?.place_id,
    listing?.lat,
    listing?.lng,
    listing?.address
  );

  useEffect(() => {
    if (!listing) return;
    const lookup = async () => {
      const { data: enriched } = await supabase
        .from("properties_enriched" as any)
        .select("leasing_email, verified_email")
        .eq("place_id", listing.place_id)
        .maybeSingle();
      if (enriched && (enriched as any).leasing_email) {
        setPropertyEmail((enriched as any).leasing_email);
        return;
      }
      const { data } = await supabase
        .from("property_contacts")
        .select("contact_email")
        .or(`place_id.eq.${listing.place_id},property_name.eq.${listing.title}`)
        .eq("verified", true)
        .limit(1)
        .maybeSingle();
      if (data && (data as any).contact_email) {
        setPropertyEmail((data as any).contact_email);
      }
    };
    lookup();
  }, [listing]);

  if (!listing) {
    return (
      <AppShell>
        <div className="text-center py-16">
          <p className="text-muted-foreground">No property data. Go back and select a property.</p>
          <Button variant="outline" onClick={() => navigate(-1)} className="mt-4">Go Back</Button>
        </div>
      </AppShell>
    );
  }

  const saveHome = async () => {
    if (!user) return;
    const { error } = await supabase.from("saved_homes").insert({
      user_id: user.id,
      title: listing.title,
      address: listing.address,
      image_url: listing.photos?.[0] || null,
      listing_url: listing.google_maps_url,
      notes: listing.place_id,
    });
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    else toast({ title: "Saved!", description: `${listing.title} added to favorites` });
  };

  const handleContact = () => {
    if (!canContact) {
      setShowProModal(true);
      return;
    }
    setShowContact(true);
  };

  const handleContactClose = (open: boolean) => {
    setShowContact(open);
    if (!open) {
      setTimeout(() => setShowFeedback(true), 1500);
    }
  };

  const photos = listing.photos || [];
  const scoreStyle = safety_score != null ? getScoreStyle(safety_score) : null;

  return (
    <AppShell>
      <ProGateModal open={showProModal} onOpenChange={setShowProModal} />
      <ContactPropertyModal
        open={showContact}
        onOpenChange={handleContactClose}
        propertyName={listing.title}
        propertyAddress={listing.address}
        propertyEmail={propertyEmail}
      />
      <ContactFeedbackModal
        open={showFeedback}
        onOpenChange={setShowFeedback}
        propertyName={listing.title}
        propertyAddress={listing.address}
      />

      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-muted-foreground hover:text-foreground mb-4 text-sm">
        <ArrowLeft size={16} /> Back to results
      </button>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-display font-bold text-foreground">{listing.title}</h1>
        <p className="text-muted-foreground flex items-center gap-1 mt-1">
          <MapPin size={14} /> {listing.address}
        </p>
        <div className="flex items-center gap-4 mt-2">
          {listing.rating && (
            <span className="flex items-center gap-1 text-sm">
              <Star size={14} className="text-yellow-500 fill-yellow-500" />
              {listing.rating}
              {listing.total_ratings && (
                <span className="text-muted-foreground">({listing.total_ratings} reviews)</span>
              )}
            </span>
          )}
          <a
            href={listing.google_maps_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary text-sm flex items-center gap-1 hover:underline"
          >
            <ExternalLink size={12} /> View on Google Maps
          </a>
        </div>
        <p className="text-lg text-muted-foreground mt-2">
          {listing.estimated_rent ? (
            <span className="font-semibold text-foreground">{listing.estimated_rent} <span className="text-sm text-muted-foreground">(estimated)</span></span>
          ) : (
            "Contact property for pricing"
          )}
        </p>
      </div>

      {/* Photo Gallery */}
      <Card className="p-0 mb-6 overflow-hidden">
        {photos.length > 0 ? (
          <>
            <div className="h-64 relative">
              <img
                src={photos[activePhoto]}
                alt={`${listing.title} photo ${activePhoto + 1}`}
                className="w-full h-full object-cover"
              />
              {photos.length > 1 && (
                <div className="absolute bottom-2 right-2">
                  <Badge variant="secondary" className="bg-background/80 backdrop-blur-sm">
                    {activePhoto + 1} / {photos.length}
                  </Badge>
                </div>
              )}
            </div>
            {photos.length > 1 && (
              <div className="flex gap-1 p-2 overflow-x-auto">
                {photos.map((photo, i) => (
                  <button
                    key={i}
                    onClick={() => setActivePhoto(i)}
                    className={`shrink-0 w-16 h-12 rounded-md overflow-hidden border-2 transition-colors ${
                      i === activePhoto ? "border-primary" : "border-transparent"
                    }`}
                  >
                    <img src={photo} alt="" className="w-full h-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="h-48 flex items-center justify-center bg-muted">
            <Building size={48} className="text-muted-foreground/30" />
          </div>
        )}
      </Card>

      {/* Safety Score Section */}
      <Card className="p-5 mb-4">
        <h2 className="font-display font-semibold text-foreground mb-3 flex items-center gap-2">
          <Shield size={18} /> Safety Score
        </h2>
        {safetyLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Shield size={14} className="animate-pulse" /> Calculating safety score…
          </div>
        ) : safety_score != null && scoreStyle ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-3xl font-bold text-foreground">{safety_score.toFixed(1)}</span>
              <span className="text-lg text-muted-foreground">/ 10</span>
              <Badge className={scoreStyle.className}>{scoreStyle.label}</Badge>
            </div>
            <Collapsible>
              <CollapsibleTrigger className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
                <ChevronDown size={14} /> How this score is calculated
              </CollapsibleTrigger>
              <CollapsibleContent>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                  This score is based on local crime trends, population density, walkability indicators, and neighborhood livability data. Scores are updated periodically and may not reflect very recent changes.
                </p>
              </CollapsibleContent>
            </Collapsible>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Safety score not available for this location.</p>
        )}
      </Card>

      {/* Property Info */}
      <Card className="p-5 mb-4">
        <h2 className="font-display font-semibold text-foreground mb-3">Property Details</h2>
        <div className="space-y-2 text-sm text-muted-foreground">
          {listing.phone && (
            <p className="flex items-center gap-2">
              <Phone size={14} className="text-foreground" />
              <a href={`tel:${listing.phone}`} className="hover:text-foreground">{listing.phone}</a>
            </p>
          )}
          {listing.website && (
            <p className="flex items-center gap-2">
              <Globe size={14} className="text-foreground" />
              <a href={listing.website} target="_blank" rel="noopener noreferrer" className="hover:text-foreground truncate">
                Visit Website
              </a>
            </p>
          )}
          {listing.opening_hours && (
            <div className="flex items-start gap-2">
              <Clock size={14} className="text-foreground mt-0.5 shrink-0" />
              <div>
                {listing.opening_hours.map((h, i) => (
                  <p key={i} className="text-xs">{h}</p>
                ))}
              </div>
            </div>
          )}
        </div>
      </Card>

      {!propertyEmail && (
        <Card className="p-4 mb-4 border-dashed">
          <p className="text-sm text-muted-foreground">
            📧 Property email not available yet — you can still send this inquiry and paste the property email if you have it.
          </p>
        </Card>
      )}

      {/* Application Packet */}
      {hasProfile && profile ? (
        <Card className="p-5 mb-4">
          <h2 className="font-display font-semibold text-foreground mb-3 flex items-center gap-2">
            <ClipboardList size={18} /> Application Packet
          </h2>
          <p className="text-sm text-muted-foreground mb-3">
            Your rental profile is ready. Copy your info or download your packet to paste into this portal.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 gap-2"
              onClick={async () => {
                const text = generatePacketText(profile, listing.title);
                await navigator.clipboard.writeText(text);
                toast({ title: "Copied!", description: "Application info copied to clipboard" });
              }}
            >
              <Copy size={14} /> Copy Application Info
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1 gap-2"
              onClick={() => {
                const text = generatePacketText(profile, listing.title);
                const slug = listing.title.replace(/[^a-z0-9]/gi, "_").toLowerCase();
                const blob = new Blob([text], { type: "text/plain" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `rental-application-${slug}.txt`;
                a.click();
                URL.revokeObjectURL(url);
                toast({ title: "Downloaded!", description: "Application packet saved." });
              }}
            >
              <Download size={14} /> Download Packet
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="p-4 mb-4 border-dashed border-primary/20 bg-primary/5">
          <div className="flex items-center gap-3">
            <UserCheck size={18} className="text-primary shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground">Speed up your application</p>
              <p className="text-xs text-muted-foreground">Create a rental profile to copy &amp; paste your info into any portal instantly.</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="shrink-0 text-xs"
              onClick={() => navigate("/rental-profile", { state: { returnTo: "/property-details" } })}
            >
              Set Up
            </Button>
          </div>
        </Card>
      )}

      {/* Sticky Actions */}
      <div className="sticky bottom-16 md:bottom-0 bg-background/90 backdrop-blur-lg border-t border-border p-4 -mx-6 mt-4">
        <div className="flex gap-2 max-w-4xl mx-auto flex-wrap">
          <Button onClick={saveHome} variant="outline" className="flex-1 rounded-full">
            <Heart size={16} className="mr-1" /> Save
          </Button>
          <FloorplansButton placeId={listing.place_id} />
          <Button onClick={handleContact} className="flex-[2] rounded-full bg-gradient-primary text-primary-foreground">
            <Mail size={16} className="mr-1" /> Contact Property
          </Button>
        </div>
      </div>
    </AppShell>
  );
};

export default PropertyDetails;
