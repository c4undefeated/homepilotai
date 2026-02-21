import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Crown } from "lucide-react";
import ProGateModal from "./ProGateModal";

interface ProGateBannerProps {
  message?: string;
}

const ProGateBanner = ({ message = "Pro feature — upgrade to track applications, plan tours, and manage rent." }: ProGateBannerProps) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-6 text-center">
        <Crown className="mx-auto text-primary mb-3" size={32} />
        <p className="text-sm text-foreground font-medium mb-4">{message}</p>
        <Button onClick={() => setOpen(true)} className="bg-gradient-primary text-primary-foreground rounded-xl font-semibold">
          Upgrade to Pro
        </Button>
      </div>
      <ProGateModal open={open} onOpenChange={setOpen} />
    </>
  );
};

export default ProGateBanner;
