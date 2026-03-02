import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";

const plans = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    description: "Get started with the essentials",
    features: [
      "AI-powered home search",
      "Save favorites",
      "Compare homes",
      "Basic pipeline (Saved → Contacted → Tour)",
      "Contact 1 property/week",
    ],
    cta: "Get Started Free",
    variant: "hero-outline" as const,
    popular: false,
  },
  {
    name: "LivifyHome Pro",
    price: "$6",
    period: "/month",
    description: "Unlock the full LivifyHome experience",
    features: [
      "Everything in Free",
      "Unlimited property inquiries",
      "Full application pipeline",
      "Tour reminders & notes",
      "Moving planner",
      "Rent & bills tracker",
      "Roommate split tools",
      "Lease renewal alerts",
      "Priority support",
    ],
    cta: "Upgrade to Pro",
    variant: "hero" as const,
    popular: true,
  },
];

const PricingSection = () => {
  return (
    <section id="pricing" className="py-24 md:py-36 bg-background">
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <p className="text-xs font-semibold text-primary uppercase tracking-[0.15em] mb-4">Simple pricing</p>
          <h2 className="text-4xl md:text-5xl font-display font-bold text-foreground tracking-tight">
            Start free, upgrade when ready
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className={`relative p-8 rounded-2xl border shadow-card ${
                plan.popular
                  ? "border-primary/40 bg-card shadow-[0_0_0_1px_hsl(245_85%_66%_/_0.15),0_8px_40px_hsl(222_50%_2%_/_0.7),0_0_40px_-12px_hsl(245_85%_66%_/_0.25)]"
                  : "border-border bg-card"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-primary text-white text-xs font-semibold shadow-glow-sm">
                  Most Popular
                </div>
              )}
              <h3 className="font-display font-bold text-xl text-foreground tracking-tight">{plan.name}</h3>
              <p className="text-muted-foreground text-sm mt-1">{plan.description}</p>
              <div className="mt-7 mb-7">
                <span className="text-5xl font-display font-bold text-foreground">{plan.price}</span>
                <span className="text-muted-foreground text-sm ml-1.5">{plan.period}</span>
              </div>
              <ul className="space-y-3 mb-8">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-3 text-sm text-foreground/90">
                    <Check size={15} className="mt-0.5 text-accent shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link to="/signup">
                <Button variant={plan.variant} className="w-full" size="lg">
                  {plan.cta}
                </Button>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PricingSection;
