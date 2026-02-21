import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useSubscription } from "@/hooks/useSubscription";
import ProGateModal from "@/components/ProGateModal";
import CheckAvailabilityModal from "@/components/property/CheckAvailabilityModal";
import ScheduleTourModal from "@/components/property/ScheduleTourModal";
import AskQuestionModal from "@/components/property/AskQuestionModal";
import ContactFeedbackModal from "@/components/property/ContactFeedbackModal";
import { Heart, MapPin, Bed, Bath, Ruler, ArrowLeft, Star, Shield, Car, TreePine, Building, Mail, Calendar, MessageSquare } from "lucide-react";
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

const ScoreBar = ({ label, score, icon }: { label: string; score: number; icon: React.ReactNode }) => {
  const color = score >= 8 ? "bg-accent" : score >= 5 ? "bg-yellow-500" : "bg-destructive";
  return (
    <div className="flex items-center gap-3">
      <div className="text-muted-foreground">{icon}</div>
      <div className="flex-1">
        <div className="flex justify-between text-sm mb-1">
          <span className="text-foreground font-medium">{label}</span>
          <span className="font-semibold">{score}/10</span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${score * 10}%` }} />
        </div>
      </div>
    </div>
  );
};

const PropertyDetails = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { isPro } = useSubscription();
  const [showProModal, setShowProModal] = useState(false);
  const [showAvailability, setShowAvailability] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [showQuestion, setShowQuestion] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [propertyEmail, setPropertyEmail] = useState<string | undefined>();
  const listing = location.state?.listing as Listing | undefined;

  // Look up property contact email
  useEffect(() => {
    if (!listing) return;
    const lookup = async () => {
      const { data } = await supabase
        .from("property_contacts" as any)
        .select("contact_email")
        .eq("property_name", listing.title)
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
      user_id: user.id, title: listing.title, address: listing.address,
      price: listing.price, bedrooms: listing.bedrooms, bathrooms: listing.bathrooms,
      sqft: listing.sqft, price_score: listing.price_score,
      neighborhood_score: listing.neighborhood_score, is_hidden_deal: listing.is_hidden_deal,
    });
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    else toast({ title: "Saved!", description: `${listing.title} added to favorites` });
  };

  const handleContactAction = (action: "availability" | "tour" | "question") => {
    if (action === "availability") setShowAvailability(true);
    else if (action === "tour") setShowTour(true);
    else setShowQuestion(true);
  };

  // Show feedback modal after closing any contact modal
  const handleModalClose = (setter: (v: boolean) => void) => (open: boolean) => {
    setter(open);
    if (!open) {
      // Show feedback after a brief delay
      setTimeout(() => setShowFeedback(true), 1500);
    }
  };

  const commuteScore = Math.round((listing.price_score + listing.neighborhood_score) / 2);
  const safetyScore = Math.min(10, Math.round(listing.neighborhood_score * 0.9 + 1));

  const lifestyleTags = [
    ...(listing.highlights || []),
    listing.neighborhood_score >= 7 ? "Walkable neighborhood" : null,
    listing.price_score >= 8 ? "Great value" : null,
    listing.is_hidden_deal ? "Hidden gem" : null,
  ].filter(Boolean);

  return (
    <AppShell>
      <ProGateModal open={showProModal} onOpenChange={setShowProModal} />
      <CheckAvailabilityModal open={showAvailability} onOpenChange={handleModalClose(setShowAvailability)} propertyName={listing.title} propertyAddress={listing.address} propertyEmail={propertyEmail} />
      <ScheduleTourModal open={showTour} onOpenChange={handleModalClose(setShowTour)} propertyName={listing.title} propertyAddress={listing.address} propertyEmail={propertyEmail} />
      <AskQuestionModal open={showQuestion} onOpenChange={handleModalClose(setShowQuestion)} propertyName={listing.title} propertyAddress={listing.address} propertyEmail={propertyEmail} />
      <ContactFeedbackModal open={showFeedback} onOpenChange={setShowFeedback} propertyName={listing.title} propertyAddress={listing.address} />

      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-muted-foreground hover:text-foreground mb-4 text-sm">
        <ArrowLeft size={16} /> Back to results
      </button>

      <div className="mb-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">{listing.title}</h1>
            <p className="text-muted-foreground flex items-center gap-1 mt-1">
              <MapPin size={14} /> {listing.address}
            </p>
          </div>
          {listing.is_hidden_deal && (
            <Badge className="bg-accent text-accent-foreground">Hidden Deal</Badge>
          )}
        </div>
        <p className="text-3xl font-display font-bold text-primary mt-3">
          ${listing.price.toLocaleString()}/mo
        </p>
        <div className="flex gap-4 text-sm text-muted-foreground mt-2">
          <span className="flex items-center gap-1"><Bed size={14} /> {listing.bedrooms} bed</span>
          <span className="flex items-center gap-1"><Bath size={14} /> {listing.bathrooms} bath</span>
          <span className="flex items-center gap-1"><Ruler size={14} /> {listing.sqft} sqft</span>
        </div>
      </div>

      {/* Contact Property Actions */}
      <Card className="p-5 mb-4">
        <h2 className="font-display font-semibold text-foreground mb-3">Contact Property</h2>
        <div className="grid grid-cols-3 gap-2">
          <Button onClick={() => handleContactAction("availability")} className="bg-gradient-primary text-primary-foreground rounded-full">
            <Mail size={16} className="mr-1" /> Availability
          </Button>
          <Button onClick={() => handleContactAction("tour")} variant="outline" className="rounded-full">
            <Calendar size={16} className="mr-1" /> Tour
          </Button>
          <Button onClick={() => handleContactAction("question")} variant="outline" className="rounded-full">
            <MessageSquare size={16} className="mr-1" /> Ask
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-3 text-center">
          LivifyHome opens your email app so you contact properties directly.
        </p>
      </Card>

      <Card className="p-0 mb-6 overflow-hidden">
        <div className="grid grid-cols-3 gap-0.5">
          <div className="col-span-2 row-span-2 bg-muted h-48 flex items-center justify-center">
            <Building size={48} className="text-muted-foreground/30" />
          </div>
          <div className="bg-muted h-24 flex items-center justify-center">
            <Building size={24} className="text-muted-foreground/30" />
          </div>
          <div className="bg-muted h-24 flex items-center justify-center">
            <Building size={24} className="text-muted-foreground/30" />
          </div>
        </div>
      </Card>

      <Card className="p-5 mb-4">
        <h2 className="font-display font-semibold text-foreground mb-3">AI Property Summary</h2>
        <div className="space-y-2 text-sm text-muted-foreground">
          <p>📍 {listing.commute_estimate}</p>
          <p>🏘️ Neighborhood score: {listing.neighborhood_score}/10 — {listing.neighborhood_score >= 7 ? "Great area with walkable amenities" : "Developing neighborhood with potential"}</p>
          <p>💰 Price value: {listing.price_score}/10 — {listing.price_score >= 7 ? "Excellent deal for the area" : "Fair market pricing"}</p>
          <p>👥 Best for: {listing.bedrooms >= 3 ? "Families" : listing.bedrooms >= 2 ? "Couples & remote workers" : "Students & young professionals"}</p>
        </div>
      </Card>

      <Card className="p-5 mb-4">
        <h2 className="font-display font-semibold text-foreground mb-4">Price Insights</h2>
        <div className="space-y-4">
          <ScoreBar label="Price Score" score={listing.price_score} icon={<Star size={16} />} />
          <ScoreBar label="Area Score" score={listing.neighborhood_score} icon={<TreePine size={16} />} />
          <ScoreBar label="Commute Score" score={commuteScore} icon={<Car size={16} />} />
          <ScoreBar label="Safety Score" score={safetyScore} icon={<Shield size={16} />} />
        </div>
      </Card>

      <Card className="p-5 mb-6">
        <h2 className="font-display font-semibold text-foreground mb-3">Lifestyle Tags</h2>
        <div className="flex flex-wrap gap-2">
          {lifestyleTags.map((tag, i) => (
            <Badge key={i} variant="secondary" className="rounded-full px-3 py-1">{tag}</Badge>
          ))}
        </div>
      </Card>

      <div className="sticky bottom-16 md:bottom-0 bg-background/90 backdrop-blur-lg border-t border-border p-4 -mx-6 mt-4">
        <div className="flex gap-2 max-w-4xl mx-auto">
          <Button onClick={saveHome} variant="outline" className="flex-1 rounded-full">
            <Heart size={16} className="mr-1" /> Save
          </Button>
          <Button onClick={() => handleContactAction("availability")} className="flex-1 rounded-full bg-gradient-primary text-primary-foreground">
            <Mail size={16} className="mr-1" /> Contact
          </Button>
          <Button onClick={() => handleContactAction("tour")} variant="outline" className="flex-1 rounded-full">
            <Calendar size={16} className="mr-1" /> Tour
          </Button>
        </div>
      </div>
    </AppShell>
  );
};

export default PropertyDetails;
