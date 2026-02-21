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
    <section id="features" className="py-20 md:py-32 bg-background">
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <p className="text-sm font-semibold text-primary uppercase tracking-wider mb-3">Everything you need</p>
          <h2 className="text-3xl md:text-5xl font-display font-bold text-foreground">
            Your entire renter journey, simplified
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="group p-6 rounded-2xl bg-card border border-border shadow-card hover:shadow-card-hover transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-gradient-primary group-hover:text-primary-foreground transition-all duration-300">
                <feature.icon size={22} className="text-primary group-hover:text-primary-foreground transition-colors" />
              </div>
              <h3 className="text-lg font-display font-semibold text-foreground mb-2">{feature.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
