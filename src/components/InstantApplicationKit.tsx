import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Copy,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  X,
  ClipboardList,
  Sparkles,
} from "lucide-react";
import type { RentalProfileData } from "@/hooks/useRentalProfile";

// ── Section text generators (mirrors RentalProfile.tsx sectionCopyText) ──────

const getSectionText = {
  personal: (p: RentalProfileData) =>
    [
      "━━━ PERSONAL INFORMATION ━━━",
      p.full_name ? `Name: ${p.full_name}` : "",
      p.email ? `Email: ${p.email}` : "",
      p.phone ? `Phone: ${p.phone}` : "",
      p.date_of_birth ? `Date of Birth: ${p.date_of_birth}` : "",
    ]
      .filter(Boolean)
      .join("\n"),

  employment: (p: RentalProfileData) =>
    [
      "━━━ EMPLOYMENT & INCOME ━━━",
      p.employer_name ? `Employer: ${p.employer_name}` : "",
      p.job_title ? `Job Title: ${p.job_title}` : "",
      p.employment_type ? `Employment Type: ${p.employment_type}` : "",
      p.monthly_income
        ? `Monthly Income: $${Number(p.monthly_income).toLocaleString()}`
        : "",
      p.employer_phone ? `Employer Phone: ${p.employer_phone}` : "",
      p.employer_address ? `Employer Address: ${p.employer_address}` : "",
    ]
      .filter(Boolean)
      .join("\n"),

  history: (p: RentalProfileData) =>
    [
      "━━━ RENTAL HISTORY ━━━",
      p.current_address ? `Current Address: ${p.current_address}` : "",
      p.monthly_rent
        ? `Current Monthly Rent: $${Number(p.monthly_rent).toLocaleString()}`
        : "",
      p.move_in_date ? `Move-In Date: ${p.move_in_date}` : "",
      p.current_landlord_name ? `Current Landlord: ${p.current_landlord_name}` : "",
      p.current_landlord_phone ? `Landlord Phone: ${p.current_landlord_phone}` : "",
      p.current_landlord_email ? `Landlord Email: ${p.current_landlord_email}` : "",
      p.reason_for_leaving ? `Reason for Leaving: ${p.reason_for_leaving}` : "",
      p.previous_address ? `Previous Address: ${p.previous_address}` : "",
      p.previous_landlord_name ? `Previous Landlord: ${p.previous_landlord_name}` : "",
      p.previous_landlord_phone
        ? `Previous Landlord Phone: ${p.previous_landlord_phone}`
        : "",
    ]
      .filter(Boolean)
      .join("\n"),

  references: (p: RentalProfileData) =>
    [
      "━━━ REFERENCES ━━━",
      p.reference1_name
        ? `Reference 1: ${p.reference1_name}${p.reference1_relationship ? ` (${p.reference1_relationship})` : ""}`
        : "",
      p.reference1_phone ? `  Phone: ${p.reference1_phone}` : "",
      p.reference1_email ? `  Email: ${p.reference1_email}` : "",
      p.reference2_name
        ? `Reference 2: ${p.reference2_name}${p.reference2_relationship ? ` (${p.reference2_relationship})` : ""}`
        : "",
      p.reference2_phone ? `  Phone: ${p.reference2_phone}` : "",
      p.reference2_email ? `  Email: ${p.reference2_email}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
};

const generateFullPacket = (p: RentalProfileData, listingName?: string): string => {
  const parts = [
    "RENTAL APPLICATION INFORMATION",
    listingName ? `For: ${listingName}` : "",
    `Generated: ${new Date().toLocaleDateString()}`,
    "",
    getSectionText.personal(p),
    "",
    getSectionText.employment(p),
    "",
    getSectionText.history(p),
    "",
    getSectionText.references(p),
  ];
  return parts.filter((l) => l !== undefined).join("\n");
};

// ── Section definitions ───────────────────────────────────────────────────────

interface SectionDef {
  key: keyof typeof getSectionText;
  label: string;
}

const SECTIONS: SectionDef[] = [
  { key: "personal", label: "Personal Info" },
  { key: "employment", label: "Employment & Income" },
  { key: "history", label: "Rental History" },
  { key: "references", label: "References" },
];

// ── CopyRowButton ─────────────────────────────────────────────────────────────

const CopyRowButton = ({
  label,
  getText,
  copiedKey,
  myKey,
  onCopied,
}: {
  label: string;
  getText: () => string;
  copiedKey: string | null;
  myKey: string;
  onCopied: (key: string) => void;
}) => {
  const { toast } = useToast();
  const isCopied = copiedKey === myKey;

  const handleCopy = async () => {
    const text = getText();
    const stripped = text.replace(/━.*━/g, "").trim();
    if (!stripped) {
      toast({ title: "Nothing to copy", description: "This section is empty." });
      return;
    }
    await navigator.clipboard.writeText(text);
    onCopied(myKey);
    toast({ title: "Copied!", description: `${label} copied to clipboard` });
  };

  return (
    <button
      onClick={handleCopy}
      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-muted/60 transition-colors group text-left"
    >
      <span className="text-sm text-foreground group-hover:text-primary transition-colors">
        {label}
      </span>
      <span
        className={`flex items-center gap-1 text-xs font-medium transition-colors ${
          isCopied ? "text-accent" : "text-muted-foreground group-hover:text-primary"
        }`}
      >
        {isCopied ? (
          <>
            <CheckCircle2 size={13} />
            Copied
          </>
        ) : (
          <>
            <Copy size={13} />
            Copy
          </>
        )}
      </span>
    </button>
  );
};

// ── Kit body (shared between desktop panel and mobile drawer) ─────────────────

const KitBody = ({
  profile,
  listingName,
}: {
  profile: RentalProfileData;
  listingName?: string;
}) => {
  const { toast } = useToast();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopied = (key: string) => {
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 1500);
  };

  const handleCopyAll = async () => {
    const text = generateFullPacket(profile, listingName);
    await navigator.clipboard.writeText(text);
    handleCopied("__all__");
    toast({ title: "Copied!", description: "Full Application Packet copied to clipboard" });
  };

  return (
    <div className="flex flex-col gap-1 pt-1">
      {/* Copy Full Packet */}
      <button
        onClick={handleCopyAll}
        className="w-full flex items-center justify-between px-3 py-3 rounded-lg bg-primary/5 border border-primary/15 hover:bg-primary/10 transition-colors group mb-1"
      >
        <span className="text-sm font-semibold text-primary">Copy Full Application Packet</span>
        <span
          className={`flex items-center gap-1 text-xs font-medium ${
            copiedKey === "__all__" ? "text-accent" : "text-primary/70 group-hover:text-primary"
          }`}
        >
          {copiedKey === "__all__" ? (
            <>
              <CheckCircle2 size={13} />
              Copied
            </>
          ) : (
            <>
              <Copy size={13} />
              Copy All
            </>
          )}
        </span>
      </button>

      <div className="h-px bg-border my-1" />

      {/* Per-section copy */}
      {SECTIONS.map((s) => (
        <CopyRowButton
          key={s.key}
          myKey={s.key}
          label={s.label}
          getText={() => getSectionText[s.key](profile)}
          copiedKey={copiedKey}
          onCopied={handleCopied}
        />
      ))}
    </div>
  );
};

// ── Props ─────────────────────────────────────────────────────────────────────

export interface InstantApplicationKitProps {
  visible: boolean;
  profile: RentalProfileData;
  listingName?: string;
  defaultMinimized?: boolean;
  onDismiss: () => void;
}

// ── Main component ────────────────────────────────────────────────────────────

const InstantApplicationKit = ({
  visible,
  profile,
  listingName,
  defaultMinimized = false,
  onDismiss,
}: InstantApplicationKitProps) => {
  const isMobile = useIsMobile();
  const [minimized, setMinimized] = useState(defaultMinimized);
  const [drawerOpen, setDrawerOpen] = useState(!defaultMinimized);

  if (!visible) return null;

  // ── Mobile ──────────────────────────────────────────────────────────────────
  if (isMobile) {
    return (
      <>
        {/* Reminder banner (always visible on mobile when kit is active) */}
        {!drawerOpen && (
          <div
            className="fixed bottom-4 left-4 right-4 z-50 cursor-pointer"
            onClick={() => setDrawerOpen(true)}
          >
            <div className="bg-background/95 backdrop-blur-sm border border-primary/20 rounded-2xl p-3 flex items-center gap-2 shadow-lg">
              <ClipboardList size={16} className="text-primary shrink-0" />
              <span className="text-sm text-primary font-medium flex-1">
                Need your info? Open Instant Application Kit
              </span>
              <ChevronUp size={16} className="text-primary" />
            </div>
          </div>
        )}

        {/* Bottom drawer */}
        <Sheet
          open={drawerOpen}
          onOpenChange={(open) => {
            setDrawerOpen(open);
          }}
        >
          <SheetContent
            side="bottom"
            className="rounded-t-2xl max-h-[85vh] overflow-y-auto pb-safe"
          >
            <SheetHeader className="mb-1">
              <SheetTitle className="flex items-center gap-2">
                <Sparkles size={16} className="text-primary" />
                Instant Application Kit
              </SheetTitle>
              <p className="text-xs text-muted-foreground">Tap any section to copy instantly.</p>
            </SheetHeader>

            {listingName && (
              <p className="text-xs text-muted-foreground font-medium mb-2 truncate">
                {listingName}
              </p>
            )}

            <KitBody profile={profile} listingName={listingName} />

            <div className="mt-4 pt-3 border-t border-border">
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-muted-foreground"
                onClick={() => {
                  setDrawerOpen(false);
                  onDismiss();
                }}
              >
                <X size={14} className="mr-1" /> Dismiss
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </>
    );
  }

  // ── Desktop floating panel ──────────────────────────────────────────────────
  return (
    <div
      className="fixed right-4 bottom-6 z-50 w-72"
      style={{
        filter: "drop-shadow(0 0 20px rgba(var(--primary-rgb, 99, 102, 241), 0.12))",
      }}
    >
      <div className="rounded-2xl border border-primary/20 bg-background/95 backdrop-blur-md shadow-2xl overflow-hidden">
        {/* Panel header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border/60 bg-primary/3">
          <div className="flex items-center gap-2">
            <Sparkles size={15} className="text-primary" />
            <div>
              <p className="text-sm font-semibold text-foreground leading-none">
                Instant Application Kit
              </p>
              {!minimized && (
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Tap any section to copy instantly.
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setMinimized((m) => !m)}
              className="p-1 rounded-md hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors"
              title={minimized ? "Expand" : "Collapse"}
            >
              {minimized ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            <button
              onClick={onDismiss}
              className="p-1 rounded-md hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors"
              title="Dismiss"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Panel body */}
        {!minimized && (
          <div className="px-3 py-2 max-h-[70vh] overflow-y-auto">
            {listingName && (
              <p className="text-xs text-muted-foreground font-medium mb-2 truncate px-1">
                {listingName}
              </p>
            )}
            <KitBody profile={profile} listingName={listingName} />
          </div>
        )}
      </div>
    </div>
  );
};

export default InstantApplicationKit;
