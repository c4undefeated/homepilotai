import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useSubscription } from "@/hooks/useSubscription";
import { Settings as SettingsIcon, Save, Loader2, CreditCard, Crown } from "lucide-react";
import { Link } from "react-router-dom";
import { useLemonCheckout } from "@/hooks/useLemonCheckout";
import AppShell from "@/components/layout/AppShell";

const BED_OPTIONS = ["Studio", "1 Bedroom", "2 Bedrooms", "3 Bedrooms", "4+ Bedrooms"];
const PROPERTY_TYPES = ["Apartment", "House", "Townhome", "Condo"];
const LIFESTYLE_OPTIONS = [
  "Pet friendly", "In-unit laundry", "Parking available", "Near downtown",
  "Safe neighborhood", "Newly renovated", "Good for families", "Good for roommates",
  "Walkable area", "Public transit nearby",
];

const Settings = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { plan, status, renewalDate, isPro } = useSubscription();
  const { openCheckout } = useLemonCheckout();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [location, setLocation] = useState("");
  const [budget, setBudget] = useState([1500]);
  const [beds, setBeds] = useState("");
  const [propertyTypes, setPropertyTypes] = useState<string[]>([]);
  const [lifestyle, setLifestyle] = useState<string[]>([]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("preferred_location, budget_max, beds_preference, property_type_preferences, lifestyle_preferences")
        .eq("user_id", user.id)
        .single();
      if (data) {
        setLocation(data.preferred_location || "");
        setBudget([data.budget_max || 1500]);
        setBeds(data.beds_preference || "");
        setPropertyTypes(data.property_type_preferences || []);
        setLifestyle(data.lifestyle_preferences || []);
      }
      setLoading(false);
    };
    load();
  }, [user]);

  const toggleItem = (arr: string[], item: string, setter: (v: string[]) => void) => {
    setter(arr.includes(item) ? arr.filter(x => x !== item) : [...arr, item]);
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          preferred_location: location || null,
          budget_max: budget[0],
          beds_preference: beds || null,
          property_type_preferences: propertyTypes.length ? propertyTypes : null,
          lifestyle_preferences: lifestyle.length ? lifestyle : null,
        })
        .eq("user_id", user.id);
      if (error) throw error;
      toast({ title: "Preferences saved!" });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
          <SettingsIcon className="text-primary" size={24} /> Settings
        </h1>
        <p className="text-muted-foreground mt-1">Manage your preferences and billing</p>
      </div>

      {/* Billing Section */}
      <Card className="p-5 mb-6">
        <h2 className="font-display font-semibold text-foreground mb-4 flex items-center gap-2">
          <CreditCard size={18} className="text-primary" /> Billing
        </h2>

        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm text-muted-foreground">Current Plan</p>
            <p className="font-display font-bold text-foreground text-lg flex items-center gap-2">
              {isPro ? (
                <>
                  <Crown size={18} className="text-primary" /> LivifyHome Pro
                </>
              ) : (
                "Free"
              )}
            </p>
          </div>
          <Badge className={isPro ? "bg-accent/10 text-accent" : "bg-muted text-muted-foreground"}>
            {isPro ? "Active" : status === "canceled" ? "Canceled" : "Free"}
          </Badge>
        </div>

        {renewalDate && (
          <p className="text-sm text-muted-foreground mb-4">
            Renewal date: <span className="text-foreground font-medium">{new Date(renewalDate).toLocaleDateString()}</span>
          </p>
        )}

        {!isPro ? (
          <Button onClick={openCheckout} className="bg-gradient-primary text-primary-foreground rounded-xl font-semibold">
            <Crown size={16} className="mr-2" /> Upgrade to Pro — $6/mo
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled className="rounded-xl">
              Manage Subscription
            </Button>
            <Button variant="outline" size="sm" disabled className="rounded-xl text-destructive">
              Cancel
            </Button>
          </div>
        )}

        {isPro && (
          <p className="text-xs text-muted-foreground mt-2">Subscription management coming soon.</p>
        )}
      </Card>

      {/* Preferences Section */}
      <Card className="p-5 mb-6">
        <h2 className="font-display font-semibold text-foreground mb-4">Home Search Preferences</h2>

        <div className="space-y-6">
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">Location</label>
            <Input value={location} onChange={e => setLocation(e.target.value)} placeholder="City or ZIP code" className="rounded-xl" />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">
              Max Budget: <span className="text-primary font-semibold">${budget[0].toLocaleString()}/mo</span>
            </label>
            <Slider value={budget} onValueChange={setBudget} min={500} max={10000} step={100} />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>$500</span><span>$10,000+</span>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground mb-2 block">Bedrooms</label>
            <div className="flex flex-wrap gap-2">
              {BED_OPTIONS.map(opt => (
                <Badge
                  key={opt}
                  variant={beds === opt ? "default" : "secondary"}
                  className={`cursor-pointer px-3 py-1.5 text-sm rounded-full ${beds === opt ? "bg-gradient-primary text-primary-foreground" : ""}`}
                  onClick={() => setBeds(beds === opt ? "" : opt)}
                >
                  {opt}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground mb-2 block">Property Type</label>
            <div className="flex flex-wrap gap-2">
              {PROPERTY_TYPES.map(pt => (
                <Badge
                  key={pt}
                  variant={propertyTypes.includes(pt) ? "default" : "secondary"}
                  className={`cursor-pointer px-3 py-1.5 text-sm rounded-full ${propertyTypes.includes(pt) ? "bg-gradient-primary text-primary-foreground" : ""}`}
                  onClick={() => toggleItem(propertyTypes, pt, setPropertyTypes)}
                >
                  {pt}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground mb-2 block">Lifestyle Preferences</label>
            <div className="flex flex-wrap gap-2">
              {LIFESTYLE_OPTIONS.map(opt => (
                <Badge
                  key={opt}
                  variant={lifestyle.includes(opt) ? "default" : "secondary"}
                  className={`cursor-pointer px-3 py-1.5 text-sm rounded-full ${lifestyle.includes(opt) ? "bg-gradient-primary text-primary-foreground" : ""}`}
                  onClick={() => toggleItem(lifestyle, opt, setLifestyle)}
                >
                  {opt}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <Button onClick={handleSave} disabled={saving} className="mt-6 bg-gradient-primary text-primary-foreground rounded-xl h-11">
          {saving ? <Loader2 className="animate-spin mr-2" size={16} /> : <Save size={16} className="mr-2" />}
          Save Preferences
        </Button>
      </Card>
    </AppShell>
  );
};

export default Settings;
