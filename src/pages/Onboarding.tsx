import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { MapPin, DollarSign, Home, Sparkles, ChevronLeft, ChevronRight, Loader2, PartyPopper } from "lucide-react";

const PROPERTY_TYPES = ["Apartment", "House", "Townhome", "Condo"];
const BED_OPTIONS = ["Studio", "1 Bedroom", "2 Bedrooms", "3 Bedrooms", "4+ Bedrooms"];
const LIFESTYLE_OPTIONS = [
  "Pet friendly", "In-unit laundry", "Parking available", "Near downtown",
  "Safe neighborhood", "Newly renovated", "Good for families", "Good for roommates",
  "Walkable area", "Public transit nearby",
];

const Onboarding = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Step data
  const [location, setLocation] = useState("");
  const [budget, setBudget] = useState([1500]);
  const [beds, setBeds] = useState("");
  const [propertyTypes, setPropertyTypes] = useState<string[]>([]);
  const [lifestyle, setLifestyle] = useState<string[]>([]);

  const totalSteps = 4;

  const toggleItem = (arr: string[], item: string, setter: (v: string[]) => void) => {
    setter(arr.includes(item) ? arr.filter(x => x !== item) : [...arr, item]);
  };

  const canNext = () => {
    if (step === 0) return location.trim().length > 0;
    if (step === 1) return true;
    if (step === 2) return beds.length > 0;
    return true;
  };

  const handleFinish = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          onboarding_completed: true,
          preferred_location: location,
          budget_max: budget[0],
          beds_preference: beds,
          property_type_preferences: propertyTypes.length ? propertyTypes : null,
          lifestyle_preferences: lifestyle.length ? lifestyle : null,
        })
        .eq("user_id", user.id);

      if (error) throw error;
      setShowSuccess(true);
    } catch (e: any) {
      toast({ title: "Error saving preferences", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const buildSearchQuery = () => {
    const parts: string[] = [];
    if (beds) parts.push(`${beds}`);
    if (propertyTypes.length) parts.push(propertyTypes.join(" or "));
    parts.push(`under $${budget[0].toLocaleString()}`);
    if (location) parts.push(`in ${location}`);
    if (lifestyle.length) parts.push(lifestyle.join(", "));
    return `Find ${parts.join(" ")}`;
  };

  const goToResults = () => {
    const query = buildSearchQuery();
    navigate("/home-finder", { state: { autoSearch: query } });
  };

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-primary flex items-center justify-center mx-auto mb-6">
            <PartyPopper className="text-primary-foreground" size={32} />
          </div>
          <h1 className="text-2xl font-display font-bold text-foreground mb-2">
            Your AI home search is ready 🎉
          </h1>
          <p className="text-muted-foreground mb-8">
            We found homes that match your lifestyle.
          </p>
          <Button onClick={goToResults} className="w-full bg-gradient-primary text-primary-foreground h-12 rounded-xl text-base font-semibold">
            View My Matches
          </Button>
        </Card>
      </div>
    );
  }

  const stepIcons = [MapPin, DollarSign, Home, Sparkles];
  const StepIcon = stepIcons[step];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Progress */}
      <div className="p-4 pt-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-muted-foreground">Step {step + 1} of {totalSteps}</span>
          <span className="text-sm font-semibold text-primary">{Math.round(((step + 1) / totalSteps) * 100)}%</span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-primary rounded-full transition-all duration-500"
            style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
          />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col justify-center px-4 pb-4 max-w-lg mx-auto w-full">
        <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
          <StepIcon className="text-primary" size={24} />
        </div>

        {step === 0 && (
          <>
            <h1 className="text-2xl font-display font-bold text-foreground mb-2">Where are you looking to live?</h1>
            <p className="text-muted-foreground mb-6">You can search anywhere in the US.</p>
            <Input
              placeholder="City or ZIP code"
              value={location}
              onChange={e => setLocation(e.target.value)}
              className="h-12 rounded-xl text-base"
              autoFocus
            />
          </>
        )}

        {step === 1 && (
          <>
            <h1 className="text-2xl font-display font-bold text-foreground mb-2">What monthly budget feels comfortable?</h1>
            <p className="text-muted-foreground mb-8">Slide to set your max rent.</p>
            <div className="text-center mb-8">
              <span className="text-4xl font-display font-bold text-primary">
                ${budget[0].toLocaleString()}
              </span>
              <span className="text-muted-foreground">/mo</span>
            </div>
            <Slider
              value={budget}
              onValueChange={setBudget}
              min={500}
              max={10000}
              step={100}
              className="mb-4"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>$500</span>
              <span>$10,000+</span>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="text-2xl font-display font-bold text-foreground mb-2">What size home do you need?</h1>
            <p className="text-muted-foreground mb-6">Pick your preferred bedroom count.</p>
            <div className="flex flex-col gap-2 mb-8">
              {BED_OPTIONS.map(opt => (
                <button
                  key={opt}
                  onClick={() => setBeds(opt)}
                  className={`p-3 rounded-xl border text-left font-medium transition-all ${
                    beds === opt
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-card text-foreground hover:border-primary/30"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
            <p className="text-sm text-muted-foreground mb-3">Property type (optional)</p>
            <div className="flex flex-wrap gap-2">
              {PROPERTY_TYPES.map(pt => (
                <Badge
                  key={pt}
                  variant={propertyTypes.includes(pt) ? "default" : "secondary"}
                  className={`cursor-pointer px-3 py-1.5 text-sm rounded-full transition-all ${
                    propertyTypes.includes(pt) ? "bg-gradient-primary text-primary-foreground" : ""
                  }`}
                  onClick={() => toggleItem(propertyTypes, pt, setPropertyTypes)}
                >
                  {pt}
                </Badge>
              ))}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="text-2xl font-display font-bold text-foreground mb-2">Anything important to you?</h1>
            <p className="text-muted-foreground mb-6">Select all that apply.</p>
            <div className="flex flex-wrap gap-2">
              {LIFESTYLE_OPTIONS.map(opt => (
                <Badge
                  key={opt}
                  variant={lifestyle.includes(opt) ? "default" : "secondary"}
                  className={`cursor-pointer px-3 py-2 text-sm rounded-full transition-all ${
                    lifestyle.includes(opt) ? "bg-gradient-primary text-primary-foreground" : ""
                  }`}
                  onClick={() => toggleItem(lifestyle, opt, setLifestyle)}
                >
                  {opt}
                </Badge>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Navigation */}
      <div className="p-4 pb-8 max-w-lg mx-auto w-full">
        <div className="flex gap-3">
          {step > 0 && (
            <Button
              variant="outline"
              onClick={() => setStep(s => s - 1)}
              className="h-12 rounded-xl px-6"
            >
              <ChevronLeft size={18} className="mr-1" /> Back
            </Button>
          )}
          {step < totalSteps - 1 ? (
            <Button
              onClick={() => setStep(s => s + 1)}
              disabled={!canNext()}
              className="flex-1 h-12 rounded-xl bg-gradient-primary text-primary-foreground font-semibold"
            >
              Next <ChevronRight size={18} className="ml-1" />
            </Button>
          ) : (
            <Button
              onClick={handleFinish}
              disabled={saving}
              className="flex-1 h-12 rounded-xl bg-gradient-primary text-primary-foreground font-semibold"
            >
              {saving ? <Loader2 className="animate-spin mr-2" size={18} /> : <Sparkles size={18} className="mr-2" />}
              Find My Homes
            </Button>
          )}
        </div>
        {step === 3 && (
          <button onClick={handleFinish} className="w-full text-sm text-muted-foreground mt-3 hover:text-foreground transition-colors">
            Skip for now
          </button>
        )}
      </div>
    </div>
  );
};

export default Onboarding;
