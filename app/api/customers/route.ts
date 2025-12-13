import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';

export async function POST(req: Request) {
  try {
    const { email, system_prompt, primary_color } = await req.json();

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    // Generate a new API key
    const apiKey = `pk_live_${uuidv4().replace(/-/g, '')}`;

    // Insert into database
    const { data, error } = await supabase
      .from('customers')
      .insert([
        { 
          email, 
          api_key: apiKey,
          plan: 'free',
          usage_count: 0,
          system_prompt: system_prompt || 'You are a helpful AI assistant. Keep your responses concise.',
          primary_color: primary_color || '#000000'
        }
      ])
      .select()
      .single();

    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      apiKey: data.api_key,
      customer: {
        id: data.id,
        email: data.email,
        plan: data.plan
      }
    });

  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
