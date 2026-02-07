import { NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";

export const runtime = "edge";

export async function POST(req: NextRequest) {
  // İstemciden gelen HAM SDP (text)
  const offer = await req.text();

  // İstemci query'sinden model ve apiKey al
  const { searchParams } = new URL(req.url);
  const model =
    searchParams.get("model") ||
    process.env.REALTIME_MODEL ||
    "gpt-realtime-mini-2025-12-15";
  const apiKey = searchParams.get("key");
  const demoToken = searchParams.get("demoToken");

  let customerId: string | null = null;
  let openaiKey = process.env.OPENAI_API_KEY;
  let targetModel = model;

  // 1. API Key or Demo Token Validation
  if (demoToken) {
    const { data: demo, error: demoError } = await supabase
      .from('demo_sessions')
      .select('customer_id, expires_at, url, lead_identifier')
      .eq('token', demoToken)
      .single();

    if (demoError || !demo) {
      return new Response("Invalid Demo Token", { status: 401 });
    }

    if (demo.expires_at && new Date(demo.expires_at) < new Date()) {
      return new Response("Demo Token Expired", { status: 401 });
    }

    customerId = demo.customer_id;
    (req as any).demoMetadata = {
      url: demo.url,
      leadIdentifier: demo.lead_identifier,
      isDemo: true
    };
  } else if (apiKey) {
    // 2. Validate Real Customer API Key
    const { data: customer, error: authError } = await supabase
      .from("customers")
      .select("id, usage_count, plan, openai_api_key, model")
      .eq("api_key", apiKey)
      .single();

    if (authError || !customer) {
      return new Response("Invalid API Key", { status: 401 });
    }

    customerId = customer.id;
    openaiKey = customer.openai_api_key || process.env.OPENAI_API_KEY;
    targetModel = customer.model || model;

    // Increment usage for real customers
    await supabase
      .from("customers")
      .update({ usage_count: (customer.usage_count || 0) + 1 })
      .eq("id", customer.id);
  } else {
    return new Response("Missing API Key or Demo Token", { status: 401 });
  }

  if (!openaiKey) {
    return new Response("OpenAI API Key not configured", { status: 500 });
  }

  // 3. Log Session Start
  const sessionId = crypto.randomUUID();
  const origin = req.headers.get("origin") || "unknown";

  const metadata = (req as any).demoMetadata || {};

  const { error: logError } = await supabase.from("usage_logs").insert([
    {
      customer_id: customerId,
      session_id: sessionId,
      origin_url: metadata.url || origin,
      is_demo: metadata.isDemo || false,
      demo_url: metadata.url || null,
      lead_identifier: metadata.leadIdentifier || null,
      demo_token: demoToken || null,
      created_at: new Date().toISOString(),
    },
  ]);

  if (logError) {
    console.error("Failed to log session usage:", logError);
  }

  const upstream = await fetch(
    `https://api.openai.com/v1/realtime?model=${encodeURIComponent(targetModel)}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openaiKey}`,
        "OpenAI-Beta": "realtime=v1",
        "Content-Type": "application/sdp",
        Accept: "application/sdp",
      },
      body: offer,
    }
  );

  // Hata varsa JSON olarak geçir (Debug Panel'de net görün)
  if (!upstream.ok) {
    const text = await upstream.text();
    return new Response(
      JSON.stringify({
        upstreamStatus: upstream.status,
        contentType: upstream.headers.get("content-type"),
        body: text,
      }),
      { status: upstream.status, headers: { "Content-Type": "application/json" } }
    );
  }

  const answer = await upstream.text();
  return new Response(answer, {
    headers: {
      "Content-Type": "application/sdp",
      "X-Session-Id": sessionId,
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Pragma": "no-cache",
      "Expires": "0"
    }
  });
}
