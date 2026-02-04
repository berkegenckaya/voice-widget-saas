import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

async function checkAuth() {
    const session = (await cookies()).get('admin_session');
    return session?.value === 'true';
}

export async function POST(req: Request) {
    if (!(await checkAuth())) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { token } = await req.json();

        if (!token) {
            return NextResponse.json({ error: 'token is required' }, { status: 400 });
        }

        const DEMO_BUILDER_BASE_URL = process.env.DEMO_BUILDER_BASE_URL;

        if (!DEMO_BUILDER_BASE_URL) {
            return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
        }

        const response = await fetch(`${DEMO_BUILDER_BASE_URL}/v1/demos/${token}`);



        if (response.status !== 200) {
            return NextResponse.json({
                ok: false,
                error: `Demo builder returned ${response.status}`,
                details: await response.json().catch(() => ({}))
            });
        }

        const data = await response.json();

        // Basic sanity checks
        const checks = {
            screenshot_url_valid: typeof data.screenshot_url === 'string' && data.screenshot_url.startsWith('http'),
            prompt_valid: typeof data.prompt === 'string' || (typeof data.prompt === 'object' && data.prompt?.system_prompt),
            not_expired: data.expires_at ? new Date(data.expires_at) > new Date() : true,
        };

        const isValid = checks.screenshot_url_valid && checks.prompt_valid && checks.not_expired;

        return NextResponse.json({
            ok: isValid,
            error: isValid ? null : 'Demo validation failed basic checks',
            details: {
                ...data,
                checks
            }
        });

    } catch (error: any) {
        console.error('Verify Demo API Error:', error.message);
        return NextResponse.json({ ok: false, error: 'Internal server error' });
    }
}
