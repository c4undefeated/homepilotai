import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useIsMobile } from "@/hooks/use-mobile";
import { CheckCircle2, ArrowRight, Pencil, User, Briefcase, Home, Users } from "lucide-react";
import type { RentalProfileData } from "@/hooks/useRentalProfile";

interface Section {
  key: string;
  label: string;
  icon: React.ReactNode;
  isComplete: (p: RentalProfileData | null) => boolean;
  summary: (p: RentalProfileData | null) => string;
}

const SECTIONS: Section[] = [
  {
    key: "personal",
    label: "Personal Info",
    icon: <User size={15} />,
    isComplete: (p) => !!(p?.full_name && p?.email && p?.phone),
    summary: (p) => p?.full_name || "Not filled in",
  },
  {
    key: "employment",
    label: "Employment & Income",
    icon: <Briefcase size={15} />,
    isComplete: (p) => !!(p?.employer_name && p?.monthly_income),
    summary: (p) =>
      p?.employer_name
        ? `${p.employer_name}${p.job_title ? ` · ${p.job_title}` : ""}`
        : "Not filled in",
  },
  {
    key: "history",
    label: "Rental History",
    icon: <Home size={15} />,
    isComplete: (p) => !!(p?.current_address),
    summary: (p) => p?.current_address || "Not filled in",
  },
  {
    key: "references",
    label: "References",
    icon: <Users size={15} />,
    isComplete: (p) => !!(p?.reference1_name),
    summary: (p) => p?.reference1_name || "Not filled in",
  },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: RentalProfileData | null;
  onContinue: () => void;
  onSkip: () => void;
  onEditSection: () => void;
}

const QuickModeBody = ({
  profile,
  onContinue,
  onSkip,
  onEditSection,
}: Pick<Props, "profile" | "onContinue" | "onSkip" | "onEditSection">) => {
  const completedCount = SECTIONS.filter((s) => s.isComplete(profile)).length;

  return (
    <>
      <p className="text-sm text-muted-foreground mb-3">
        Review your info below. You can continue even if sections are incomplete.
      </p>

      <div className="flex flex-col gap-2">
        {SECTIONS.map((section) => {
          const complete = section.isComplete(profile);
          return (
            <div
              key={section.key}
              className="flex items-center gap-3 p-3 rounded-xl border border-border bg-muted/30"
            >
              <span className="text-primary shrink-0">{section.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">{section.label}</span>
                  {complete ? (
                    <CheckCircle2 size={13} className="text-accent shrink-0" />
                  ) : (
                    <Badge variant="outline" className="text-[10px] h-4 px-1.5 text-muted-foreground">
                      Incomplete
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {section.summary(profile)}
                </p>
              </div>
              {/* Larger tap target for mobile */}
              <Button
                variant="ghost"
                size="sm"
                className="h-9 px-3 text-xs shrink-0 text-muted-foreground hover:text-foreground"
                onClick={onEditSection}
              >
                <Pencil size={11} className="mr-1" /> Edit
              </Button>
            </div>
          );
        })}
      </div>

      {completedCount < SECTIONS.length && (
        <p className="text-xs text-muted-foreground text-center mt-3">
          {completedCount}/{SECTIONS.length} sections complete — you can continue anyway
        </p>
      )}

      <div className="flex flex-col gap-2 mt-4">
        <Button className="bg-gradient-primary text-primary-foreground h-12" onClick={onContinue}>
          Continue to Application <ArrowRight size={14} className="ml-1.5" />
        </Button>
        <Button variant="outline" className="h-12" onClick={onSkip}>
          Skip &amp; Continue
        </Button>
      </div>
    </>
  );
};

const RentalProfileQuickMode = ({
  open,
  onOpenChange,
  profile,
  onContinue,
  onSkip,
  onEditSection,
}: Props) => {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        {/* max-h + overflow-y-auto so sections scroll on small phones */}
        <SheetContent side="bottom" className="rounded-t-2xl max-h-[90vh] overflow-y-auto pb-16">
          <SheetHeader className="mb-2">
            <SheetTitle className="text-xl">Your Rental Profile</SheetTitle>
          </SheetHeader>
          <QuickModeBody
            profile={profile}
            onContinue={onContinue}
            onSkip={onSkip}
            onEditSection={onEditSection}
          />
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl">Your Rental Profile</DialogTitle>
        </DialogHeader>
        <QuickModeBody
          profile={profile}
          onContinue={onContinue}
          onSkip={onSkip}
          onEditSection={onEditSection}
        />
      </DialogContent>
    </Dialog>
  );
};

export default RentalProfileQuickMode;
