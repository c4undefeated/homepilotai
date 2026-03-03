import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Zap, ArrowRight } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUseProfile: () => void;
  onSkip: () => void;
}

const ApplyIntentModal = ({ open, onOpenChange, onUseProfile, onSkip }: Props) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-sm">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-xl">
          <Zap className="text-primary" size={20} />
          Apply in minutes
        </DialogTitle>
      </DialogHeader>
      <p className="text-sm text-muted-foreground leading-relaxed">
        Use your Rental Profile to copy &amp; paste your information instantly — or continue to the official application.
      </p>
      <div className="flex flex-col gap-3 mt-2">
        <Button
          className="bg-gradient-primary text-primary-foreground h-11 text-base"
          onClick={onUseProfile}
        >
          Use My Rental Profile
        </Button>
        <Button variant="outline" className="h-11" onClick={onSkip}>
          Skip &amp; Continue <ArrowRight size={14} className="ml-1.5" />
        </Button>
      </div>
    </DialogContent>
  </Dialog>
);

export default ApplyIntentModal;
