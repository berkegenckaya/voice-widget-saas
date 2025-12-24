import { supabase } from "@/lib/supabase";
import { NextResponse } from "next/server";

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const { data: customers, error } = await supabase
            .from("customers")
            .select("id, email, api_key, usage_count, plan, created_at")
            .order("usage_count", { ascending: false });

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        // Calculate aggregate stats
        const totalUsage = customers?.reduce((acc, curr) => acc + (curr.usage_count || 0), 0) || 0;
        const totalCustomers = customers?.length || 0;

        return NextResponse.json({
            stats: {
                totalUsage,
                totalCustomers,
            },
            customers,
        });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
