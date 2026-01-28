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
    "gpt-4o-mini-realtime-preview-2024-12-17";
  const apiKey = searchParams.get("key");

  // 1. API Key Validation
  if (!apiKey) {
    return new Response("Missing API Key", { status: 401 });
  }

  // 2. Validate & Track Usage
  // We use valid API key to allow access.
  // Note: We are using the anon client. Ensure RLS allows update or this is a service role.
  // Ideally use RPC for atomic increment, but read-update is fine for low volume.
  const { data: customer, error: authError } = await supabase
    .from("customers")
    .select("id, usage_count, plan, openai_api_key, model")
    .eq("api_key", apiKey)
    .single();

  if (authError || !customer) {
    return new Response("Invalid API Key", { status: 401 });
  }

  // Determine which OpenAI API key to use
  const openaiKey = customer.openai_api_key || process.env.OPENAI_API_KEY;
  console.log("openaiKey", openaiKey);
  console.log("Customer configuration:", {
    id: customer.id,
    modelFromDB: customer.model,
    defaultModel: model,
    searchParamsModel: searchParams.get("model")
  });

  // Use model from customer setting or fallback to default
  const targetModel = customer.model || model;
  console.log("Using targetModel:", targetModel);

  if (!openaiKey) {
    return new Response("OpenAI API Key not configured", { status: 500 });
  }

  // Increment usage
  await supabase
    .from("customers")
    .update({ usage_count: (customer.usage_count || 0) + 1 })
    .eq("id", customer.id);

  // 3. Log Session Start
  const sessionId = crypto.randomUUID();
  const origin = req.headers.get("origin") || "unknown";

  await supabase.from("usage_logs").insert([
    {
      customer_id: customer.id,
      session_id: sessionId,
      origin_url: origin,
      created_at: new Date().toISOString(),
    },
  ]);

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
      "X-Session-Id": sessionId
    }
  });
}
