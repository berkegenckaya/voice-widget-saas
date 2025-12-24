import { supabase } from "@/lib/supabase";
import { NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";

export async function POST(req: Request) {
    try {
        const formData = await req.formData();
        const file = formData.get("file") as File;

        if (!file) {
            return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
        }

        const fileName = `${uuidv4()}.webm`;
        const filePath = `recordings/${fileName}`;

        // Upload to Supabase Storage
        // IMPORTANT: Make sure the 'conversations' bucket exists and is public
        const { data, error } = await supabase.storage
            .from("conversations")
            .upload(filePath, file, {
                contentType: "audio/webm",
                cacheControl: "3600",
                upsert: false,
            });

        if (error) {
            console.error("Storage upload error:", error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
            .from("conversations")
            .getPublicUrl(filePath);

        return NextResponse.json({ url: publicUrl });
    } catch (err: any) {
        console.error("Upload API error:", err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
