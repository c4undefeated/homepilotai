import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Mail } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyName: string;
  propertyAddress: string;
  propertyEmail?: string;
}

const topics = [
  "Price & availability",
  "Move-in costs",
  "Lease terms",
  "Parking",
  "Pet policy",
  "Specials",
];

const CheckAvailabilityModal = ({ open, onOpenChange, propertyName, propertyAddress, propertyEmail }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selected, setSelected] = useState<string[]>([]);
  const [customMsg, setCustomMsg] = useState("");
  const [useOther, setUseOther] = useState(false);
  const [consent, setConsent] = useState(false);
  const [moveTimeframe, setMoveTimeframe] = useState("As soon as possible");

  const toggle = (topic: string) =>
    setSelected(prev => prev.includes(topic) ? prev.filter(t => t !== topic) : [...prev, topic]);

  const handleSend = async () => {
    if (!consent || (!selected.length && !useOther)) return;

    const allTopics = [...selected, ...(useOther && customMsg ? [customMsg] : [])].join("\n- ");

    const subject = encodeURIComponent(`Availability Inquiry — ${propertyName}`);
    const body = encodeURIComponent(
      `Hello ${propertyName} Team,\n\nI found your property on LivifyHome and I'm interested in availability.\n\nProperty:\n${propertyName}\n${propertyAddress}\n\nMy Questions:\n- ${allTopics}\n\nMove-in timeframe:\n${moveTimeframe}\n\nThank you.\nSent via LivifyHome`
    );

    const email = propertyEmail || "";
    const mailto = `mailto:${email}?subject=${subject}&body=${body}`;
    window.open(mailto, "_blank");

    // Create inquiry record
    if (user) {
      await supabase.from("inquiries" as any).insert({
        user_id: user.id,
        property_name: propertyName,
        property_address: propertyAddress,
        inquiry_type: "availability",
        message_content: allTopics,
        contact_status: propertyEmail ? "contact_found" : "no_contact",
        contact_email_used: propertyEmail || null,
        status: "new",
      } as any);

      // Add to applications pipeline as "contacted"
      await supabase.from("applications").insert({
        user_id: user.id,
        home_title: propertyName,
        address: propertyAddress,
        status: "contacted" as any,
      });
    }

    toast({ title: "Email app opened!", description: "Complete sending in your email app." });
    onOpenChange(false);
    setSelected([]);
    setCustomMsg("");
    setUseOther(false);
    setConsent(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail size={18} className="text-primary" /> Check Availability
          </DialogTitle>
        </DialogHeader>

        <p className="text-sm text-muted-foreground mb-3">What would you like to ask about?</p>

        <div className="space-y-2 mb-4">
          {topics.map(topic => (
            <label key={topic} className="flex items-center gap-2 cursor-pointer text-sm">
              <Checkbox checked={selected.includes(topic)} onCheckedChange={() => toggle(topic)} />
              {topic}
            </label>
          ))}
          <label className="flex items-center gap-2 cursor-pointer text-sm">
            <Checkbox checked={useOther} onCheckedChange={(c) => setUseOther(!!c)} />
            Other
          </label>
          {useOther && (
            <Textarea
              placeholder="Type your custom question..."
              value={customMsg}
              onChange={e => setCustomMsg(e.target.value)}
              className="mt-1"
            />
          )}
        </div>

        <div className="mb-4">
          <label className="text-sm font-medium text-foreground">Move-in timeframe</label>
          <select
            className="w-full mt-1 rounded-md border border-border bg-background px-3 py-2 text-sm"
            value={moveTimeframe}
            onChange={e => setMoveTimeframe(e.target.value)}
          >
            <option>As soon as possible</option>
            <option>Within 30 days</option>
            <option>1-3 months</option>
            <option>3+ months</option>
            <option>Just exploring</option>
          </select>
        </div>

        <label className="flex items-start gap-2 text-xs text-muted-foreground mb-4 cursor-pointer">
          <Checkbox checked={consent} onCheckedChange={(c) => setConsent(!!c)} className="mt-0.5" />
          I agree to contact this property via my email app.
        </label>

        <Button
          onClick={handleSend}
          disabled={!consent || (!selected.length && !useOther)}
          className="w-full bg-gradient-primary text-primary-foreground"
        >
          <Mail size={16} className="mr-2" /> Open Email App
        </Button>
      </DialogContent>
    </Dialog>
  );
};

export default CheckAvailabilityModal;
