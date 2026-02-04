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
        const { leadIdentifier, url } = await req.json();

        if (!leadIdentifier || !url) {
            return NextResponse.json({ error: 'leadIdentifier and url are required' }, { status: 400 });
        }

        const DEMO_BUILDER_BASE_URL = process.env.DEMO_BUILDER_BASE_URL;
        const DEMO_BUILDER_API_KEY = process.env.DEMO_BUILDER_INTERNAL_KEY;

        if (!DEMO_BUILDER_BASE_URL || !DEMO_BUILDER_API_KEY) {
            console.error('Missing DEMO_BUILDER configuration env vars');
            return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
        }

        const response = await fetch(`${DEMO_BUILDER_BASE_URL}/v1/demos`, {
            method: 'POST',
            headers: {
                'x-api-key': DEMO_BUILDER_API_KEY,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ url, leadIdentifier }),
        });

        if (response.status === 401) {
            return NextResponse.json({ error: '401 REMOTE: Master Key rejected by Demo Builder' }, { status: 401 });
        }

        const data = await response.json();

        if (!response.ok) {
            return NextResponse.json(data, { status: response.status });
        }

        return NextResponse.json(data);
    } catch (error: any) {
        console.error('Create Demo API Error:', error.message);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
