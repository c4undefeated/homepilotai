import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Check, Crown, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";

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
    ctaAction: "signup" as const,
    icon: Zap,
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
    ctaAction: "paddle" as const,
    icon: Crown,
    popular: true,
  },
];

const comparisonRows = [
  { feature: "AI home search", free: true, pro: true },
  { feature: "Save & compare homes", free: true, pro: true },
  { feature: "Property contacts per week", free: "1", pro: "Unlimited" },
  { feature: "Pipeline stages", free: "3 basic", pro: "All 8 stages" },
  { feature: "Tour reminders & notes", free: false, pro: true },
  { feature: "Moving planner", free: false, pro: true },
  { feature: "Rent & bills tracker", free: false, pro: true },
  { feature: "Roommate bill splitting", free: false, pro: true },
  { feature: "Lease renewal alerts", free: false, pro: true },
  { feature: "Rent market insights", free: false, pro: true },
  { feature: "Priority support", free: false, pro: true },
];

const faqs = [
  {
    q: "Can I cancel anytime?",
    a: "Yes — you can cancel your Pro subscription at any time from your Settings page. You'll keep access until the end of your current billing period.",
  },
  {
    q: "Is there a free trial?",
    a: "The Free plan is always free. You can explore core features before deciding to upgrade.",
  },
  {
    q: "How does billing work?",
    a: "Pro is billed monthly through our payment partner Paddle. You can manage your subscription from Settings.",
  },
  {
    q: "What payment methods are accepted?",
    a: "We accept all major credit/debit cards and PayPal via Paddle's secure checkout.",
  },
];

const Pricing = () => {
  const [agreed, setAgreed] = useState(false);

  const handleUpgrade = () => {
    if (!agreed) {
      toast.error("Please agree to the terms before proceeding.");
      return;
    }
    toast.info("Checkout initializing…", { description: "Paddle checkout will open shortly." });
    // Paddle checkout will be triggered here once configured.
    // Paddle.Checkout.open({ items: [{ priceId: PADDLE_PRO_PRICE_ID }] });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="pt-24 pb-20">
        {/* Header */}
        <div className="container text-center mb-16">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <p className="text-sm font-semibold text-primary uppercase tracking-wider mb-3">Simple pricing</p>
            <h1 className="text-3xl md:text-5xl font-display font-bold text-foreground mb-4">
              Start free, upgrade when ready
            </h1>
            <p className="text-muted-foreground max-w-lg mx-auto">
              Everything you need to find, move into, and manage your rental — all in one place.
            </p>
          </motion.div>
        </div>

        {/* Plan Cards */}
        <div className="container">
          <div className="grid md:grid-cols-2 gap-8 max-w-3xl mx-auto mb-8">
            {plans.map((plan, i) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.15 }}
                className={`relative p-8 rounded-2xl border ${
                  plan.popular
                    ? "border-primary shadow-soft bg-card"
                    : "border-border bg-card shadow-card"
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-primary text-primary-foreground text-xs font-semibold">
                    Most Popular
                  </div>
                )}
                <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center mb-4">
                  <plan.icon className="text-primary-foreground" size={20} />
                </div>
                <h2 className="font-display font-bold text-xl text-foreground">{plan.name}</h2>
                <p className="text-muted-foreground text-sm mt-1">{plan.description}</p>
                <div className="mt-6 mb-6">
                  <span className="text-4xl font-display font-bold text-foreground">{plan.price}</span>
                  <span className="text-muted-foreground text-sm ml-1">{plan.period}</span>
                </div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-3 text-sm text-foreground">
                      <Check size={16} className="mt-0.5 text-accent shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                {plan.ctaAction === "signup" ? (
                  <Link to="/signup">
                    <Button variant="hero-outline" className="w-full" size="lg">
                      {plan.cta}
                    </Button>
                  </Link>
                ) : (
                  <Button
                    variant="hero"
                    className="w-full"
                    size="lg"
                    onClick={handleUpgrade}
                  >
                    {plan.cta}
                  </Button>
                )}
              </motion.div>
            ))}
          </div>

          {/* Compliance Checkbox */}
          <div className="max-w-3xl mx-auto mb-20">
            <div className="flex items-start gap-3 p-4 rounded-xl border border-border bg-card">
              <Checkbox
                id="agree-terms"
                checked={agreed}
                onCheckedChange={(v) => setAgreed(v === true)}
                className="mt-0.5"
              />
              <label htmlFor="agree-terms" className="text-sm text-muted-foreground leading-relaxed cursor-pointer">
                I agree to the{" "}
                <Link to="/terms" className="text-primary underline">Terms of Service</Link>,{" "}
                <Link to="/privacy" className="text-primary underline">Privacy Policy</Link>, and acknowledge the{" "}
                <Link to="/refunds" className="text-primary underline">Refund &amp; Cancellation Policy</Link>.
              </label>
            </div>
          </div>

          {/* Comparison Table */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-3xl mx-auto mb-20"
          >
            <h2 className="text-2xl md:text-3xl font-display font-bold text-foreground text-center mb-8">
              Plan Comparison
            </h2>
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th className="text-left p-4 font-semibold text-foreground">Feature</th>
                      <th className="text-center p-4 font-semibold text-foreground">Free</th>
                      <th className="text-center p-4 font-semibold text-primary">Pro</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparisonRows.map((row) => (
                      <tr key={row.feature} className="border-b border-border last:border-0">
                        <td className="p-4 text-foreground">{row.feature}</td>
                        <td className="p-4 text-center">
                          {typeof row.free === "boolean" ? (
                            row.free ? (
                              <Check size={16} className="mx-auto text-accent" />
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )
                          ) : (
                            <span className="text-muted-foreground">{row.free}</span>
                          )}
                        </td>
                        <td className="p-4 text-center">
                          {typeof row.pro === "boolean" ? (
                            row.pro ? (
                              <Check size={16} className="mx-auto text-accent" />
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )
                          ) : (
                            <span className="font-medium text-foreground">{row.pro}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </motion.div>

          {/* FAQ */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-2xl mx-auto"
          >
            <h2 className="text-2xl md:text-3xl font-display font-bold text-foreground text-center mb-8">
              Frequently Asked Questions
            </h2>
            <div className="space-y-4">
              {faqs.map((faq) => (
                <Card key={faq.q} className="p-6">
                  <h3 className="font-display font-semibold text-foreground mb-2">{faq.q}</h3>
                  <p className="text-sm text-muted-foreground">{faq.a}</p>
                </Card>
              ))}
            </div>
            <p className="text-center text-sm text-muted-foreground mt-6">
              Have more questions?{" "}
              <a href="/#faq" className="text-primary underline">See all FAQs</a>{" "}
              or{" "}
              <a href="mailto:support@livifyhome.com" className="text-primary underline">contact us</a>.
            </p>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Pricing;
