export default async function handler(req: any, res: any) {
  try {
    // Verify Vercel Cron authorization
    const authHeader = req.headers.authorization;
    const expected = `Bearer ${process.env.CRON_SECRET}`;

    if (authHeader !== expected) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Call Supabase Edge Function
    const response = await fetch(
      "https://kvepzyjtiiyljwavqhqz.supabase.co/functions/v1/check-saved-searches",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        }
      }
    );

    const text = await response.text();

    return res.status(response.status).send(text);

  } catch (error: any) {
    console.error("cron trigger error:", error);

    return res.status(500).json({
      error: error?.message || "Failed to call check-saved-searches"
    });
  }
}
