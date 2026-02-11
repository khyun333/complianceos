-- supabase/migrations/004_auth_billing_scans.sql
-- ComplianceOS — Auth + Billing + Scan Paywall migration
-- Fixes: subscriptions RLS, unique constraint, scans table

-- ============================================
-- 1) Fix subscriptions table
-- ============================================

-- Add unique constraint on workspace_id (needed for upsert)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'subscriptions_workspace_id_key'
  ) THEN
    ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_workspace_id_key UNIQUE (workspace_id);
  END IF;
END $$;

-- Add cancel_at_period_end column
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'subscriptions' AND column_name = 'cancel_at_period_end'
  ) THEN
    ALTER TABLE subscriptions ADD COLUMN cancel_at_period_end boolean DEFAULT false;
  END IF;
END $$;

-- RLS: allow members to insert/update subscriptions for their workspace
-- (The existing policy only allows SELECT)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'sub_insert' AND tablename = 'subscriptions') THEN
    CREATE POLICY "sub_insert" ON subscriptions FOR INSERT
      WITH CHECK (is_workspace_member(workspace_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'sub_update' AND tablename = 'subscriptions') THEN
    CREATE POLICY "sub_update" ON subscriptions FOR UPDATE
      USING (is_workspace_member(workspace_id));
  END IF;
END $$;

-- Service role bypass: allow webhook to write without RLS
-- (Service role already bypasses RLS in Supabase, but add explicit policy for safety)


-- ============================================
-- 2) Scans table — records every scan for paywall + history
-- ============================================

CREATE TABLE IF NOT EXISTS scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  input_text TEXT NOT NULL,
  input_text_hash TEXT NOT NULL,
  score NUMERIC(5,2) NOT NULL,
  risk_level TEXT NOT NULL, -- 'low' | 'medium' | 'high'
  flags_json JSONB NOT NULL DEFAULT '[]',
  alternatives_json JSONB NOT NULL DEFAULT '[]',
  is_full_report_unlocked BOOLEAN DEFAULT false,
  unlocked_via TEXT, -- 'pro_subscription' | 'one_time_purchase' | null
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE scans ENABLE ROW LEVEL SECURITY;

-- Users can read their own scans
CREATE POLICY "scans_select_own" ON scans FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own scans
CREATE POLICY "scans_insert_own" ON scans FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own scans (for unlocking)
CREATE POLICY "scans_update_own" ON scans FOR UPDATE
  USING (auth.uid() = user_id);

-- Index for fast lookup
CREATE INDEX IF NOT EXISTS idx_scans_user_created ON scans(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_scans_hash ON scans(input_text_hash);


-- ============================================
-- 3) Scan credits table — for one-time report purchases
-- ============================================

CREATE TABLE IF NOT EXISTS scan_credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  scan_id UUID REFERENCES scans(id) ON DELETE CASCADE,
  stripe_payment_intent_id TEXT,
  amount_cents INTEGER NOT NULL DEFAULT 1900, -- $19.00
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'paid' | 'refunded'
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE scan_credits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "credits_select_own" ON scan_credits FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "credits_insert_own" ON scan_credits FOR INSERT
  WITH CHECK (auth.uid() = user_id);


-- ============================================
-- 4) Daily scan count helper (server-side)
-- ============================================

CREATE OR REPLACE FUNCTION get_daily_scan_count(p_user_id UUID)
RETURNS INTEGER AS $$
  SELECT COALESCE(COUNT(*)::integer, 0)
  FROM scans
  WHERE user_id = p_user_id
    AND created_at >= CURRENT_DATE
    AND created_at < CURRENT_DATE + INTERVAL '1 day';
$$ LANGUAGE sql SECURITY DEFINER;
