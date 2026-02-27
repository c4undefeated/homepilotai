import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Copy, Download, ClipboardList } from "lucide-react";
import type { RentalProfileData } from "@/hooks/useRentalProfile";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: RentalProfileData;
  propertyName?: string;
  onAddToApplications?: () => void;
}

export const generatePacketText = (p: RentalProfileData, propertyName?: string): string => {
  const section = (title: string) => `\n━━━ ${title} ━━━`;
  const line = (label: string, val: string | undefined) =>
    val ? `${label}: ${val}` : "";

  const parts = [
    "RENTAL APPLICATION INFORMATION",
    propertyName ? `For: ${propertyName}` : "",
    `Generated: ${new Date().toLocaleDateString()}`,

    section("PERSONAL INFORMATION"),
    line("Name", p.full_name),
    line("Email", p.email),
    line("Phone", p.phone),
    line("Date of Birth", p.date_of_birth),

    section("EMPLOYMENT & INCOME"),
    line("Employer", p.employer_name),
    line("Job Title", p.job_title),
    line("Employment Type", p.employment_type),
    p.monthly_income
      ? `Monthly Income: $${Number(p.monthly_income).toLocaleString()}`
      : "",
    line("Employer Phone", p.employer_phone),
    line("Employer Address", p.employer_address),

    section("RENTAL HISTORY"),
    line("Current Address", p.current_address),
    p.monthly_rent
      ? `Current Monthly Rent: $${Number(p.monthly_rent).toLocaleString()}`
      : "",
    line("Move-In Date", p.move_in_date),
    line("Current Landlord", p.current_landlord_name),
    line("Landlord Phone", p.current_landlord_phone),
    line("Landlord Email", p.current_landlord_email),
    line("Reason for Leaving", p.reason_for_leaving),
    line("Previous Address", p.previous_address),
    line("Previous Landlord", p.previous_landlord_name),
    line("Previous Landlord Phone", p.previous_landlord_phone),

    section("REFERENCES"),
    p.reference1_name
      ? `Reference 1: ${p.reference1_name}${p.reference1_relationship ? ` (${p.reference1_relationship})` : ""}`
      : "",
    p.reference1_name ? line("  Phone", p.reference1_phone) : "",
    p.reference1_name ? line("  Email", p.reference1_email) : "",
    p.reference2_name
      ? `Reference 2: ${p.reference2_name}${p.reference2_relationship ? ` (${p.reference2_relationship})` : ""}`
      : "",
    p.reference2_name ? line("  Phone", p.reference2_phone) : "",
    p.reference2_name ? line("  Email", p.reference2_email) : "",
  ];

  return parts.filter(Boolean).join("\n");
};

const ApplicationPacketDialog = ({
  open,
  onOpenChange,
  profile,
  propertyName,
  onAddToApplications,
}: Props) => {
  const { toast } = useToast();

  const handleCopyAll = async () => {
    const text = generatePacketText(profile, propertyName);
    await navigator.clipboard.writeText(text);
    toast({ title: "Copied!", description: "Full application info copied to clipboard" });
  };

  const handleDownload = () => {
    const text = generatePacketText(profile, propertyName);
    const slug = propertyName
      ? `-${propertyName.replace(/[^a-z0-9]/gi, "_").toLowerCase()}`
      : "";
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rental-application${slug}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Downloaded!", description: "Application packet saved as .txt" });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Application Packet Ready</DialogTitle>
        </DialogHeader>
        {propertyName && (
          <p className="text-sm font-medium text-foreground -mt-2">{propertyName}</p>
        )}
        <p className="text-sm text-muted-foreground">
          Copy your info or download your full packet to paste into apartment portals.
        </p>

        <div className="flex flex-col gap-3 mt-1">
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            onClick={handleCopyAll}
          >
            <Copy size={16} /> Copy All Application Info
          </Button>
          <Button
            variant="outline"
            className="w-full justify-start gap-2"
            onClick={handleDownload}
          >
            <Download size={16} /> Download Application Packet (.txt)
          </Button>

          {onAddToApplications && (
            <>
              <div className="relative my-1">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">also</span>
                </div>
              </div>
              <Button
                className="w-full bg-gradient-primary text-primary-foreground"
                onClick={() => {
                  onAddToApplications();
                  onOpenChange(false);
                }}
              >
                <ClipboardList size={16} className="mr-2" /> Track in Applications Pipeline
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ApplicationPacketDialog;
