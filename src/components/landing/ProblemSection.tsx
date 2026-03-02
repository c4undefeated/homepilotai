import { motion } from "framer-motion";
import { Globe, FileText, Clock } from "lucide-react";

const problems = [
  {
    icon: Globe,
    title: "Searching everywhere",
    body: "Zillow tabs. Apartment sites. Notes. Screenshots. You're managing a second job just to find a home.",
  },
  {
    icon: FileText,
    title: "Applications are stressful",
    body: "Copy-pasting the same information again and again. Every landlord wants the same forms filled out differently.",
  },
  {
    icon: Clock,
    title: "Deadlines sneak up on you",
    body: "Rent increases. Lease renewals. Missed notices. By the time you realise, it's already too late.",
  },
];

const ProblemSection = () => {
  return (
    <section className="py-24 md:py-36 bg-background">
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-14"
        >
          <p className="text-xs font-semibold text-destructive/80 uppercase tracking-[0.15em] mb-4">
            The problem
          </p>
          <h2 className="text-4xl md:text-5xl font-display font-bold text-foreground tracking-tight">
            Renting today is chaotic.
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-5 mb-16">
          {problems.map((p, i) => (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="p-7 rounded-2xl bg-card border border-destructive/15 shadow-card"
            >
              <div className="w-11 h-11 rounded-xl bg-destructive/10 border border-destructive/20 flex items-center justify-center mb-5">
                <p.icon size={20} className="text-destructive/70" />
              </div>
              <h3 className="font-display font-semibold text-foreground text-base mb-2 tracking-tight">
                {p.title}
              </h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{p.body}</p>
            </motion.div>
          ))}
        </div>

        {/* Solution divider */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="relative"
        >
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-border/50" />
          </div>
          <div className="relative flex justify-center">
            <p className="bg-background px-8 text-lg md:text-xl font-display font-semibold text-center">
              LivifyHome turns renting into a{" "}
              <span className="text-gradient-primary">guided journey.</span>
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default ProblemSection;
