import { supabase } from "@/lib/supabase";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
    try {
        const { sessionId, duration, inputTokens, outputTokens } = await req.json();

        if (!sessionId) {
            return NextResponse.json({ error: "Session ID required" }, { status: 400 });
        }

        // Update the usage log with final stats
        // We assume the initial log entry was created by the realtime API
        const { error } = await supabase
            .from("usage_logs")
            .update({
                duration_seconds: duration,
                input_tokens: inputTokens,
                output_tokens: outputTokens,
            })
            .eq("session_id", sessionId);

        if (error) {
            console.error("Error updating usage log:", error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ success: true });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
