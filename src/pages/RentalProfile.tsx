import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useRentalProfile, emptyProfile, type RentalProfileData } from "@/hooks/useRentalProfile";
import { generatePacketText } from "@/components/ApplicationPacketDialog";
import AppShell from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  UserCheck,
  Copy,
  Download,
  Save,
  Loader2,
  CheckCircle2,
  ArrowRight,
  User,
  Briefcase,
  Home,
  Users,
} from "lucide-react";

const EMPLOYMENT_TYPES = [
  "Full-Time",
  "Part-Time",
  "Self-Employed",
  "Contract",
  "Unemployed",
  "Retired",
  "Student",
];

const sectionCopyText = {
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

const CopyButton = ({
  getText,
  label = "Copy",
}: {
  getText: () => string;
  label?: string;
}) => {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const text = getText();
    if (!text.replace(/━.*━/g, "").trim()) {
      toast({ title: "Nothing to copy", description: "Fill in this section first." });
      return;
    }
    await navigator.clipboard.writeText(text);
    setCopied(true);
    toast({ title: "Copied!", description: `${label} copied to clipboard` });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleCopy}
      className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
    >
      {copied ? (
        <CheckCircle2 size={14} className="text-accent" />
      ) : (
        <Copy size={14} />
      )}
      {copied ? "Copied" : "Copy"}
    </Button>
  );
};

const Field = ({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) => (
  <div>
    <label className="text-sm font-medium text-foreground mb-1 block">{label}</label>
    <Input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder || label}
      className="rounded-xl"
    />
  </div>
);

const RentalProfile = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = (location.state as any)?.returnTo as string | undefined;

  const { profile, loading, save, hasProfile } = useRentalProfile();
  const [form, setForm] = useState<RentalProfileData>(emptyProfile);
  const [saving, setSaving] = useState(false);

  // Hydrate form once profile loads
  useEffect(() => {
    if (profile) setForm(profile);
    else if (user?.email) setForm((f) => ({ ...f, email: user.email || "" }));
  }, [profile, user]);

  const set = (key: keyof RentalProfileData) => (val: string) =>
    setForm((f) => ({ ...f, [key]: val }));

  const handleSave = async () => {
    if (!form.full_name.trim()) {
      toast({ title: "Name required", description: "Please enter your full name.", variant: "destructive" });
      return;
    }
    setSaving(true);
    const error = await save(form);
    setSaving(false);
    if (error) {
      toast({ title: "Error saving", description: (error as any).message, variant: "destructive" });
    } else {
      toast({ title: "Profile saved!", description: "Your rental profile is ready to use." });
      if (returnTo) navigate(returnTo);
    }
  };

  const handleDownloadPacket = () => {
    const text = generatePacketText(form);
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rental-application-packet.txt";
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Downloaded!", description: "Application packet saved." });
  };

  if (loading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      {/* Header */}
      <div className="flex items-start justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
            <UserCheck className="text-primary" size={24} /> Rental Profile
          </h1>
          <p className="text-muted-foreground mt-1">
            Fill in once — copy &amp; paste into any apartment portal instantly.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {hasProfile && (
            <Badge className="bg-accent/10 text-accent border-accent/20 gap-1">
              <CheckCircle2 size={12} /> Profile Complete
            </Badge>
          )}
        </div>
      </div>

      {/* returnTo banner */}
      {returnTo && (
        <Card className="p-4 mb-6 border-primary/20 bg-primary/5">
          <p className="text-sm text-primary font-medium flex items-center gap-2">
            <UserCheck size={16} />
            Complete your profile to speed up your application flow.
            <ArrowRight size={14} />
          </p>
        </Card>
      )}

      {/* ── Personal Info ── */}
      <Card className="p-5 mb-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-semibold text-foreground flex items-center gap-2">
            <User size={18} className="text-primary" /> Personal Info
          </h2>
          <CopyButton
            label="Personal Info"
            getText={() => sectionCopyText.personal(form)}
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Full Name *" value={form.full_name} onChange={set("full_name")} placeholder="Jane Smith" />
          <Field label="Email" value={form.email} onChange={set("email")} placeholder="jane@example.com" type="email" />
          <Field label="Phone" value={form.phone} onChange={set("phone")} placeholder="(555) 123-4567" />
          <Field label="Date of Birth" value={form.date_of_birth} onChange={set("date_of_birth")} placeholder="MM/DD/YYYY" />
        </div>
      </Card>

      {/* ── Employment & Income ── */}
      <Card className="p-5 mb-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-semibold text-foreground flex items-center gap-2">
            <Briefcase size={18} className="text-primary" /> Employment &amp; Income
          </h2>
          <CopyButton
            label="Employment info"
            getText={() => sectionCopyText.employment(form)}
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Employer Name" value={form.employer_name} onChange={set("employer_name")} placeholder="Acme Corp" />
          <Field label="Job Title" value={form.job_title} onChange={set("job_title")} placeholder="Software Engineer" />
          <div>
            <label className="text-sm font-medium text-foreground mb-1 block">Employment Type</label>
            <Select value={form.employment_type} onValueChange={set("employment_type")}>
              <SelectTrigger className="rounded-xl">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                {EMPLOYMENT_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Field
            label="Monthly Income"
            value={form.monthly_income}
            onChange={set("monthly_income")}
            placeholder="5000"
            type="number"
          />
          <Field label="Employer Phone" value={form.employer_phone} onChange={set("employer_phone")} placeholder="(555) 987-6543" />
          <Field label="Employer Address" value={form.employer_address} onChange={set("employer_address")} placeholder="123 Main St, City, State" />
        </div>
      </Card>

      {/* ── Rental History ── */}
      <Card className="p-5 mb-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-semibold text-foreground flex items-center gap-2">
            <Home size={18} className="text-primary" /> Rental History
          </h2>
          <CopyButton
            label="Rental history"
            getText={() => sectionCopyText.history(form)}
          />
        </div>

        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Current Residence</p>
        <div className="grid sm:grid-cols-2 gap-4 mb-5">
          <div className="sm:col-span-2">
            <Field label="Current Address" value={form.current_address} onChange={set("current_address")} placeholder="456 Oak Ave, City, State" />
          </div>
          <Field label="Monthly Rent" value={form.monthly_rent} onChange={set("monthly_rent")} placeholder="1200" type="number" />
          <Field label="Move-In Date" value={form.move_in_date} onChange={set("move_in_date")} placeholder="01/2022" />
          <Field label="Current Landlord Name" value={form.current_landlord_name} onChange={set("current_landlord_name")} placeholder="John Doe" />
          <Field label="Landlord Phone" value={form.current_landlord_phone} onChange={set("current_landlord_phone")} placeholder="(555) 111-2222" />
          <div className="sm:col-span-2">
            <Field label="Landlord Email" value={form.current_landlord_email} onChange={set("current_landlord_email")} placeholder="landlord@example.com" type="email" />
          </div>
          <div className="sm:col-span-2">
            <Field label="Reason for Leaving" value={form.reason_for_leaving} onChange={set("reason_for_leaving")} placeholder="Looking for more space" />
          </div>
        </div>

        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Previous Residence</p>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Field label="Previous Address" value={form.previous_address} onChange={set("previous_address")} placeholder="789 Pine St, City, State" />
          </div>
          <Field label="Previous Landlord Name" value={form.previous_landlord_name} onChange={set("previous_landlord_name")} placeholder="Jane Smith" />
          <Field label="Previous Landlord Phone" value={form.previous_landlord_phone} onChange={set("previous_landlord_phone")} placeholder="(555) 333-4444" />
        </div>
      </Card>

      {/* ── References ── */}
      <Card className="p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-semibold text-foreground flex items-center gap-2">
            <Users size={18} className="text-primary" /> References
          </h2>
          <CopyButton
            label="References"
            getText={() => sectionCopyText.references(form)}
          />
        </div>

        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Reference 1</p>
        <div className="grid sm:grid-cols-2 gap-4 mb-5">
          <Field label="Full Name" value={form.reference1_name} onChange={set("reference1_name")} placeholder="Alex Johnson" />
          <Field label="Relationship" value={form.reference1_relationship} onChange={set("reference1_relationship")} placeholder="Colleague" />
          <Field label="Phone" value={form.reference1_phone} onChange={set("reference1_phone")} placeholder="(555) 000-1111" />
          <Field label="Email" value={form.reference1_email} onChange={set("reference1_email")} placeholder="alex@example.com" type="email" />
        </div>

        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Reference 2</p>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Full Name" value={form.reference2_name} onChange={set("reference2_name")} placeholder="Maria Garcia" />
          <Field label="Relationship" value={form.reference2_relationship} onChange={set("reference2_relationship")} placeholder="Friend" />
          <Field label="Phone" value={form.reference2_phone} onChange={set("reference2_phone")} placeholder="(555) 000-2222" />
          <Field label="Email" value={form.reference2_email} onChange={set("reference2_email")} placeholder="maria@example.com" type="email" />
        </div>
      </Card>

      {/* ── Action Bar ── */}
      <div className="flex flex-col sm:flex-row gap-3 pb-6">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="flex-1 bg-gradient-primary text-primary-foreground rounded-xl h-11"
        >
          {saving ? (
            <Loader2 className="animate-spin mr-2" size={16} />
          ) : (
            <Save size={16} className="mr-2" />
          )}
          {saving ? "Saving…" : "Save Profile"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={handleDownloadPacket}
          className="flex-1 rounded-xl h-11"
        >
          <Download size={16} className="mr-2" /> Download Application Packet
        </Button>
      </div>
    </AppShell>
  );
};

export default RentalProfile;
