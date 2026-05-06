import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { supabase } from '@/lib/supabase';
import { v4 as uuidv4 } from 'uuid';

// Helper to check auth
async function checkAuth() {
  const session = (await cookies()).get('admin_session');
  return session?.value === 'true';
}

export async function GET() {
  if (!await checkAuth()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Fetch customers
  const { data: customers, error: custError } = await supabase
    .from('customers')
    .select('*')
    .order('created_at', { ascending: false });

  if (custError) return NextResponse.json({ error: custError.message }, { status: 500 });

  // Fetch log aggregates
  let { data: logs, error: logsError } = await supabase
    .from('usage_logs')
    .select('customer_id, duration_seconds, input_tokens, output_tokens');

  if (logsError) {
    console.warn("Usage logs table might be missing or inaccessible:", logsError.message);
    // If table doesn't exist, we just return empty logs so the UI still works
    logs = [];
  }

  // Aggregate logs in JS
  const logData = logs || [];
  const customerStats = customers.map(customer => {
    const customerLogs = logData.filter(l => l.customer_id === customer.id);
    const totalDuration = customerLogs.reduce((acc, l) => acc + (l.duration_seconds || 0), 0);
    const totalInputTokens = customerLogs.reduce((acc, l) => acc + (l.input_tokens || 0), 0);
    const totalOutputTokens = customerLogs.reduce((acc, l) => acc + (l.output_tokens || 0), 0);
    const sessionCount = customerLogs.length;

    return {
      ...customer,
      total_duration: totalDuration,
      total_input_tokens: totalInputTokens,
      total_output_tokens: totalOutputTokens,
      session_count: sessionCount
    };
  });

  return NextResponse.json(customerStats);
}

export async function POST(req: Request) {
  if (!await checkAuth()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { email, username, password, system_prompt, greeting_prompt, primary_color, voice, widget_title, widget_icon_url, model, openai_key, button_icon } = await req.json();
    const apiKey = `pk_live_${uuidv4().replace(/-/g, '')}`;

    const { data, error } = await supabase
      .from('customers')
      .insert([{
        email,
        username,
        password,
        api_key: apiKey,
        system_prompt: system_prompt || 'You are a helpful AI assistant.',
        greeting_prompt: greeting_prompt || '',
        primary_color: primary_color || '#000000',
        voice: voice || 'coral',
        widget_title: widget_title || 'Voice Assistant',
        widget_icon_url: widget_icon_url || '',
        model: model || 'gpt-realtime-mini-2025-12-15',
        openai_api_key: openai_key || null,
        button_icon: button_icon || 'phone',
        plan: 'free',
        usage_count: 0
      }])
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  if (!await checkAuth()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { id, username, password, system_prompt, greeting_prompt, primary_color, voice, widget_title, widget_icon_url, model, openai_key, button_icon } = await req.json();
    const updateData: any = { username, system_prompt, greeting_prompt, primary_color, voice, widget_title, widget_icon_url, model, openai_api_key: openai_key, button_icon: button_icon || 'phone' };
    if (password) {
      updateData.password = password;
    }

    const { data, error } = await supabase
      .from('customers')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!await checkAuth()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });

    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
