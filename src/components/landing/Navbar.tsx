import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { Link } from "react-router-dom";

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass-nav border-b border-border/40">
      <div className="container flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center shadow-glow-sm">
            <span className="text-white font-display font-bold text-sm">LH</span>
          </div>
          <span className="font-display font-bold text-lg text-foreground tracking-tight">LivifyHome</span>
        </Link>

        <div className="hidden md:flex items-center gap-8">
          <a href="/#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Features</a>
          <Link to="/pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Pricing</Link>
          <a href="/#faq" className="text-sm text-muted-foreground hover:text-foreground transition-colors">FAQ</a>
        </div>

        <div className="hidden md:flex items-center gap-3">
          <Link to="/login">
            <Button variant="ghost" size="sm">Log in</Button>
          </Link>
          <Link to="/signup">
            <Button variant="hero" size="sm">Get Started Free</Button>
          </Link>
        </div>

        <button
          className="md:hidden text-muted-foreground hover:text-foreground transition-colors"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden glass border-b border-border/40 px-6 pb-5 pt-2 space-y-3">
          <a href="/#features" className="block text-sm text-muted-foreground hover:text-foreground transition-colors py-1" onClick={() => setMobileOpen(false)}>Features</a>
          <Link to="/pricing" className="block text-sm text-muted-foreground hover:text-foreground transition-colors py-1" onClick={() => setMobileOpen(false)}>Pricing</Link>
          <a href="/#faq" className="block text-sm text-muted-foreground hover:text-foreground transition-colors py-1" onClick={() => setMobileOpen(false)}>FAQ</a>
          <div className="flex gap-2 pt-2">
            <Link to="/login"><Button variant="ghost" size="sm">Log in</Button></Link>
            <Link to="/signup"><Button variant="hero" size="sm">Get Started</Button></Link>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
