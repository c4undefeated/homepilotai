import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import dashboardPreview from "@/assets/dashboard-preview.png";

const HeroSection = () => {
  return (
    <section className="relative pt-32 pb-20 md:pt-44 md:pb-36 overflow-hidden bg-gradient-hero">
      {/* Ambient orbs — background atmosphere */}
      <div className="absolute top-16 left-1/3 w-[500px] h-[500px] bg-primary/15 rounded-full blur-[140px] pointer-events-none animate-float-slow" />
      <div
        className="absolute top-24 right-1/4 w-[350px] h-[350px] rounded-full blur-[110px] pointer-events-none animate-glow-pulse"
        style={{ background: "hsl(292 85% 57% / 0.12)" }}
      />

      <div className="container relative">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65 }}
          className="max-w-3xl mx-auto text-center"
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-8">
            <Sparkles size={13} />
            Your AI Rental Companion
          </div>

          {/* Headline */}
          <h1 className="text-5xl md:text-[4.5rem] lg:text-[5.5rem] font-display font-bold text-foreground mb-6 leading-[1.05] tracking-tight">
            Live smarter.{" "}
            <span className="text-gradient-primary">Rent better.</span>
            <br className="hidden sm:block" />
            Move with confidence.
          </h1>

          {/* Subheadline */}
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            LivifyHome is your{" "}
            <span className="text-gradient-primary font-medium">AI</span>{" "}
            rental companion — find the best homes, track applications, manage rent and bills, and never miss a lease deadline again.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/signup">
              <Button variant="hero" size="lg" className="text-base px-9 shadow-glow">
                Get Started Free
                <ArrowRight size={17} />
              </Button>
            </Link>
            <a href="#how-it-works">
              <Button variant="hero-outline" size="lg" className="text-base px-9">
                See How It Works
              </Button>
            </a>
          </div>
        </motion.div>

        {/* Dashboard preview with animated AI aura glow */}
        <motion.div
          initial={{ opacity: 0, y: 52 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.35 }}
          className="mt-20 max-w-5xl mx-auto relative"
        >
          {/* Multi-color floating glow — purple → pink → blue */}
          <div
            className="absolute -inset-10 -z-10 animate-float-slow pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse 70% 55% at 50% 65%, hsl(270 80% 62% / 0.4) 0%, hsl(292 85% 57% / 0.25) 30%, hsl(210 80% 60% / 0.18) 60%, transparent 80%)",
              filter: "blur(52px)",
            }}
          />
          <div
            className="absolute -inset-4 -z-10 animate-glow-pulse pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse 55% 45% at 50% 70%, hsl(245 85% 66% / 0.22) 0%, transparent 70%)",
              filter: "blur(36px)",
            }}
          />

          {/* Preview frame */}
          <div
            className="rounded-2xl border border-border/60 shadow-card-hover p-2 overflow-hidden"
            style={{ background: "hsl(222 28% 9%)" }}
          >
            <img
              src={dashboardPreview}
              alt="LivifyHome AI Dashboard showing apartment listings, map view, and bill tracking"
              className="rounded-xl w-full"
              loading="lazy"
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
