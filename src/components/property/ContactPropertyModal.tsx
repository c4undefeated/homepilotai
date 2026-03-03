import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Mail, MessageSquare } from "lucide-react";
import CheckAvailabilityModal from "./CheckAvailabilityContent";
import AskQuestionContent from "./AskQuestionContent";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyName: string;
  propertyAddress: string;
  propertyEmail?: string;
  defaultTab?: string;
}

const ContactPropertyModal = ({ open, onOpenChange, propertyName, propertyAddress, propertyEmail, defaultTab = "availability" }: Props) => {
  const [tab, setTab] = useState(defaultTab === "tour" ? "availability" : defaultTab);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Contact Property</DialogTitle>
        </DialogHeader>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full grid grid-cols-2">
            <TabsTrigger value="availability" className="text-xs gap-1">
              <Mail size={14} /> Availability
            </TabsTrigger>
            <TabsTrigger value="question" className="text-xs gap-1">
              <MessageSquare size={14} /> Question
            </TabsTrigger>
          </TabsList>

          <TabsContent value="availability">
            <CheckAvailabilityModal
              propertyName={propertyName}
              propertyAddress={propertyAddress}
              propertyEmail={propertyEmail}
              onDone={() => onOpenChange(false)}
            />
          </TabsContent>
          <TabsContent value="question">
            <AskQuestionContent
              propertyName={propertyName}
              propertyAddress={propertyAddress}
              propertyEmail={propertyEmail}
              onDone={() => onOpenChange(false)}
            />
          </TabsContent>
        </Tabs>

        <p className="text-xs text-muted-foreground text-center mt-2">
          LivifyHome opens your email app so you contact properties directly.
        </p>
      </DialogContent>
    </Dialog>
  );
};

export default ContactPropertyModal;
