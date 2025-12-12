import { OpenAI } from "openai";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "edge"; // Or nodejs, but edge is faster for proxying if supported. 
// Note: OpenAI Node SDK might have issues in edge runtime with FormData. 
// Let's stick to nodejs for safety with FormData and file handling if needed, 
// or use standard fetch. Actually, standard fetch in edge is fine. 
// But OpenAI SDK uses node-fetch or native fetch.
// Let's use nodejs runtime to be safe with file uploads and FormData parsing.
// Actually, Next.js App Router handles FormData well.
// Let's try nodejs to avoid edge limitations with some libraries.

// Revert to default runtime (nodejs) for better compatibility with OpenAI SDK file uploads
// export const runtime = "nodejs"; 

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Convert File to something OpenAI accepts
    // OpenAI SDK accepts File/Blob directly in browser, but in Node it might need a ReadStream or similar.
    // However, since we are in Next.js Server Action / Route Handler, 'file' is a standard Web API File.
    // The OpenAI SDK v4+ supports Web API File objects.

    const transcription = await openai.audio.transcriptions.create({
      file: file,
      model: "whisper-1",
      language: "en", // Optional: auto-detect or make configurable
    });

    return NextResponse.json({ text: transcription.text });
  } catch (error: any) {
    console.error("Transcription error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
