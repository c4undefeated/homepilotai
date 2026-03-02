import { ReactNode } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { LayoutDashboard, Users, HeadsetIcon, Crown, Activity, ArrowLeft, MessageSquare, Building } from "lucide-react";

const adminNav = [
  { icon: LayoutDashboard, label: "Overview", path: "/admin" },
  { icon: Users, label: "Users", path: "/admin/users" },
  { icon: MessageSquare, label: "Inquiries", path: "/admin/inquiries" },
  { icon: Building, label: "Listings Console", path: "/admin/listings" },
  { icon: HeadsetIcon, label: "Support Team", path: "/admin/support" },
  { icon: Crown, label: "Subscriptions", path: "/admin/subscriptions" },
  { icon: Activity, label: "Activity Logs", path: "/admin/activity" },
];

const AdminLayout = ({ children, title, subtitle }: { children: ReactNode; title: string; subtitle?: string }) => {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside
        className="hidden md:flex flex-col w-60 min-h-screen border-r border-sidebar-border"
        style={{ background: "hsl(var(--sidebar-background))" }}
      >
        <div className="p-4 border-b border-sidebar-border">
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft size={15} /> Back to App
          </button>
        </div>
        <div className="px-4 pt-5 pb-3">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-6 h-6 rounded-md bg-gradient-primary flex items-center justify-center shadow-glow-sm">
              <span className="text-white font-display font-bold text-[10px]">LH</span>
            </div>
            <h2 className="font-display font-bold text-foreground text-base tracking-tight">Admin Panel</h2>
          </div>
          <p className="text-xs text-muted-foreground pl-8">Platform management</p>
        </div>
        <nav className="flex-1 px-3 space-y-0.5 pb-4">
          {adminNav.map(item => {
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 ${
                  isActive
                    ? "bg-primary/15 text-primary font-semibold ring-1 ring-primary/20"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                }`}
              >
                <item.icon size={17} className={isActive ? "text-primary" : ""} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Mobile nav */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 glass-nav border-b border-border/50">
        <div className="flex items-center justify-between px-4 h-12">
          <button
            onClick={() => navigate("/dashboard")}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft size={16} />
          </button>
          <span className="font-display font-bold text-foreground text-sm tracking-tight">Admin</span>
          <div className="w-4" />
        </div>
        <div className="flex overflow-x-auto px-2 pb-2 gap-1">
          {adminNav.map(item => {
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs transition-all duration-200 ${
                  isActive
                    ? "bg-primary/15 text-primary font-semibold ring-1 ring-primary/20"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main content */}
      <main className="flex-1 p-6 md:p-10 max-w-5xl md:pt-10 pt-28">
        <div className="mb-8">
          <h1 className="text-3xl font-display font-bold text-foreground tracking-tight">{title}</h1>
          {subtitle && <p className="text-muted-foreground mt-1.5 text-base">{subtitle}</p>}
        </div>
        {children}
      </main>
    </div>
  );
};

export default AdminLayout;
