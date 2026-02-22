import { Button } from "@/components/ui/button";
import { Crown } from "lucide-react";
import { useStripeCheckout } from "@/hooks/useStripeCheckout";

interface ProGateBannerProps {
  message?: string;
}

const ProGateBanner = ({ message = "Pro feature — upgrade to track applications, plan tours, and manage rent." }: ProGateBannerProps) => {
  const { openCheckout } = useStripeCheckout();

  return (
    <div className="rounded-2xl border border-primary/20 bg-primary/5 p-6 text-center">
      <Crown className="mx-auto text-primary mb-3" size={32} />
      <p className="text-sm text-foreground font-medium mb-4">{message}</p>
      <Button onClick={openCheckout} className="bg-gradient-primary text-primary-foreground rounded-xl font-semibold">
        Upgrade to Pro
      </Button>
    </div>
  );
};

export default ProGateBanner;
