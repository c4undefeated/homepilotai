import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Check, Crown } from "lucide-react";
import { useStripeCheckout } from "@/hooks/useStripeCheckout";

const features = [
  "Unlimited property inquiries",
  "Full application pipeline",
  "Tour reminders & notes",
  "Moving planner & checklists",
  "Rent & bills tracker",
  "Roommate split tools",
  "Lease renewal alerts",
  "Priority support",
];

interface ProGateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ProGateModal = ({ open, onOpenChange }: ProGateModalProps) => {
  const { openCheckout } = useStripeCheckout();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="w-12 h-12 rounded-xl bg-gradient-primary flex items-center justify-center mb-2">
            <Crown className="text-primary-foreground" size={24} />
          </div>
          <DialogTitle className="text-xl font-display">Upgrade to LivifyHome Pro</DialogTitle>
          <DialogDescription>
            Unlock powerful tools to organize your search, plan your move, and manage rent and bills effortlessly.
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-3 my-4">
          {features.map((f) => (
            <li key={f} className="flex items-start gap-3 text-sm text-foreground">
              <Check size={16} className="mt-0.5 text-accent shrink-0" />
              {f}
            </li>
          ))}
        </ul>

        <div className="text-center mb-4">
          <span className="text-3xl font-display font-bold text-foreground">$6</span>
          <span className="text-muted-foreground">/month</span>
        </div>

        <div className="flex flex-col gap-2">
          <Button
            onClick={() => { onOpenChange(false); openCheckout(); }}
            className="w-full bg-gradient-primary text-primary-foreground h-11 rounded-xl font-semibold"
          >
            Upgrade to Pro
          </Button>
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="w-full text-muted-foreground">
            Not now
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ProGateModal;
