import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Calendar } from "lucide-react";

interface Props {
  propertyName: string;
  propertyAddress: string;
  propertyEmail?: string;
  onDone: () => void;
}

const ScheduleTourContent = ({ propertyName, propertyAddress, propertyEmail, onDone }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tourType, setTourType] = useState("In-person");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);

  const handleSend = async () => {
    if (!consent || !date || !time) return;
    const userName = user?.user_metadata?.display_name || user?.email?.split("@")[0] || "Renter";
    const userEmail = user?.email || "";
    const mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(propertyAddress)}`;
    
    let floorplanContext = "";
    try {
      const lastFp = sessionStorage.getItem("lastViewedFloorplan");
      if (lastFp) {
        const fp = JSON.parse(lastFp);
        floorplanContext = `\n\nInterested in:\n${fp.label}\nFloorplan link:\n${fp.url}\n`;
      }
    } catch {}
    
    const subject = encodeURIComponent(`Tour Request — ${propertyName}`);
    const body = encodeURIComponent(
      `Hello ${propertyName} Team,\n\nI would like to schedule a tour.\n\nProperty:\n${propertyName}\n${propertyAddress}\nGoogle Maps: ${mapsLink}\n\nTour Type:\n${tourType}\nPreferred Date:\n${date}\nPreferred Time:\n${time}\n${message ? `\nAdditional Message:\n${message}\n` : ""}${floorplanContext}\nMy Name:\n${userName}\nMy Email:\n${userEmail}\n\nThank you.\nSent via LivifyHome`
    );
    const email = propertyEmail || "";
    window.open(`mailto:${email}?subject=${subject}&body=${body}`, "_blank");

    if (user) {
      await supabase.from("inquiries").insert({
        user_id: user.id, property_name: propertyName, property_address: propertyAddress,
        inquiry_type: "tour", message_content: message || null, tour_type: tourType,
        tour_date: date, tour_time: time,
        contact_status: propertyEmail ? "contact_found" : "no_contact",
        contact_email_used: propertyEmail || null, status: "new",
      } as any);
      await supabase.from("applications").insert({
        user_id: user.id, home_title: propertyName, address: propertyAddress, status: "tour_requested" as any,
      });
    }
    toast({ title: "Email app opened!", description: "Complete sending in your email app." });
    onDone();
  };

  return (
    <div className="space-y-4 mt-2">
      <div>
        <label className="text-sm font-medium text-foreground">Tour Type</label>
        <select className="w-full mt-1 rounded-md border border-border bg-background px-3 py-2 text-sm" value={tourType} onChange={e => setTourType(e.target.value)}>
          <option>In-person</option>
          <option>Virtual</option>
        </select>
      </div>
      <div>
        <label className="text-sm font-medium text-foreground">Preferred Date</label>
        <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="mt-1" />
      </div>
      <div>
        <label className="text-sm font-medium text-foreground">Preferred Time</label>
        <Input type="time" value={time} onChange={e => setTime(e.target.value)} className="mt-1" />
      </div>
      <div>
        <label className="text-sm font-medium text-foreground">Optional Message</label>
        <Textarea placeholder="Any additional details..." value={message} onChange={e => setMessage(e.target.value)} className="mt-1" />
      </div>
      <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
        <Checkbox checked={consent} onCheckedChange={(c) => setConsent(!!c)} className="mt-0.5" />
        I agree to contact this property via my email app.
      </label>
      <Button onClick={handleSend} disabled={!consent || !date || !time} className="w-full bg-gradient-primary text-primary-foreground">
        <Calendar size={16} className="mr-2" /> Open Email App
      </Button>
    </div>
  );
};

export default ScheduleTourContent;
