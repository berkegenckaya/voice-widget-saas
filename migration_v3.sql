-- Migration v3: Button icon type per customer
ALTER TABLE customers ADD COLUMN IF NOT EXISTS button_icon TEXT DEFAULT 'phone';
