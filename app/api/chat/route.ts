import { OpenAI } from "openai";
import { NextRequest, NextResponse } from "next/server";

// Edge runtime is good for streaming
export const runtime = "edge";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: NextRequest) {
  try {
    const { messages, systemPrompt, model } = await req.json();

    const finalMessages = [
      { role: "system", content: systemPrompt || "You are a helpful assistant." },
      ...messages,
    ];

    const response = await openai.chat.completions.create({
      model: model || "gpt-4o-mini",
      messages: finalMessages,
      stream: true,
      max_tokens: 150, // Short answers for voice
    });

    // Convert OpenAI stream to Web ReadableStream
    const stream = new ReadableStream({
      async start(controller) {
        for await (const chunk of response) {
          const content = chunk.choices[0]?.delta?.content || "";
          if (content) {
            controller.enqueue(new TextEncoder().encode(content));
          }
        }
        controller.close();
      },
    });

    return new NextResponse(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
      },
    });
  } catch (error: any) {
    console.error("Chat error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
