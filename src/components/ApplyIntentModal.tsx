import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import { Zap, ArrowRight } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hasApplicationUrl: boolean;
  onUseProfile: () => void;
  onSkip: () => void;
}

const ApplyIntentBody = ({
  hasApplicationUrl,
  onUseProfile,
  onSkip,
}: {
  hasApplicationUrl: boolean;
  onUseProfile: () => void;
  onSkip: () => void;
}) => (
  <>
    <p className="text-sm text-muted-foreground leading-relaxed">
      Use your Rental Profile to copy &amp; paste your information instantly
      {hasApplicationUrl
        ? " — or continue to the official application."
        : "."}
    </p>
    <div className="flex flex-col gap-3 mt-4">
      <Button
        className="bg-gradient-primary text-primary-foreground h-12 text-base"
        onClick={onUseProfile}
      >
        Use My Rental Profile
      </Button>

      {/* Skip only makes sense when an external URL exists */}
      <div className="flex flex-col gap-1">
        <Button
          variant="outline"
          className="h-12"
          disabled={!hasApplicationUrl}
          onClick={onSkip}
        >
          Skip &amp; Continue <ArrowRight size={14} className="ml-1.5" />
        </Button>
        {!hasApplicationUrl && (
          <p className="text-xs text-center text-muted-foreground">
            Official application link not available yet
          </p>
        )}
      </div>
    </div>
  </>
);

const ApplyIntentModal = ({ open, onOpenChange, hasApplicationUrl, onUseProfile, onSkip }: Props) => {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="rounded-t-2xl pb-16">
          <SheetHeader className="mb-4">
            <SheetTitle className="flex items-center gap-2 text-xl">
              <Zap className="text-primary" size={20} />
              Apply in minutes
            </SheetTitle>
          </SheetHeader>
          <ApplyIntentBody
            hasApplicationUrl={hasApplicationUrl}
            onUseProfile={onUseProfile}
            onSkip={onSkip}
          />
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Zap className="text-primary" size={20} />
            Apply in minutes
          </DialogTitle>
        </DialogHeader>
        <ApplyIntentBody
          hasApplicationUrl={hasApplicationUrl}
          onUseProfile={onUseProfile}
          onSkip={onSkip}
        />
      </DialogContent>
    </Dialog>
  );
};

export default ApplyIntentModal;
