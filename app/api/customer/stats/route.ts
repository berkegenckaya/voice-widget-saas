import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getCustomerSession } from '@/lib/auth-customer';

export async function GET(req: Request) {
    const customer = await getCustomerSession();
    if (!customer) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const range = searchParams.get('range') || '7d';

    let daysToFetch = 7;
    let isToday = false;
    if (range === '24h') {
        isToday = true;
    }
    else if (range === '30d') daysToFetch = 30;
    else if (range === '90d') daysToFetch = 90;

    const startDate = new Date();
    if (isToday) {
        // Anchor to the start of today
        startDate.setHours(0, 0, 0, 0);
    } else {
        startDate.setDate(startDate.getDate() - daysToFetch);
        startDate.setHours(0, 0, 0, 0);
    }

    // Fetch usage logs for this customer in the given range
    // We try to select everything, but if it fails (likely missing columns), we fall back to a safe subset
    let { data: logs, error: logsError } = await supabase
        .from('usage_logs')
        .select('session_id, duration_seconds, input_tokens, output_tokens, created_at, origin_url, transcript, audio_url, summary')
        .eq('customer_id', customer.id)
        .gte('created_at', startDate.toISOString())
        .order('created_at', { ascending: true });

    if (logsError) {
        // Fallback for missing columns (common if user hasn't run the last migration)
        const { data: fallbackLogs, error: fallbackError } = await supabase
            .from('usage_logs')
            .select('session_id, duration_seconds, input_tokens, output_tokens, created_at, origin_url, transcript')
            .eq('customer_id', customer.id)
            .gte('created_at', startDate.toISOString())
            .order('created_at', { ascending: true });

        if (fallbackError) {
            return NextResponse.json({
                customer,
                stats: { totalCalls: customer.usage_count || 0, totalDuration: 0, sessionCount: 0 },
                dailyUsage: [],
                sessions: []
            });
        }
        logs = fallbackLogs as any;
    }

    const logData = logs || [];
    const totalDuration = logData.reduce((acc, l) => acc + (l.duration_seconds || 0), 0);
    const sessionCount = logData.length;

    // Aggregate usage
    const usageMap: Record<string, { calls: number, duration: number }> = {};
    const labels: string[] = [];

    // Initialize labels
    if (isToday) {
        const currentHour = new Date().getHours();
        for (let i = 0; i <= currentHour; i++) {
            const h = i.toString().padStart(2, '0') + ':00';
            labels.push(h);
            usageMap[h] = { calls: 0, duration: 0 };
        }
    } else {
        for (let i = 0; i <= daysToFetch; i++) {
            const d = new Date(startDate);
            d.setDate(d.getDate() + i);
            const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            labels.push(dateStr);
            usageMap[dateStr] = { calls: 0, duration: 0 };
        }
    }

    // Fill with actual data
    logData.forEach(l => {
        const date = new Date(l.created_at);
        let label = '';
        if (isToday) {
            label = date.getHours().toString().padStart(2, '0') + ':00';
        } else {
            label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        }

        if (usageMap[label]) {
            usageMap[label].calls++;
            usageMap[label].duration += (l.duration_seconds || 0);
        }
    });

    const dailyUsage = labels.map(label => ({
        date: label,
        calls: usageMap[label].calls,
        duration: Math.floor(usageMap[label].duration / 60)
    }));

    // Get individual sessions for the table (limited to 50 most recent)
    const sessions = [...logData]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 50)
        .map(s => {
            let domain = 'Direct/Other';
            try {
                if (s.origin_url && s.origin_url !== 'unknown' && s.origin_url !== 'Unknown') {
                    domain = new URL(s.origin_url).hostname || s.origin_url;
                }
            } catch (e) {
                domain = s.origin_url;
            }
            return {
                id: s.session_id,
                timestamp: s.created_at,
                duration: s.duration_seconds || 0,
                origin: domain,
                transcript: s.transcript,
                audio_url: s.audio_url,
                summary: s.summary
            };
        });

    return NextResponse.json({
        customer,
        stats: {
            totalCalls: customer.usage_count || 0,
            totalDuration,
            sessionCount
        },
        dailyUsage,
        sessions
    });
}
