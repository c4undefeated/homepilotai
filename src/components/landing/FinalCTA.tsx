import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

const FinalCTA = () => {
  return (
    <section className="relative py-28 md:py-40 overflow-hidden">
      {/* Deep gradient background */}
      <div
        className="absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse 80% 70% at 50% 50%, hsl(245 85% 66% / 0.12) 0%, hsl(270 80% 62% / 0.08) 40%, transparent 70%), hsl(222 35% 6%)",
        }}
      />
      {/* Glow orb */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] animate-glow-pulse pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse, hsl(245 85% 66% / 0.18) 0%, transparent 70%)",
          filter: "blur(60px)",
        }}
      />

      <div className="container relative text-center">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <p className="text-xs font-semibold text-primary uppercase tracking-[0.15em] mb-6">
            Start today
          </p>
          <h2 className="text-4xl md:text-6xl font-display font-bold text-foreground tracking-tight mb-6 leading-tight">
            Ready to make renting{" "}
            <span className="text-gradient-primary">easier?</span>
          </h2>
          <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-xl mx-auto leading-relaxed">
            Start using LivifyHome today — it's free to begin.
          </p>

          <Link to="/signup">
            <Button
              variant="hero"
              size="lg"
              className="text-base px-12 h-14 shadow-glow text-lg"
            >
              Get Started Free
              <ArrowRight size={18} />
            </Button>
          </Link>
        </motion.div>
      </div>
    </section>
  );
};

export default FinalCTA;
