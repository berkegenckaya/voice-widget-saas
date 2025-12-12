import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const apiKey = searchParams.get('key')?.trim();
  console.log('[API/Validate] Received request for key:', apiKey);

  if (!apiKey) {
    return NextResponse.json({ valid: false, error: 'API key missing' }, { status: 400 });
  }

  // Test Key
  if (apiKey === '123') {
    return NextResponse.json({ 
      valid: true, 
      plan: 'pro',
      systemPrompt: 'You are a helpful test assistant.',
      primaryColor: '#00ff00'
    });
  }

  try {
    const { data, error } = await supabase
      .from('customers')
      .select('id, plan, usage_count, system_prompt, primary_color')
      .eq('api_key', apiKey)
      .single();

    if (error || !data) {
      return NextResponse.json({ valid: false, error: 'Invalid API key' }, { status: 401 });
    }

    // Optional: Check usage limits here
    // if (data.plan === 'free' && data.usage_count >= 100) { ... }

    return NextResponse.json({ 
      valid: true, 
      plan: data.plan,
      systemPrompt: data.system_prompt,
      primaryColor: data.primary_color
    });

  } catch (error) {
    return NextResponse.json({ valid: false, error: 'Validation failed' }, { status: 500 });
  }
}
