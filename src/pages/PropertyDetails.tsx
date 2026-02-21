import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useSubscription } from "@/hooks/useSubscription";
import ProGateModal from "@/components/ProGateModal";
import { Heart, ClipboardList, Calendar, MapPin, Bed, Bath, Ruler, ArrowLeft, Star, Shield, Car, TreePine, Building } from "lucide-react";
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
  const listing = location.state?.listing as Listing | undefined;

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

  const addToApplications = async () => {
    if (!isPro) { setShowProModal(true); return; }
    if (!user) return;
    const { error } = await supabase.from("applications").insert({
      user_id: user.id, home_title: listing.title, address: listing.address, price: listing.price,
    });
    if (error) toast({ title: "Error", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Added!", description: "Property added to applications pipeline" });
      navigate("/applications");
    }
  };

  const planTour = () => {
    if (!isPro) { setShowProModal(true); return; }
    navigate("/applications", { state: { scheduleTour: listing } });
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
          <Button onClick={addToApplications} className="flex-1 rounded-full bg-gradient-primary text-primary-foreground">
            <ClipboardList size={16} className="mr-1" /> Apply
          </Button>
          <Button onClick={planTour} variant="outline" className="flex-1 rounded-full">
            <Calendar size={16} className="mr-1" /> Tour
          </Button>
        </div>
      </div>
    </AppShell>
  );
};

export default PropertyDetails;
