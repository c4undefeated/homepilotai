import { useCallback, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

// Load lemon.js once
let lemonLoaded = false;
function ensureLemonScript() {
  if (lemonLoaded) return;
  if (document.querySelector('script[src*="lemon.js"]')) { lemonLoaded = true; return; }
  const s = document.createElement("script");
  s.src = "https://assets.lemonsqueezy.com/lemon.js";
  s.defer = true;
  document.head.appendChild(s);
  lemonLoaded = true;
}

export const useLemonCheckout = () => {
  const { user } = useAuth();

  useEffect(() => {
    ensureLemonScript();
  }, []);

  const openCheckout = useCallback(async () => {
    if (!user) {
      toast.error("Please log in first.");
      return;
    }

    toast.info("Opening checkout…");

    try {
      const { data, error } = await supabase.functions.invoke("create-checkout", {
        method: "POST",
      });

      if (error) throw error;

      const checkoutUrl = data?.checkout_url;
      if (!checkoutUrl) throw new Error("No checkout URL returned");

      // Use Lemon Squeezy's global embed handler if available
      if ((window as any).LemonSqueezy) {
        (window as any).LemonSqueezy.Url.Open(checkoutUrl);
      } else {
        // Fallback: open in new tab
        window.open(checkoutUrl, "_blank");
      }
    } catch (e: any) {
      console.error("Checkout error:", e);
      toast.error("Could not open checkout. Please try again.");
    }
  }, [user]);

  return { openCheckout };
};
