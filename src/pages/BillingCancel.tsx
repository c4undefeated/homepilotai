import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { XCircle, ArrowLeft } from "lucide-react";

const BillingCancel = () => (
  <div className="min-h-screen bg-background flex items-center justify-center p-4">
    <Card className="max-w-md w-full p-8 text-center">
      <XCircle className="mx-auto text-muted-foreground mb-4" size={40} />
      <h1 className="text-xl font-display font-bold text-foreground mb-2">Checkout cancelled</h1>
      <p className="text-muted-foreground text-sm mb-6">No charges were made. You can upgrade anytime.</p>
      <div className="flex flex-col gap-2">
        <Link to="/pricing">
          <Button className="w-full bg-gradient-primary text-primary-foreground rounded-xl">
            Back to Pricing
          </Button>
        </Link>
        <Link to="/dashboard">
          <Button variant="ghost" className="w-full text-muted-foreground">
            <ArrowLeft size={14} className="mr-1" /> Go to Dashboard
          </Button>
        </Link>
      </div>
    </Card>
  </div>
);

export default BillingCancel;
