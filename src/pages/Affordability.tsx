import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Calculator, DollarSign, AlertTriangle, Check, Loader2 } from "lucide-react";
import AppShell from "@/components/layout/AppShell";

const Affordability = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [netIncome, setNetIncome] = useState("");
  const [monthlyBills, setMonthlyBills] = useState("");
  const [carPayment, setCarPayment] = useState("");
  const [carInsurance, setCarInsurance] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [recommended, setRecommended] = useState<number | null>(null);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("net_income, monthly_bills, car_payment, car_insurance, recommended_max_rent")
        .eq("user_id", user.id)
        .single();
      if (data) {
        if (data.net_income) setNetIncome(String(data.net_income));
        if (data.monthly_bills) setMonthlyBills(String(data.monthly_bills));
        if (data.car_payment) setCarPayment(String(data.car_payment));
        if (data.car_insurance) setCarInsurance(String(data.car_insurance));
        if (data.recommended_max_rent) setRecommended(data.recommended_max_rent);
      }
      setLoading(false);
    };
    load();
  }, [user]);

  const calculate = () => {
    const income = parseFloat(netIncome) || 0;
    const bills = parseFloat(monthlyBills) || 0;
    const car = parseFloat(carPayment) || 0;
    const insurance = parseFloat(carInsurance) || 0;

    const leftover = income - bills - car - insurance;
    const budgetA = income * 0.30;
    const budgetB = leftover * 0.50;
    const result = Math.max(0, Math.round(Math.min(budgetA, budgetB)));
    setRecommended(result);
    return { income, bills, car, insurance, result, leftover };
  };

  const handleSave = async () => {
    if (!user) return;
    const { income, bills, car, insurance, result } = calculate();
    if (!income || !bills) {
      toast({ title: "Missing fields", description: "Enter your income and bills.", variant: "destructive" });
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        net_income: income,
        monthly_bills: bills,
        car_payment: car,
        car_insurance: insurance,
        recommended_max_rent: result,
      })
      .eq("user_id", user.id);
    setSaving(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Budget saved!", description: `Max rent set to $${result}/mo` });
    }
  };

  const income = parseFloat(netIncome) || 0;
  const bills = parseFloat(monthlyBills) || 0;
  const car = parseFloat(carPayment) || 0;
  const insurance = parseFloat(carInsurance) || 0;
  const leftover = income - bills - car - insurance;
  const isNegative = income > 0 && leftover < 0;

  // Live calculation — useMemo ensures recalc on every field change
  const liveRecommended = useMemo(() => {
    if (!income) return null;
    const budgetA = income * 0.30;
    const budgetB = leftover * 0.50;
    return Math.max(0, Math.round(Math.min(budgetA, budgetB)));
  }, [income, bills, car, insurance, leftover]);

  if (loading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center py-16">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
          <Calculator className="text-primary" size={24} /> Rent Affordability Calculator
        </h1>
        <p className="text-muted-foreground mt-1">
          Find out how much rent you can comfortably afford
        </p>
      </div>

      <div className="grid gap-6 max-w-lg">
        <Card className="p-5 space-y-4">
          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">Net Monthly Income *</label>
            <div className="relative">
              <DollarSign size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="number"
                placeholder="4000"
                value={netIncome}
                onChange={(e) => setNetIncome(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">Total Monthly Bills *</label>
            <div className="relative">
              <DollarSign size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="number"
                placeholder="800"
                value={monthlyBills}
                onChange={(e) => setMonthlyBills(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">Car Payment (optional)</label>
            <div className="relative">
              <DollarSign size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="number"
                placeholder="0"
                value={carPayment}
                onChange={(e) => setCarPayment(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">Car Insurance (optional)</label>
            <div className="relative">
              <DollarSign size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="number"
                placeholder="0"
                value={carInsurance}
                onChange={(e) => setCarInsurance(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>
        </Card>

        {isNegative && (
          <div className="flex items-start gap-2 p-4 rounded-lg bg-destructive/10 text-destructive text-sm">
            <AlertTriangle size={18} className="shrink-0 mt-0.5" />
            <p>Your expenses exceed your income. Consider lowering expenses or increasing income.</p>
          </div>
        )}

        {liveRecommended !== null && (
          <Card className="p-5 bg-primary/5 border-primary/20">
            <p className="text-sm text-muted-foreground">Your recommended max rent</p>
            <p className="text-3xl font-display font-bold text-primary mt-1">
              ${liveRecommended.toLocaleString()}<span className="text-base font-normal text-muted-foreground">/month</span>
            </p>
            <p className="text-xs text-muted-foreground mt-2">Based on your income and expenses.</p>
          </Card>
        )}

        <Button
          onClick={handleSave}
          disabled={saving || !income || !bills}
          className="bg-gradient-primary text-primary-foreground"
        >
          {saving ? <Loader2 className="animate-spin mr-2" size={16} /> : <Check size={16} className="mr-2" />}
          Save Budget
        </Button>
      </div>
    </AppShell>
  );
};

export default Affordability;
