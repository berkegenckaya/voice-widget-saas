-- Add columns to usage_logs for demo tracking and lead attribution
ALTER TABLE usage_logs ADD COLUMN IF NOT EXISTS is_demo BOOLEAN DEFAULT false;
ALTER TABLE usage_logs ADD COLUMN IF NOT EXISTS demo_url TEXT;
ALTER TABLE usage_logs ADD COLUMN IF NOT EXISTS lead_identifier TEXT;
ALTER TABLE usage_logs ADD COLUMN IF NOT EXISTS demo_token TEXT;

-- Index for faster queries in admin dashboard
CREATE INDEX IF NOT EXISTS idx_usage_logs_is_demo ON usage_logs(is_demo);
CREATE INDEX IF NOT EXISTS idx_usage_logs_customer_id ON usage_logs(customer_id);
CREATE INDEX IF NOT EXISTS idx_usage_logs_demo_token ON usage_logs(demo_token);

-- Update existing demo_sessions table with metadata columns
-- We assume demo_sessions already exists with (token, customer_id, expires_at)
ALTER TABLE demo_sessions ADD COLUMN IF NOT EXISTS url TEXT;
ALTER TABLE demo_sessions ADD COLUMN IF NOT EXISTS lead_identifier TEXT;
ALTER TABLE demo_sessions ADD COLUMN IF NOT EXISTS screenshot_url TEXT;
ALTER TABLE demo_sessions ADD COLUMN IF NOT EXISTS primary_color TEXT DEFAULT '#6366f1';
ALTER TABLE demo_sessions ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE demo_sessions ADD COLUMN IF NOT EXISTS total_usage_seconds INTEGER DEFAULT 0;

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_demo_sessions_token ON demo_sessions(token);
CREATE INDEX IF NOT EXISTS idx_demo_sessions_customer_id ON demo_sessions(customer_id);
