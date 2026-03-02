import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="py-16 border-t border-border/50" style={{ background: "hsl(222 40% 4%)" }}>
      <div className="container">
        <div className="grid md:grid-cols-4 gap-10 mb-12">
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-7 h-7 rounded-lg bg-gradient-primary flex items-center justify-center shadow-glow-sm">
                <span className="text-white font-display font-bold text-xs">LH</span>
              </div>
              <span className="font-display font-bold text-foreground tracking-tight">LivifyHome</span>
            </div>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Find, move, and live smarter.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-foreground/80 text-sm mb-4 tracking-tight">Product</h4>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li><a href="/#features" className="hover:text-foreground transition-colors">Features</a></li>
              <li><Link to="/pricing" className="hover:text-foreground transition-colors">Pricing</Link></li>
              <li><a href="/#faq" className="hover:text-foreground transition-colors">FAQ</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-foreground/80 text-sm mb-4 tracking-tight">Legal</h4>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li><Link to="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link></li>
              <li><Link to="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link></li>
              <li><Link to="/refunds" className="hover:text-foreground transition-colors">Refund Policy</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-foreground/80 text-sm mb-4 tracking-tight">Support</h4>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li><a href="mailto:support@livifyhome.com" className="hover:text-foreground transition-colors">Contact Us</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border/30 pt-8 text-center">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} LivifyHome. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
