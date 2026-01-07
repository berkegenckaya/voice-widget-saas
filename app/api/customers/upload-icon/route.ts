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

        // Validate file type
        if (!file.type.startsWith("image/")) {
            return NextResponse.json({ error: "File must be an image" }, { status: 400 });
        }

        const fileExt = file.name.split(".").pop();
        const fileName = `${uuidv4()}.${fileExt}`;
        const filePath = `icons/${fileName}`;

        // Upload to Supabase Storage
        // Bucket 'widget-assets' must be created and set to PUBLIC
        const { data, error } = await supabase.storage
            .from("widget-assets")
            .upload(filePath, file, {
                contentType: file.type,
                cacheControl: "3600",
                upsert: false,
            });

        if (error) {
            console.error("Storage upload error:", error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
            .from("widget-assets")
            .getPublicUrl(filePath);

        return NextResponse.json({ url: publicUrl });
    } catch (err: any) {
        console.error("Upload API error:", err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
