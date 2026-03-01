import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Mail, ArrowRight, RefreshCw } from "lucide-react";

const CheckEmail = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const email: string = (location.state as any)?.email ?? "";
  const [resending, setResending] = useState(false);

  const handleResend = async () => {
    if (!email) return;
    setResending(true);
    const { error } = await supabase.auth.resend({ type: "signup", email });
    setResending(false);
    if (error) toast.error(error.message || "Failed to resend email");
    else toast.success("Confirmation email resent! Check your inbox.");
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center">
              <span className="text-primary-foreground font-display font-bold text-sm">LH</span>
            </div>
            <span className="font-display font-bold text-lg text-foreground">LivifyHome</span>
          </Link>
        </div>

        {/* Icon */}
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
            <Mail size={28} className="text-primary" />
          </div>
        </div>

        {/* Heading */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-display font-bold text-foreground">Check your email</h1>
          {email ? (
            <p className="text-sm text-muted-foreground mt-2">
              We sent a confirmation link to{" "}
              <span className="font-medium text-foreground">{email}</span>.
              <br />
              Click the link to verify your account and get started.
            </p>
          ) : (
            <p className="text-sm text-muted-foreground mt-2">
              We sent a confirmation link to your email address.
              <br />
              Click the link to verify your account and get started.
            </p>
          )}
        </div>

        {/* Spam hint */}
        <p className="text-xs text-center text-muted-foreground mb-6 px-2">
          Don't see it? Check your <span className="font-medium">spam or junk</span> folder.
          Emails can take a minute or two to arrive.
        </p>

        {/* Actions */}
        <div className="space-y-3">
          <Button
            className="w-full"
            onClick={() => navigate("/login?verified=1")}
          >
            <ArrowRight size={16} className="mr-2" />
            I already confirmed — Continue to sign in
          </Button>

          <Button
            variant="outline"
            className="w-full"
            onClick={handleResend}
            disabled={resending || !email}
          >
            {resending ? (
              <RefreshCw size={16} className="mr-2 animate-spin" />
            ) : (
              <RefreshCw size={16} className="mr-2" />
            )}
            {resending ? "Sending…" : "Resend confirmation email"}
          </Button>
        </div>

        <p className="text-center text-sm text-muted-foreground mt-6">
          Wrong email?{" "}
          <Link to="/signup" className="text-primary font-medium hover:underline">
            Sign up again
          </Link>
        </p>
      </div>
    </div>
  );
};

export default CheckEmail;
