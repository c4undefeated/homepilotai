import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="py-12 bg-foreground">
      <div className="container">
        <div className="grid md:grid-cols-4 gap-8 mb-10">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-gradient-primary flex items-center justify-center">
                <span className="text-primary-foreground font-display font-bold text-xs">LH</span>
              </div>
              <span className="font-display font-bold text-background">LivifyHome</span>
            </div>
            <p className="text-muted-foreground text-sm">
              Find, move, and live smarter.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-background text-sm mb-3">Product</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="/#features" className="hover:text-background transition-colors">Features</a></li>
              <li><Link to="/pricing" className="hover:text-background transition-colors">Pricing</Link></li>
              <li><a href="/#faq" className="hover:text-background transition-colors">FAQ</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-background text-sm mb-3">Legal</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link to="/terms" className="hover:text-background transition-colors">Terms of Service</Link></li>
              <li><Link to="/privacy" className="hover:text-background transition-colors">Privacy Policy</Link></li>
              <li><Link to="/refunds" className="hover:text-background transition-colors">Refund Policy</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-background text-sm mb-3">Support</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="mailto:support@livifyhome.com" className="hover:text-background transition-colors">Contact Us</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-muted-foreground/20 pt-6 text-center">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} LivifyHome. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
