import { motion } from "framer-motion";
import { MessageSquare, LayoutDashboard, Home } from "lucide-react";

const steps = [
  {
    number: "01",
    icon: MessageSquare,
    title: "Tell LivifyHome what you want",
    body: "Search naturally using AI. Describe your ideal home in plain English — price, location, must-haves — and we do the rest.",
  },
  {
    number: "02",
    icon: LayoutDashboard,
    title: "Track and apply in one dashboard",
    body: "Save homes, manage applications, and move through every stage of the rental process in a single organized workspace.",
  },
  {
    number: "03",
    icon: Home,
    title: "Move in stress-free",
    body: "Get automatic reminders, track rent and bills, manage your lease, and stay one step ahead — long after you've signed.",
  },
];

const HowItWorks = () => {
  return (
    <section id="how-it-works" className="py-24 md:py-36 bg-background">
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <p className="text-xs font-semibold text-primary uppercase tracking-[0.15em] mb-4">Simple process</p>
          <h2 className="text-4xl md:text-5xl font-display font-bold text-foreground tracking-tight">
            Get started in 3 simple steps
          </h2>
        </motion.div>

        <div className="relative">
          {/* Connector line — desktop only */}
          <div className="hidden md:block absolute top-12 left-[calc(16.67%+1.5rem)] right-[calc(16.67%+1.5rem)] h-px bg-gradient-to-r from-primary/20 via-primary/40 to-primary/20" />

          <div className="grid md:grid-cols-3 gap-8 md:gap-6">
            {steps.map((step, i) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.12 }}
                className="flex flex-col items-center text-center"
              >
                {/* Step number circle with icon */}
                <div className="relative mb-7">
                  <div className="w-24 h-24 rounded-2xl bg-card border border-border shadow-card flex items-center justify-center group">
                    <step.icon size={32} className="text-primary" />
                  </div>
                  <div className="absolute -top-3 -right-3 w-7 h-7 rounded-full bg-gradient-primary flex items-center justify-center shadow-glow-sm">
                    <span className="text-white text-[10px] font-bold font-display">{step.number}</span>
                  </div>
                </div>

                <h3 className="font-display font-semibold text-foreground text-lg mb-3 tracking-tight">
                  {step.title}
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed max-w-64">
                  {step.body}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
