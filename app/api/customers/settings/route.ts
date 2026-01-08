import { supabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const apiKey = searchParams.get('key');

    if (!apiKey) {
        return NextResponse.json({ error: 'Missing API Key' }, { status: 401 });
    }

    const { data: customer, error } = await supabase
        .from('customers')
        .select('system_prompt, greeting_prompt, primary_color, openai_api_key, widget_title, widget_icon_url, theme')
        .eq('api_key', apiKey)
        .single();

    if (error || !customer) {
        return NextResponse.json({ error: 'Invalid API Key' }, { status: 401 });
    }

    // Mask OpenAI API Key
    const maskedKey = customer.openai_api_key
        ? `sk-...${customer.openai_api_key.slice(-4)}`
        : '';

    return NextResponse.json({
        success: true,
        settings: {
            system_prompt: customer.system_prompt,
            greeting_prompt: customer.greeting_prompt,
            primary_color: customer.primary_color,
            openai_api_key: maskedKey,
            has_custom_key: !!customer.openai_api_key,
            widget_title: customer.widget_title,
            widget_icon_url: customer.widget_icon_url,
            theme: customer.theme || 'light'
        }
    });
}

export async function PATCH(req: Request) {
    const { searchParams } = new URL(req.url);
    const apiKey = searchParams.get('key');
    const { system_prompt, greeting_prompt, primary_color, openai_api_key, widget_title, widget_icon_url, theme } = await req.json();

    if (!apiKey) {
        return NextResponse.json({ error: 'Missing API Key' }, { status: 401 });
    }

    const updateData: any = {};
    if (system_prompt !== undefined) updateData.system_prompt = system_prompt;
    if (greeting_prompt !== undefined) updateData.greeting_prompt = greeting_prompt;
    if (primary_color !== undefined) updateData.primary_color = primary_color;
    if (widget_title !== undefined) updateData.widget_title = widget_title;
    if (widget_icon_url !== undefined) updateData.widget_icon_url = widget_icon_url;
    if (theme !== undefined) updateData.theme = theme;
    // Only update if it's NOT the masked value and not empty
    if (openai_api_key !== undefined && !openai_api_key.startsWith('sk-...')) {
        updateData.openai_api_key = openai_api_key || null;
    } else if (openai_api_key === '') {
        updateData.openai_api_key = null;
    }

    const { data, error } = await supabase
        .from('customers')
        .update(updateData)
        .eq('api_key', apiKey)
        .select()
        .single();

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
        success: true,
        settings: {
            system_prompt: data.system_prompt,
            greeting_prompt: data.greeting_prompt,
            primary_color: data.primary_color,
            openai_api_key: data.openai_api_key ? `sk-...${data.openai_api_key.slice(-4)}` : '',
            has_custom_key: !!data.openai_api_key,
            widget_title: data.widget_title,
            widget_icon_url: data.widget_icon_url,
            theme: data.theme || 'light'
        }
    });
}
