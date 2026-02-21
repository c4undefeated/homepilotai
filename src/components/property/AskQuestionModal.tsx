import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { MessageSquare } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyName: string;
  propertyAddress: string;
  propertyEmail?: string;
}

const AskQuestionModal = ({ open, onOpenChange, propertyName, propertyAddress, propertyEmail }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [question, setQuestion] = useState("");
  const [consent, setConsent] = useState(false);

  const handleSend = async () => {
    if (!consent || !question.trim()) return;

    const subject = encodeURIComponent(`Question About ${propertyName}`);
    const body = encodeURIComponent(
      `Hello ${propertyName} Team,\n\nI have a question about your property listed on LivifyHome.\n\nProperty:\n${propertyName}\n${propertyAddress}\n\nMy Question:\n${question}\n\nThank you.\nSent via LivifyHome`
    );

    const email = propertyEmail || "";
    const mailto = `mailto:${email}?subject=${subject}&body=${body}`;
    window.open(mailto, "_blank");

    if (user) {
      await supabase.from("inquiries" as any).insert({
        user_id: user.id,
        property_name: propertyName,
        property_address: propertyAddress,
        inquiry_type: "question",
        message_content: question,
        contact_status: propertyEmail ? "contact_found" : "no_contact",
        contact_email_used: propertyEmail || null,
        status: "new",
      } as any);
    }

    toast({ title: "Email app opened!", description: "Complete sending in your email app." });
    onOpenChange(false);
    setQuestion("");
    setConsent(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare size={18} className="text-primary" /> Ask a Question
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <Textarea
            placeholder="Type your question about this property..."
            value={question}
            onChange={e => setQuestion(e.target.value)}
            className="min-h-[100px]"
          />

          <label className="flex items-start gap-2 text-xs text-muted-foreground cursor-pointer">
            <Checkbox checked={consent} onCheckedChange={(c) => setConsent(!!c)} className="mt-0.5" />
            I agree to contact this property via my email app.
          </label>

          <Button
            onClick={handleSend}
            disabled={!consent || !question.trim()}
            className="w-full bg-gradient-primary text-primary-foreground"
          >
            <MessageSquare size={16} className="mr-2" /> Open Email App
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AskQuestionModal;
