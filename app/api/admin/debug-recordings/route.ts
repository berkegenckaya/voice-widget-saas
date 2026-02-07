import { supabase } from "@/lib/supabase";
import { NextResponse } from "next/server";

export async function GET() {
    const results: any = {};

    // Check usage_logs for audio_url
    try {
        const { error } = await supabase
            .from("usage_logs")
            .select("audio_url")
            .limit(1);
        results.usage_logs_audio_url = error ? `Missing: ${error.message}` : "Exists";
    } catch (e: any) {
        results.usage_logs_audio_url = `Error: ${e.message}`;
    }

    // Check usage_logs for transcript
    try {
        const { error } = await supabase
            .from("usage_logs")
            .select("transcript")
            .limit(1);
        results.usage_logs_transcript = error ? `Missing: ${error.message}` : "Exists";
    } catch (e: any) {
        results.usage_logs_transcript = `Error: ${e.message}`;
    }

    // Check usage_logs for demo_token
    try {
        const { error } = await supabase
            .from("usage_logs")
            .select("demo_token")
            .limit(1);
        results.usage_logs_demo_token = error ? `Missing: ${error.message}` : "Exists";
    } catch (e: any) {
        results.usage_logs_demo_token = `Error: ${e.message}`;
    }

    return NextResponse.json(results);
}
