import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

async function checkAuth() {
    const session = (await cookies()).get('admin_session');
    return session?.value === 'true';
}

export async function GET() {
    if (!(await checkAuth())) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { supabase } = await import('@/lib/supabase');
        const { data, error } = await supabase
            .from('demo_sessions')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;
        return NextResponse.json(data);
    } catch (error: any) {
        console.error('List Demos API Error:', error.message);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function DELETE(req: Request) {
    if (!(await checkAuth())) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { searchParams } = new URL(req.url);
        const token = searchParams.get('token');

        if (!token) {
            return NextResponse.json({ error: 'Token is required' }, { status: 400 });
        }

        // 1. Delete from external service
        const DEMO_BUILDER_BASE_URL = process.env.DEMO_BUILDER_BASE_URL;
        const DEMO_BUILDER_API_KEY = process.env.DEMO_BUILDER_INTERNAL_KEY || process.env.DEMO_BUILDER_API_KEY;

        if (DEMO_BUILDER_BASE_URL && DEMO_BUILDER_API_KEY) {
            try {
                await fetch(`${DEMO_BUILDER_BASE_URL}/v1/demos/${token}`, {
                    method: 'DELETE',
                    headers: {
                        'x-api-key': DEMO_BUILDER_API_KEY,
                    },
                });
            } catch (e) {
                console.warn('Failed to delete from demo builder service:', e);
            }
        }

        // 2. Delete from local database
        const { supabase } = await import('@/lib/supabase');
        await supabase.from('demo_sessions').delete().eq('token', token);

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error('Delete Demo API Error:', error.message);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
