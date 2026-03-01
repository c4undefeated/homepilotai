import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

/**
 * /auth/callback
 *
 * Landing page for Supabase email-confirmation links
 * (emailRedirectTo: `${origin}/auth/callback`).
 *
 * Supabase can redirect with either:
 *   - A URL hash containing the access/refresh tokens (implicit flow)
 *   - A `code` query parameter that must be exchanged (PKCE flow)
 *
 * We handle both, then route to onboarding or dashboard based on
 * the user's profile.
 */
const AuthCallback = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const finalize = async () => {
      // PKCE flow: exchange the authorization code for a session
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          // Code invalid or already used — send to login
          navigate("/login?verified=1", { replace: true });
          return;
        }
      }

      // Implicit flow: SDK auto-processes the hash fragment on init,
      // so getSession() will already have the session by this point.
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        // No session obtained — ask user to sign in manually
        navigate("/login?verified=1", { replace: true });
        return;
      }

      // Route based on onboarding status
      const { data: profile } = await supabase
        .from("profiles")
        .select("onboarding_completed")
        .eq("user_id", session.user.id)
        .single();

      if (profile?.onboarding_completed === false) {
        navigate("/onboarding", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    };

    finalize();
  }, [navigate]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
        <p className="text-sm text-muted-foreground">Finishing sign-in…</p>
      </div>
    </div>
  );
};

export default AuthCallback;
