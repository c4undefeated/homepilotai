import { motion } from "framer-motion";
import { Search, ClipboardList, Truck, LayoutDashboard, Bell } from "lucide-react";

const features = [
  {
    icon: Search,
    title: "Find the best homes faster",
    description: "Describe what you want in plain English. Our AI finds listings, scores neighborhoods, and spots hidden deals.",
  },
  {
    icon: ClipboardList,
    title: "Stay organized while moving",
    description: "Track applications, schedule tours, and see your pipeline from applied to approved — all in one place.",
  },
  {
    icon: Truck,
    title: "Manage rent and bills effortlessly",
    description: "Interactive moving planner with checklists, address change reminders, utility setup, and cost estimation.",
  },
  {
    icon: LayoutDashboard,
    title: "Never miss lease deadlines again",
    description: "Track rent, split bills with roommates, and get alerts before lease renewals and rent increases.",
  },
  {
    icon: Bell,
    title: "Become a smarter renter",
    description: "Lease intelligence alerts compare your rent to the market and remind you 90, 60, and 30 days before renewal.",
  },
];

const FeaturesSection = () => {
  return (
    <section id="features" className="py-24 md:py-36 bg-gradient-subtle">
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <p className="text-xs font-semibold text-primary uppercase tracking-[0.15em] mb-4">Everything you need</p>
          <h2 className="text-4xl md:text-5xl font-display font-bold text-foreground tracking-tight">
            Your entire renter journey, simplified
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="group p-7 rounded-2xl bg-card border border-border shadow-card hover:shadow-card-hover hover:border-border/80 transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/15 flex items-center justify-center mb-5 group-hover:bg-gradient-primary group-hover:border-transparent transition-all duration-300">
                <feature.icon size={22} className="text-primary group-hover:text-white transition-colors" />
              </div>
              <h3 className="text-base font-display font-semibold text-foreground mb-2 tracking-tight">{feature.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
