import { supabase } from "@/lib/supabase";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
    try {
        const { sessionId, duration, inputTokens, outputTokens, transcript, audioUrl } = await req.json();

        if (!sessionId) {
            return NextResponse.json({ error: "Session ID required" }, { status: 400 });
        }

        // Generate summary if transcript exists
        let summary = null;
        if (transcript && Array.isArray(transcript) && transcript.length > 0) {
            try {
                const transcriptText = transcript
                    .map((m: any) => `${m.role}: ${m.content}`)
                    .join("\n");

                const response = await fetch("https://api.openai.com/v1/chat/completions", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
                    },
                    body: JSON.stringify({
                        model: "gpt-4o-mini",
                        messages: [
                            {
                                role: "system",
                                content: "Summarize the following conversation in 1-2 concise sentences. The summary MUST ALWAYS be in English, regardless of the language used in the conversation.",
                            },
                            {
                                role: "user",
                                content: transcriptText,
                            },
                        ],
                        max_tokens: 100,
                    }),
                });

                if (response.ok) {
                    const data = await response.json();
                    summary = data.choices[0]?.message?.content?.trim();
                } else {
                    console.error("OpenAI summarization error:", await response.text());
                }
            } catch (sumErr) {
                console.error("Summarization failed:", sumErr);
            }
        }

        // Update the usage log with final stats
        // We try to update everything, but fall back if the schema isn't updated yet
        const updateData: any = {
            duration_seconds: duration,
            input_tokens: inputTokens,
            output_tokens: outputTokens,
            transcript: transcript,
            audio_url: audioUrl,
            summary: summary,
        };

        let { error } = await supabase
            .from("usage_logs")
            .update(updateData)
            .eq("session_id", sessionId);

        if (error) {
            // Fallback: try without audio_url and summary
            delete updateData.audio_url;
            delete updateData.summary;

            const { error: fallbackError } = await supabase
                .from("usage_logs")
                .update(updateData)
                .eq("session_id", sessionId);

            error = fallbackError;
        }

        if (error) {
            console.error("Error updating usage log:", error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        // Incremental update for demo sessions
        try {
            const { data: logEntry } = await supabase
                .from("usage_logs")
                .select("demo_token, is_demo")
                .eq("session_id", sessionId)
                .single();

            if (logEntry && logEntry.is_demo && logEntry.demo_token) {
                // Call RPC to increment or fetch-then-update
                // Fallback to fetch-update since rpc might not exist
                const { data: demoSession } = await supabase
                    .from("demo_sessions")
                    .select("total_usage_seconds")
                    .eq("token", logEntry.demo_token)
                    .single();

                if (demoSession) {
                    const currentTotal = demoSession.total_usage_seconds || 0;
                    const newTotal = currentTotal + duration;
                    await supabase
                        .from("demo_sessions")
                        .update({ total_usage_seconds: newTotal })
                        .eq("token", logEntry.demo_token);
                }
            }
        } catch (demoUpdateError) {
            console.error("Failed to update demo total usage:", demoUpdateError);
        }

        return NextResponse.json({ success: true });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
