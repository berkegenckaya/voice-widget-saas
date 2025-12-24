import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getCustomerSession } from '@/lib/auth-customer';

export async function GET() {
    const customer = await getCustomerSession();
    if (!customer) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch usage logs for this customer
    const { data: logs, error: logsError } = await supabase
        .from('usage_logs')
        .select('duration_seconds, input_tokens, output_tokens')
        .eq('customer_id', customer.id);

    if (logsError) {
        // If table doesn't exist, handle gracefully
        return NextResponse.json({
            customer,
            stats: {
                totalCalls: customer.usage_count || 0,
                totalDuration: 0,
                sessionCount: 0
            }
        });
    }

    const totalDuration = logs?.reduce((acc, l) => acc + (l.duration_seconds || 0), 0) || 0;
    const sessionCount = logs?.length || 0;

    return NextResponse.json({
        customer,
        stats: {
            totalCalls: customer.usage_count || 0,
            totalDuration,
            sessionCount
        }
    });
}
