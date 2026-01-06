-- Add transcript and audio_url columns to store conversation history
ALTER TABLE usage_logs ADD COLUMN IF NOT EXISTS transcript JSONB;
ALTER TABLE usage_logs ADD COLUMN IF NOT EXISTS audio_url TEXT;
ALTER TABLE usage_logs ADD COLUMN IF NOT EXISTS summary TEXT;

-- Comment for documentation
COMMENT ON COLUMN usage_logs.transcript IS 'Stores structured conversation messages as an array of objects {role, content}';
COMMENT ON COLUMN usage_logs.audio_url IS 'Stores the public URL of the mixed audio recording in Supabase Storage';
COMMENT ON COLUMN usage_logs.summary IS 'Short AI-generated summary of the conversation';

-- Storage RLS Policies (Run this to allow widget to upload audio)
-- This allows anyone to upload to the 'conversations' bucket
INSERT INTO storage.buckets (id, name, public) 
VALUES ('conversations', 'conversations', true)
ON CONFLICT (id) DO UPDATE SET public = true;

CREATE POLICY "Allow public uploads" ON storage.objects
FOR INSERT TO public
WITH CHECK (bucket_id = 'conversations');

CREATE POLICY "Allow public read" ON storage.objects
FOR SELECT TO public
USING (bucket_id = 'conversations');

-- Add openai_api_key column to customers table
ALTER TABLE customers ADD COLUMN IF NOT EXISTS openai_api_key TEXT;
COMMENT ON COLUMN customers.openai_api_key IS 'Optional custom OpenAI API key provided by the customer';
-- Add greeting_prompt column to customers table
ALTER TABLE customers ADD COLUMN IF NOT EXISTS greeting_prompt TEXT;
COMMENT ON COLUMN customers.greeting_prompt IS 'Optional custom greeting prompt or instructions for the AI assistant';

-- Add voice column to customers table
ALTER TABLE customers ADD COLUMN IF NOT EXISTS voice TEXT DEFAULT 'coral';
COMMENT ON COLUMN customers.voice IS 'Optional custom voice for the AI assistant (alloy, echo, shimmer, ash, ballad, coral, sage, verse)';
