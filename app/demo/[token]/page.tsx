import DemoClient from "./DemoClient";

// Helper to get demo config from local DB
async function getDemoConfig(token: string) {
  try {
    const { supabase } = await import("@/lib/supabase");
    const { data, error } = await supabase
      .from("demo_sessions")
      .select("*")
      .eq("token", token)
      .single();

    if (error || !data) {
      console.error(`Demo fetch failed for token ${token}`, error);
      return { error: `Not found` };
    }

    // Map local DB columns to expected config format
    // Use demo-specific prompt if available, fallback to customer's system prompt
    const customer = data.customers as any;

    return {
      token: data.token,
      url: data.url,
      leadIdentifier: data.lead_identifier,
      primary_color: data.primary_color,
      screenshot_url: data.screenshot_url,
      expiresAt: data.expires_at,
      total_usage_seconds: data.total_usage_seconds || 0,
      prompt:
        data.prompt ||
        customer?.system_prompt ||
        "You are a helpful AI assistant.",
      greeting_message: customer?.greeting_message,
    };
  } catch (err: any) {
    console.error("Demo fetch error:", err.message);
    return { error: "Connection failed" };
  }
}

export default async function DemoPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const result = await getDemoConfig(token);

  if (!result || result.error) {
    return (
      <div
        style={{ padding: 48, textAlign: "center", fontFamily: "sans-serif" }}
      >
        <h1 style={{ color: "#ef4444" }}>Demo Not Found</h1>
        <p style={{ color: "#6b7280" }}>
          {result?.error || "The demo might have expired or doesn't exist."}
        </p>
        <p style={{ fontSize: "12px", marginTop: 24, color: "#9ca3af" }}>
          Token: {token}
        </p>
      </div>
    );
  }

  return <DemoClient token={token} cfg={result} />;
}
