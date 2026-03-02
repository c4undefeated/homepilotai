const stats = [
  { value: "10,000+", label: "Homes tracked" },
  { value: "500+", label: "Applications managed" },
  { value: "100%", label: "Built for renters" },
  { value: "🚀", label: "Growing every week" },
];

const SocialProofStrip = () => {
  return (
    <section className="border-y border-border/40 bg-secondary/20 backdrop-blur-sm py-8">
      <div className="container">
        <p className="text-center text-sm text-muted-foreground mb-7 font-medium tracking-wide uppercase">
          Trusted by modern renters across the U.S.
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((stat, i) => (
            <div key={i} className="text-center">
              <p className="font-display font-bold text-2xl md:text-3xl text-foreground tracking-tight">
                {stat.value}
              </p>
              <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default SocialProofStrip;
