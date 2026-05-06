import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const apiKey = searchParams.get('key');

  if (!apiKey) {
    return NextResponse.json({ valid: false, error: 'API key missing' }, { status: 400 });
  }

  try {
    const { data, error } = await supabase
      .from('customers')
      .select('id, plan, usage_count, system_prompt, primary_color, greeting_prompt, voice, widget_title, widget_icon_url, theme, model, button_icon')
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
      primaryColor: data.primary_color,
      greetingPrompt: data.greeting_prompt,
      voice: data.voice,
      widgetTitle: data.widget_title,
      widgetIconUrl: data.widget_icon_url,
      theme: data.theme || 'light',
      model: data.model,
      buttonIcon: data.button_icon || 'phone',
    });

  } catch (error) {
    return NextResponse.json({ valid: false, error: 'Validation failed' }, { status: 500 });
  }
}
