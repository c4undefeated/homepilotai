import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { CheckCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

const BillingSuccess = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!user) return;

    let attempts = 0;
    const maxAttempts = 8;

    const poll = setInterval(async () => {
      attempts++;
      const { data } = await supabase
        .from("profiles")
        .select("subscription_plan, subscription_status")
        .eq("user_id", user.id)
        .single();

      if (data?.subscription_plan === "pro" && data?.subscription_status === "active") {
        clearInterval(poll);
        setChecking(false);
        toast.success("Pro activated! 🎉");
        setTimeout(() => navigate("/dashboard"), 1500);
      } else if (attempts >= maxAttempts) {
        clearInterval(poll);
        setChecking(false);
        toast.info("Payment received — your Pro access will activate shortly.");
        setTimeout(() => navigate("/dashboard"), 2000);
      }
    }, 2000);

    return () => clearInterval(poll);
  }, [user, navigate]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-md w-full p-8 text-center">
        {checking ? (
          <>
            <Loader2 className="mx-auto text-primary animate-spin mb-4" size={40} />
            <h1 className="text-xl font-display font-bold text-foreground mb-2">Payment confirmed</h1>
            <p className="text-muted-foreground text-sm">Unlocking Pro…</p>
          </>
        ) : (
          <>
            <CheckCircle className="mx-auto text-accent mb-4" size={40} />
            <h1 className="text-xl font-display font-bold text-foreground mb-2">You're all set!</h1>
            <p className="text-muted-foreground text-sm">Redirecting to your dashboard…</p>
          </>
        )}
      </Card>
    </div>
  );
};

export default BillingSuccess;
