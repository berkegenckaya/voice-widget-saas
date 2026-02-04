import DemoClient from "./DemoClient";

async function getDemoConfig(token: string) {
  const base = process.env.DEMO_BUILDER_BASE_URL;
  if (!base) {
    console.error("DEMO_BUILDER_BASE_URL not set");
    return { error: "Configuration error" };
  }

  try {
    const res = await fetch(`${base}/v1/demos/${token}`, { cache: "no-store" });
    if (!res.ok) {
      console.error(`Demo fetch failed: ${res.status} for token ${token}`);
      return { error: `Not found (${res.status})` };
    }
    return res.json();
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
