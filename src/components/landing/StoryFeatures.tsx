import { motion } from "framer-motion";
import { Search, ClipboardList, Bell } from "lucide-react";

/* ── Fake UI Mockups ──────────────────────────────── */

const SearchMockup = () => (
  <div className="rounded-2xl bg-card border border-border shadow-card p-5 space-y-3">
    {/* Search bar */}
    <div className="flex items-center gap-2 p-3 rounded-xl bg-secondary/60 border border-border/60">
      <Search size={14} className="text-primary shrink-0" />
      <span className="text-sm text-muted-foreground">"2BR near downtown, under $1,400…"</span>
    </div>
    {/* Result cards */}
    {[
      { name: "The Oakwood", score: 94, price: "$1,350/mo", dist: "0.4mi downtown" },
      { name: "Metro Flats", score: 87, price: "$1,395/mo", dist: "0.6mi transit" },
      { name: "Riverside One", score: 81, price: "$1,280/mo", dist: "0.9mi downtown" },
    ].map((h) => (
      <div key={h.name} className="flex items-center justify-between p-3 rounded-xl bg-secondary/30 border border-border/40">
        <div>
          <p className="text-sm font-semibold text-foreground">{h.name}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{h.price} · {h.dist}</p>
        </div>
        <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/15 border border-primary/20">
          <span className="text-xs font-bold text-primary">{h.score}</span>
          <span className="text-[10px] text-primary/70">/100</span>
        </div>
      </div>
    ))}
  </div>
);

const PipelineMockup = () => {
  const columns = [
    { label: "Saved", color: "border-border/50 bg-secondary/20", items: ["Park Ave", "Elm St"] },
    { label: "Applied", color: "border-primary/20 bg-primary/5", items: ["Metro Flats"] },
    { label: "Tour Set", color: "border-accent/20 bg-accent/5", items: ["The Oakwood"] },
  ];
  return (
    <div className="rounded-2xl bg-card border border-border shadow-card p-5">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4">Applications Pipeline</p>
      <div className="grid grid-cols-3 gap-3">
        {columns.map((col) => (
          <div key={col.label} className={`rounded-xl border p-3 ${col.color} space-y-2`}>
            <p className="text-xs font-semibold text-muted-foreground">{col.label}</p>
            {col.items.map((item) => (
              <div key={item} className="p-2 rounded-lg bg-card border border-border/50 text-xs text-foreground font-medium">
                {item}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

const LeasesMockup = () => (
  <div className="rounded-2xl bg-card border border-border shadow-card p-5 space-y-3">
    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Lease Intelligence</p>

    {/* Renewal alert */}
    <div className="flex items-start gap-3 p-3 rounded-xl bg-primary/8 border border-primary/20">
      <Bell size={16} className="text-primary mt-0.5 shrink-0" />
      <div>
        <p className="text-sm font-semibold text-foreground">90 days to renewal</p>
        <p className="text-xs text-muted-foreground mt-0.5">Now is the best time to compare market rates</p>
      </div>
    </div>

    {/* Rent comparison */}
    <div className="p-3 rounded-xl bg-secondary/40 border border-border/50">
      <div className="flex justify-between items-center mb-2">
        <p className="text-xs text-muted-foreground">Your rent</p>
        <p className="text-sm font-bold text-foreground">$1,450</p>
      </div>
      <div className="flex justify-between items-center mb-3">
        <p className="text-xs text-muted-foreground">Market avg</p>
        <p className="text-sm font-bold text-accent">$1,380</p>
      </div>
      <div className="h-1.5 rounded-full bg-border/60 overflow-hidden">
        <div className="h-full rounded-full bg-gradient-primary" style={{ width: "68%" }} />
      </div>
    </div>

    {/* Reminders */}
    <div className="space-y-1.5">
      {["90-day renewal reminder ✓", "60-day reminder set", "30-day reminder set"].map((r) => (
        <div key={r} className="flex items-center gap-2 text-xs text-muted-foreground">
          <div className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" />
          {r}
        </div>
      ))}
    </div>
  </div>
);

/* ── Story Feature Sections ───────────────────────── */

const sections = [
  {
    icon: Search,
    tag: "AI Home Finder",
    headline: "Find the best homes, faster than ever.",
    body: "Stop drowning in browser tabs. Describe what you want in plain English — budget, location, vibe — and our AI scans thousands of listings, scores each neighborhood, estimates your commute, and surfaces the hidden gems you'd never find alone.",
    keywords: ["AI", "smarter"],
    Mockup: SearchMockup,
    flip: false,
  },
  {
    icon: ClipboardList,
    tag: "Applications Dashboard",
    headline: "Stay organized while you move.",
    body: "One clean dashboard tracks every application from first inquiry to signed lease. Build a shareable rental profile once and reuse it everywhere. Know exactly where you stand at every stage — no more guessing, no more spreadsheets.",
    keywords: ["organized"],
    Mockup: PipelineMockup,
    flip: true,
  },
  {
    icon: Bell,
    tag: "Lease Intelligence",
    headline: "Never miss a deadline again.",
    body: "LivifyHome watches your lease so you don't have to. Automatic reminders at 90, 60, and 30 days before renewal. Real-time rent comparison against the market. Know if you're overpaying — and negotiate with data, not hope.",
    keywords: ["stress-free"],
    Mockup: LeasesMockup,
    flip: false,
  },
];

const StoryFeatures = () => {
  return (
    <section id="features" className="py-24 md:py-36 bg-gradient-subtle">
      <div className="container space-y-28 md:space-y-40">
        {sections.map((s, i) => (
          <motion.div
            key={s.tag}
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, delay: 0.05 }}
            className={`flex flex-col gap-12 md:gap-16 ${s.flip ? "md:flex-row-reverse" : "md:flex-row"} items-center`}
          >
            {/* Text side */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/20 flex items-center justify-center shadow-glow-sm">
                  <s.icon size={18} className="text-primary" />
                </div>
                <span className="text-xs font-semibold text-primary uppercase tracking-[0.15em]">{s.tag}</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-display font-bold text-foreground mb-5 tracking-tight leading-tight">
                {s.headline.split(new RegExp(`(${s.keywords.join("|")})`, "gi")).map((part, j) =>
                  s.keywords.some(k => part.toLowerCase() === k.toLowerCase())
                    ? <span key={j} className="text-gradient-primary">{part}</span>
                    : part
                )}
              </h2>
              <p className="text-muted-foreground text-lg leading-relaxed">{s.body}</p>
            </div>

            {/* Mockup side */}
            <div className="flex-1 min-w-0 w-full">
              <s.Mockup />
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

export default StoryFeatures;
