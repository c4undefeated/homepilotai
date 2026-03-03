import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Calendar, MapPin } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyName: string;
  propertyAddress: string;
  leasingEmail?: string | null;
}

const TourRequestModal = ({ open, onOpenChange, propertyName, propertyAddress, leasingEmail }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tourType, setTourType] = useState("In-person");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!consent || !date || !time) return;
    setSending(true);

    const userName = user?.user_metadata?.display_name || user?.email?.split("@")[0] || "Renter";
    const userEmail = user?.email || "";
    const mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(propertyAddress)}`;

    // Log to DB before opening email app
    if (user) {
      await supabase.from("inquiries").insert({
        user_id: user.id,
        property_name: propertyName,
        property_address: propertyAddress,
        inquiry_type: "tour",
        message_content: message || null,
        tour_type: tourType,
        tour_date: date,
        tour_time: time,
        contact_status: leasingEmail ? "contact_found" : "no_contact",
        contact_email_used: leasingEmail || null,
        status: "new",
      } as any);

      // Add to pipeline (deduplicated by title+user)
      const { data: existing } = await supabase
        .from("applications")
        .select("id")
        .eq("user_id", user.id)
        .eq("home_title", propertyName)
        .maybeSingle();
      if (!existing) {
        await supabase.from("applications").insert({
          user_id: user.id,
          home_title: propertyName,
          address: propertyAddress,
          status: "tour_requested" as any,
        });
      }
    }

    // Open email app
    const subject = encodeURIComponent(`Tour Request — ${propertyName}`);
    const body = encodeURIComponent(
      `Hello ${propertyName} Team,\n\nI would like to schedule a tour.\n\nProperty:\n${propertyName}\n${propertyAddress}\nGoogle Maps: ${mapsLink}\n\nTour Type:\n${tourType}\nPreferred Date:\n${date}\nPreferred Time:\n${time}\n${message ? `\nAdditional Message:\n${message}\n` : ""}\nMy Name:\n${userName}\nMy Email:\n${userEmail}\n\nThank you.\nSent via LivifyHome`
    );
    window.open(`mailto:${leasingEmail || ""}?subject=${subject}&body=${body}`, "_blank");

    toast({ title: "Email app opened!", description: "Complete sending in your email app." });
    setSending(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar size={18} className="text-primary" /> Request a Tour
          </DialogTitle>
        </DialogHeader>

        <div className="flex items-start gap-2 p-3 rounded-xl bg-primary/5 border border-primary/15 mb-2">
          <MapPin size={14} className="text-primary shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">{propertyName}</p>
            <p className="text-xs text-muted-foreground truncate">{propertyAddress}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-foreground">Tour Type</label>
            <select
              className="w-full mt-1 rounded-xl border border-border bg-background px-3 py-2 text-sm"
              value={tourType}
              onChange={e => setTourType(e.target.value)}
            >
              <option>In-person</option>
              <option>Virtual</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-foreground">Preferred Date</label>
              <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Preferred Time</label>
              <Input type="time" value={time} onChange={e => setTime(e.target.value)} className="mt-1" />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-foreground">Optional Message</label>
            <Textarea
              placeholder="Any additional details..."
              value={message}
              onChange={e => setMessage(e.target.value)}
              className="mt-1"
            />
          </div>
          <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
            <Checkbox checked={consent} onCheckedChange={c => setConsent(!!c)} className="mt-0.5" />
            I agree to contact this property via my email app. LivifyHome will track this request in your applications.
          </label>
          <Button
            onClick={handleSend}
            disabled={!consent || !date || !time || sending}
            className="w-full bg-gradient-primary text-primary-foreground"
          >
            <Calendar size={16} className="mr-2" />
            {sending ? "Sending..." : "Send Tour Request"}
          </Button>
          {!leasingEmail && (
            <p className="text-xs text-muted-foreground text-center">
              No leasing email on file — the email recipient will be blank. You can add it manually.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TourRequestModal;
