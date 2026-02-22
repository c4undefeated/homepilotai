import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { MessageSquare } from "lucide-react";

interface Props {
  propertyName: string;
  propertyAddress: string;
  propertyEmail?: string;
  onDone: () => void;
}

const AskQuestionContent = ({ propertyName, propertyAddress, propertyEmail, onDone }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [question, setQuestion] = useState("");
  const [consent, setConsent] = useState(false);

  const handleSend = async () => {
    if (!consent || !question.trim()) return;
    const mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(propertyAddress)}`;
    
    let floorplanContext = "";
    try {
      const lastFp = sessionStorage.getItem("lastViewedFloorplan");
      if (lastFp) {
        const fp = JSON.parse(lastFp);
        floorplanContext = `\n\nInterested in:\n${fp.label}\nFloorplan link:\n${fp.url}\n`;
      }
    } catch {}
    
    const subject = encodeURIComponent(`Question About ${propertyName}`);
    const body = encodeURIComponent(
      `Hello ${propertyName} Team,\n\nI have a question about your property listed on LivifyHome.\n\nProperty:\n${propertyName}\n${propertyAddress}\nGoogle Maps: ${mapsLink}\n\nMy Question:\n${question}${floorplanContext}\n\nThank you.\nSent via LivifyHome`
    );
    const email = propertyEmail || "";
    window.open(`mailto:${email}?subject=${subject}&body=${body}`, "_blank");

    if (user) {
      await supabase.from("inquiries").insert({
        user_id: user.id, property_name: propertyName, property_address: propertyAddress,
        inquiry_type: "question", message_content: question,
        contact_status: propertyEmail ? "contact_found" : "no_contact",
        contact_email_used: propertyEmail || null, status: "new",
      } as any);
    }
    toast({ title: "Email app opened!", description: "Complete sending in your email app." });
    onDone();
  };

  return (
    <div className="space-y-4 mt-2">
      <Textarea placeholder="Type your question about this property..." value={question} onChange={e => setQuestion(e.target.value)} className="min-h-[100px]" />
      <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
        <Checkbox checked={consent} onCheckedChange={(c) => setConsent(!!c)} className="mt-0.5" />
        I agree to contact this property via my email app.
      </label>
      <Button onClick={handleSend} disabled={!consent || !question.trim()} className="w-full bg-gradient-primary text-primary-foreground">
        <MessageSquare size={16} className="mr-2" /> Open Email App
      </Button>
    </div>
  );
};

export default AskQuestionContent;
