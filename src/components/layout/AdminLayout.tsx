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
      <aside className="hidden md:flex flex-col w-60 border-r border-border min-h-screen bg-card">
        <div className="p-4 border-b border-border">
          <button onClick={() => navigate("/dashboard")} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft size={16} /> Back to App
          </button>
        </div>
        <div className="p-4">
          <h2 className="font-display font-bold text-foreground text-lg">Admin Panel</h2>
          <p className="text-xs text-muted-foreground">Manage your platform</p>
        </div>
        <nav className="flex-1 px-3 space-y-1">
          {adminNav.map(item => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                location.pathname === item.path
                  ? "bg-primary/10 text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              <item.icon size={18} />
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      {/* Mobile nav */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 bg-background/90 backdrop-blur-lg border-b border-border">
        <div className="flex items-center justify-between px-4 h-12">
          <button onClick={() => navigate("/dashboard")} className="text-sm text-muted-foreground">
            <ArrowLeft size={16} />
          </button>
          <span className="font-display font-bold text-foreground text-sm">Admin</span>
          <div className="w-4" />
        </div>
        <div className="flex overflow-x-auto px-2 pb-2 gap-1">
          {adminNav.map(item => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs transition-colors ${
                location.pathname === item.path
                  ? "bg-primary/10 text-primary font-semibold"
                  : "text-muted-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main content */}
      <main className="flex-1 p-6 md:p-8 max-w-5xl md:pt-8 pt-24">
        <div className="mb-6">
          <h1 className="text-2xl font-display font-bold text-foreground">{title}</h1>
          {subtitle && <p className="text-muted-foreground mt-1">{subtitle}</p>}
        </div>
        {children}
      </main>
    </div>
  );
};

export default AdminLayout;
