-- supabase/migrations/003_subscriptions_v2.sql
-- Adds scan_usage tracking and ensures subscriptions table is complete

-- Ensure subscriptions table has all needed columns
-- (This is idempotent — skips if columns already exist)
DO $$
BEGIN
  -- Add scan_count column for server-side scan tracking
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'subscriptions' AND column_name = 'daily_scan_count'
  ) THEN
    ALTER TABLE subscriptions ADD COLUMN daily_scan_count integer DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'subscriptions' AND column_name = 'scan_reset_date'
  ) THEN
    ALTER TABLE subscriptions ADD COLUMN scan_reset_date date DEFAULT CURRENT_DATE;
  END IF;
END $$;

-- Scan usage table (alternative to localStorage for server-side tracking)
CREATE TABLE IF NOT EXISTS scan_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  scan_date date NOT NULL DEFAULT CURRENT_DATE,
  scan_count integer NOT NULL DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, scan_date)
);

-- RLS for scan_usage
ALTER TABLE scan_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS "Users can read own scan usage"
  ON scan_usage FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can insert own scan usage"
  ON scan_usage FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can update own scan usage"
  ON scan_usage FOR UPDATE
  USING (auth.uid() = user_id);

-- Function to increment scan count (atomic)
CREATE OR REPLACE FUNCTION increment_scan_count(p_user_id uuid)
RETURNS integer AS $$
DECLARE
  current_count integer;
BEGIN
  INSERT INTO scan_usage (user_id, scan_date, scan_count)
  VALUES (p_user_id, CURRENT_DATE, 1)
  ON CONFLICT (user_id, scan_date)
  DO UPDATE SET
    scan_count = scan_usage.scan_count + 1,
    updated_at = now()
  RETURNING scan_count INTO current_count;
  
  RETURN current_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get today's scan count
CREATE OR REPLACE FUNCTION get_scan_count(p_user_id uuid)
RETURNS integer AS $$
DECLARE
  current_count integer;
BEGIN
  SELECT scan_count INTO current_count
  FROM scan_usage
  WHERE user_id = p_user_id AND scan_date = CURRENT_DATE;
  
  RETURN COALESCE(current_count, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Index for fast scan usage lookups
CREATE INDEX IF NOT EXISTS idx_scan_usage_user_date
  ON scan_usage(user_id, scan_date);
