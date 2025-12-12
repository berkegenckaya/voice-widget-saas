import { NextRequest } from "next/server";

export const runtime = "edge";

export async function POST(req: NextRequest) {
  // İstemciden gelen HAM SDP (text)
  const offer = await req.text();

  // İstemci query'sinden model al (yoksa env / default)
  const { searchParams } = new URL(req.url);
  const model =
    searchParams.get("model") ||
    process.env.REALTIME_MODEL ||
    "gpt-4o-mini-realtime-preview-2024-12-17";

  const upstream = await fetch(
    `https://api.openai.com/v1/realtime?model=${encodeURIComponent(model)}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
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
  return new Response(answer, { headers: { "Content-Type": "application/sdp" } });
}
