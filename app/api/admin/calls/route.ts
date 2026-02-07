import { supabase } from "@/lib/supabase";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

async function checkAuth() {
    const session = (await cookies()).get("admin_session");
    return session?.value === "true";
}

export async function GET() {
    if (!(await checkAuth())) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        // Join usage_logs with customers to get email
        const { data, error } = await supabase
            .from("usage_logs")
            .select(`
        *,
        customers (
          email
        )
      `)
            .order("created_at", { ascending: false })
            .limit(200);

        if (error) throw error;

        // Format data for easier consumption
        const calls = data.map((log: any) => ({
            ...log,
            customer_email: log.customers?.email || null,
        }));

        return NextResponse.json(calls);
    } catch (err: any) {
        console.error("Fetch calls error:", err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
