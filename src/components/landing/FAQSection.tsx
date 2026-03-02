import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { motion } from "framer-motion";

const faqs = [
  {
    q: "How does LivifyHome find homes?",
    a: "Just describe what you're looking for in plain English — like \"2 bed under $1500 near downtown\" — and our AI scans listings across major platforms, scores neighborhoods, estimates commutes, and flags hidden deals.",
  },
  {
    q: "Is LivifyHome really free?",
    a: "Yes! Home search, property details, favorites, and comparison features are completely free. Pro features like applications pipeline, bill splitting, lease alerts, and the moving planner are $6/month.",
  },
  {
    q: "Can I split bills with roommates?",
    a: "Absolutely. With Pro, invite roommates by email. Split rent and utilities, and track who's paid — all in one place.",
  },
  {
    q: "How do lease renewal alerts work?",
    a: "Enter your lease dates and we'll remind you at 90, 60, and 30 days before renewal. We also compare your rent to similar units so you can negotiate smarter.",
  },
  {
    q: "Does LivifyHome work on mobile?",
    a: "LivifyHome is a Progressive Web App. Add it to your home screen and it works just like a native app — fast, offline-capable, and always up to date.",
  },
  {
    q: "Is my data secure?",
    a: "Your data is encrypted in transit and at rest. We never sell your personal information. You can delete your account and all data at any time.",
  },
];

const FAQSection = () => {
  return (
    <section id="faq" className="py-24 md:py-36 bg-gradient-subtle">
      <div className="container max-w-3xl">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <p className="text-xs font-semibold text-primary uppercase tracking-[0.15em] mb-4">FAQ</p>
          <h2 className="text-4xl md:text-5xl font-display font-bold text-foreground tracking-tight">
            Frequently asked questions
          </h2>
        </motion.div>

        <Accordion type="single" collapsible className="space-y-2">
          {faqs.map((faq, i) => (
            <AccordionItem
              key={i}
              value={`faq-${i}`}
              className="bg-card border border-border rounded-2xl px-6 data-[state=open]:border-border/80 data-[state=open]:shadow-card transition-all duration-200"
            >
              <AccordionTrigger className="text-left text-foreground font-medium hover:no-underline py-5 text-base">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground leading-relaxed pb-5 text-[15px]">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
};

export default FAQSection;
