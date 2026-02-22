import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Check, Crown, ArrowLeft } from "lucide-react";
import { useStripeCheckout } from "@/hooks/useStripeCheckout";

const included = [
  "Applications Pipeline & Tour Planner",
  "Moving Planner with checklists",
  "Rent Tracker & Bills Manager",
  "Roommate bill splitting",
  "Lease renewal alerts (90/60/30 days)",
  "Rent market insights",
];

const BillingUpgrade = () => {
  const { openCheckout } = useStripeCheckout();

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-md w-full p-8">
        <Link to="/settings" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft size={14} /> Back
        </Link>

        <div className="w-12 h-12 rounded-xl bg-gradient-primary flex items-center justify-center mb-4">
          <Crown className="text-primary-foreground" size={24} />
        </div>

        <h1 className="text-2xl font-display font-bold text-foreground mb-1">LivifyHome Pro</h1>
        <p className="text-muted-foreground text-sm mb-6">Everything you need to manage your renting journey.</p>

        <div className="mb-6">
          <span className="text-4xl font-display font-bold text-foreground">$6</span>
          <span className="text-muted-foreground">/month</span>
        </div>

        <ul className="space-y-3 mb-8">
          {included.map((f) => (
            <li key={f} className="flex items-start gap-3 text-sm text-foreground">
              <Check size={16} className="mt-0.5 text-accent shrink-0" />
              {f}
            </li>
          ))}
        </ul>

        <Button
          onClick={openCheckout}
          className="w-full bg-gradient-primary text-primary-foreground h-12 rounded-xl text-base font-semibold"
        >
          Continue to Secure Checkout
        </Button>
      </Card>
    </div>
  );
};

export default BillingUpgrade;
