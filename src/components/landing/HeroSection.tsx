import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import dashboardPreview from "@/assets/dashboard-preview.png";

const HeroSection = () => {
  return (
    <section className="relative pt-32 pb-20 md:pt-44 md:pb-36 overflow-hidden bg-gradient-hero">
      {/* Ambient glow orbs */}
      <div className="absolute top-16 left-1/3 w-96 h-96 bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-32 right-1/4 w-72 h-72 bg-violet-500/15 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[600px] h-48 bg-primary/10 rounded-full blur-[80px] pointer-events-none" />

      <div className="container relative">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mx-auto text-center"
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-8">
            <Sparkles size={13} />
            Built for modern renters
          </div>

          {/* Headline */}
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-display font-bold text-foreground mb-6 leading-[1.05] tracking-tight">
            Find, Move, and{" "}
            <br className="hidden sm:block" />
            Live Smarter —{" "}
            <span className="text-gradient-primary">with AI</span>
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            LivifyHome helps renters discover the best homes, manage rent and bills, and plan moves effortlessly.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/signup">
              <Button variant="hero" size="lg" className="text-base px-9 h-13">
                Get Started Free
                <ArrowRight size={17} />
              </Button>
            </Link>
            <a href="#features">
              <Button variant="hero-outline" size="lg" className="text-base px-9 h-13">
                See How It Works
              </Button>
            </a>
          </div>
        </motion.div>

        {/* Dashboard preview */}
        <motion.div
          initial={{ opacity: 0, y: 48 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.3 }}
          className="mt-20 max-w-4xl mx-auto"
        >
          <div className="rounded-2xl border border-border/60 shadow-card-hover p-2 overflow-hidden"
            style={{ background: "hsl(222 28% 9%)" }}>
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
