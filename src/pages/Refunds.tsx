const Refunds = () => (
  <div className="min-h-screen bg-background">
    <div className="container max-w-3xl py-16 px-4">
      <h1 className="text-3xl font-display font-bold text-foreground mb-8">Refund & Cancellation Policy</h1>
      <div className="prose prose-sm text-muted-foreground space-y-6">
        <p>LivifyHome Pro is billed monthly.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Cancellation</h2>
        <p>Users may cancel anytime from Billing settings. Access continues until the end of the billing period.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Refunds</h2>
        <p>Because LivifyHome is a digital software service:</p>
        <ul className="list-disc pl-6 space-y-1">
          <li>Payments are generally non-refundable</li>
          <li>Partial billing periods are not refunded</li>
        </ul>
        <p>If a charge was made in error, contact support.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Billing Contact</h2>
        <p><a href="mailto:support@livifyhome.com" className="text-primary hover:underline">support@livifyhome.com</a></p>
      </div>
    </div>
  </div>
);

export default Refunds;
