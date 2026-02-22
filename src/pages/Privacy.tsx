const Privacy = () => (
  <div className="min-h-screen bg-background">
    <div className="container max-w-3xl py-16 px-4">
      <h1 className="text-3xl font-display font-bold text-foreground mb-8">Privacy Policy</h1>
      <div className="prose prose-sm text-muted-foreground space-y-6">
        <p>LivifyHome collects limited data necessary to operate the service.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Data Collected</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>Email address</li>
          <li>Account preferences</li>
          <li>Saved homes and application data</li>
          <li>Usage analytics</li>
          <li>Device and browser information</li>
        </ul>

        <h2 className="text-lg font-semibold text-foreground mt-8">How Data Is Used</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>Provide and improve the service</li>
          <li>Send reminders and notifications</li>
          <li>Provide customer support</li>
          <li>Analyze usage trends</li>
        </ul>

        <h2 className="text-lg font-semibold text-foreground mt-8">Payments</h2>
        <p>Payments are processed by third-party providers such as Stripe. LivifyHome does not store full payment details.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Data Sharing</h2>
        <p>We do not sell personal data. Data may be shared with trusted providers for hosting, analytics, payments, and email delivery.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Data Retention</h2>
        <p>Data is retained while accounts remain active. Users may request deletion at any time.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">User Rights</h2>
        <p>Users may request access or deletion of their data via: <a href="mailto:support@livifyhome.com" className="text-primary hover:underline">support@livifyhome.com</a></p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Security</h2>
        <p>We use industry-standard security measures.</p>

        <h2 className="text-lg font-semibold text-foreground mt-8">Updates</h2>
        <p>We may update this policy periodically.</p>
      </div>
    </div>
  </div>
);

export default Privacy;
