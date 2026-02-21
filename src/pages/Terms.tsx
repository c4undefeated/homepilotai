const Terms = () => (
  <div className="min-h-screen bg-background">
    <div className="container max-w-3xl py-16 px-4">
      <h1 className="text-3xl font-display font-bold text-foreground mb-8">Terms of Service</h1>
      <div className="prose prose-sm text-muted-foreground space-y-6">
        <p>Welcome to LivifyHome. These Terms of Service ("Terms") govern your use of the LivifyHome website, web application, and related services (the "Service") operated by LivifyHome ("we", "our", or "us").</p>
        <p>By creating an account or using the Service, you agree to these Terms.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Description of Service</h2>
        <p>LivifyHome provides a software platform that helps renters search for homes, organize applications, plan moves, track rent and bills, and receive reminders and insights related to renting and moving. LivifyHome is not a real estate broker, landlord, property manager, or financial advisor.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Eligibility</h2>
        <p>You must be at least 18 years old to use the Service.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">User Accounts</h2>
        <p>Users are responsible for maintaining the confidentiality of their account and all activity under their account. We may suspend or terminate accounts that violate these Terms.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Subscription & Billing</h2>
        <p>LivifyHome offers a paid subscription plan ("Pro").</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>Subscriptions renew automatically</li>
          <li>Users may cancel anytime from billing settings</li>
          <li>Cancellation stops future billing but does not refund prior charges</li>
          <li>Access continues until the end of the billing period</li>
        </ul>
        <p>Payments are processed by third-party providers such as Paddle.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">No Professional Advice</h2>
        <p>LivifyHome provides informational tools only. Users must independently verify housing, lease, and financial decisions.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Acceptable Use</h2>
        <p>Users agree not to misuse the platform, attempt unauthorized access, reverse engineer the service, or upload malicious content.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Intellectual Property</h2>
        <p>All software and branding belong to LivifyHome.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Disclaimer</h2>
        <p>The Service is provided "as is" without warranties.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Limitation of Liability</h2>
        <p>LivifyHome is not liable for indirect or consequential damages resulting from use of the Service.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Changes</h2>
        <p>We may update these Terms at any time.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Contact</h2>
        <p><a href="mailto:support@livifyhome.com" className="text-primary hover:underline">support@livifyhome.com</a></p>
      </div>
    </div>
  </div>
);

export default Terms;
