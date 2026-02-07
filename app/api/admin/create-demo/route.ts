import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

// Helper to check auth (reuse from existing admin routes)
async function checkAuth() {
    const session = (await cookies()).get('admin_session');
    return session?.value === 'true';
}

export async function POST(req: Request) {
    if (!(await checkAuth())) {
        return NextResponse.json({ error: '401 LOCAL: Admin session expired. Please login again.' }, { status: 401 });
    }

    try {
        const { leadIdentifier, url, primaryColor } = await req.json();

        if (!leadIdentifier || !url) {
            return NextResponse.json({ error: 'leadIdentifier and url are required' }, { status: 400 });
        }

        const DEMO_BUILDER_BASE_URL = process.env.DEMO_BUILDER_BASE_URL;
        // Fallback to DEMO_BUILDER_API_KEY if INTERNAL_KEY is missing
        const DEMO_BUILDER_API_KEY = process.env.DEMO_BUILDER_INTERNAL_KEY || process.env.DEMO_BUILDER_API_KEY;

        console.log('DEBUG: DEMO_BUILDER_BASE_URL:', DEMO_BUILDER_BASE_URL);
        console.log('DEBUG: DEMO_BUILDER_INTERNAL_KEY:', process.env.DEMO_BUILDER_INTERNAL_KEY ? 'EXISTS' : 'MISSING');
        console.log('DEBUG: DEMO_BUILDER_API_KEY (direct):', process.env.DEMO_BUILDER_API_KEY ? 'EXISTS' : 'MISSING');

        if (!DEMO_BUILDER_BASE_URL || !DEMO_BUILDER_API_KEY) {
            console.error('Missing DEMO_BUILDER configuration env vars:', {
                hasBaseUrl: !!DEMO_BUILDER_BASE_URL,
                hasInternalKey: !!process.env.DEMO_BUILDER_INTERNAL_KEY,
                hasApiKey: !!process.env.DEMO_BUILDER_API_KEY
            });
            return NextResponse.json({ error: 'Server configuration error: Missing DEMO_BUILDER configuration. Check your .env.local file.' }, { status: 500 });
        }

        const response = await fetch(`${DEMO_BUILDER_BASE_URL}/v1/demos`, {
            method: 'POST',
            headers: {
                'x-api-key': DEMO_BUILDER_API_KEY,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ url, leadIdentifier, primaryColor }),
        });

        if (response.status === 401) {
            return NextResponse.json({ error: '401 REMOTE: Master Key rejected by Demo Builder' }, { status: 401 });
        }

        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
            const rawBody = await response.text();
            console.error('Demo Builder returned non-JSON response:', {
                status: response.status,
                contentType,
                body: rawBody.slice(0, 500)
            });
            return NextResponse.json({
                error: `Demo builder error (${response.status})`,
                details: rawBody.slice(0, 200)
            }, { status: response.status });
        }

        const data = await response.json();

        if (!response.ok) {
            return NextResponse.json(data, { status: response.status });
        }

        // Save to local database for management/listing
        try {
            const { supabase } = await import('@/lib/supabase');
            await supabase.from('demo_sessions').upsert([{
                token: data.token,
                url: url,
                lead_identifier: leadIdentifier,
                primary_color: primaryColor,
                screenshot_url: data.screenshot_url,
                expires_at: null, // Demo links stay active until manually deleted
                created_at: new Date().toISOString()
            }]);
        } catch (dbError) {
            console.error('Failed to save demo locally:', dbError);
        }

        return NextResponse.json(data);
    } catch (error: any) {
        console.error('Create Demo API Error:', error.message);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
