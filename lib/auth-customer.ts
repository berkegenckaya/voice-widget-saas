import { cookies } from 'next/headers';
import { supabase } from './supabase';

export async function getCustomerSession() {
    const cookieStore = await cookies();
    const customerId = cookieStore.get('customer_session')?.value;

    if (!customerId) return null;

    const { data: customer, error } = await supabase
        .from('customers')
        .select('id, email, username, api_key, system_prompt, primary_color, plan, usage_count')
        .eq('id', customerId)
        .single();

    if (error || !customer) return null;

    return customer;
}
