import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(req: Request) {
    try {
        const { username, password } = await req.json();

        if (!username || !password) {
            return NextResponse.json({ error: 'Username and password required' }, { status: 400 });
        }

        // Find customer by username
        const { data: customer, error } = await supabase
            .from('customers')
            .select('id, username, password')
            .eq('username', username)
            .single();

        if (error || !customer) {
            return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
        }

        // Simple password check (user requested simplicity)
        if (customer.password !== password) {
            return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
        }

        // Set cookie
        const response = NextResponse.json({ success: true, customerId: customer.id });

        // In a real app, use a proper session token or JWT. 
        // For this prototype, we'll use the customer ID directly in an HTTP-only cookie.
        response.cookies.set('customer_session', customer.id, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7, // 1 week
            path: '/',
        });

        return response;
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
