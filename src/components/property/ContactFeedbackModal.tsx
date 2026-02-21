import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Users } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyName: string;
  propertyAddress: string;
}

const ContactFeedbackModal = ({ open, onOpenChange, propertyName, propertyAddress }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState("");

  const handleSubmit = async () => {
    if (!email.trim() || !user) return;

    await supabase.from("property_contacts" as any).insert({
      property_name: propertyName,
      property_address: propertyAddress,
      contact_email: email.trim(),
      verified: false,
      source: "user_submitted",
    } as any);

    toast({ title: "Thanks!", description: "We'll verify this contact info." });
    onOpenChange(false);
    setEmail("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users size={18} className="text-primary" /> Did the property reply?
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          If the property replied from a different email, share it so future renters can reach them faster.
        </p>
        <Input
          type="email"
          placeholder="property@example.com"
          value={email}
          onChange={e => setEmail(e.target.value)}
        />
        <Button onClick={handleSubmit} disabled={!email.trim()} className="w-full bg-gradient-primary text-primary-foreground">
          Submit Email
        </Button>
      </DialogContent>
    </Dialog>
  );
};

export default ContactFeedbackModal;
