-- supabase/migrations/007_paywall_scans.sql
-- Extends scans table for paywall + adds scan_unlocks for one-time purchases

-- ============================================
-- 1) Add missing columns to existing scans table
-- ============================================

-- Add created_by (FK to profiles) — backfill from user_id
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'scans' AND column_name = 'created_by'
  ) THEN
    ALTER TABLE scans ADD COLUMN created_by UUID REFERENCES profiles(id);
    -- Backfill from user_id
    UPDATE scans SET created_by = user_id WHERE created_by IS NULL;
  END IF;
END $$;

-- Add rewrites column (JSON: { conservative, balanced, aggressive })
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'scans' AND column_name = 'rewrites'
  ) THEN
    ALTER TABLE scans ADD COLUMN rewrites JSONB NULL;
  END IF;
END $$;

-- Add platform_guidance column
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'scans' AND column_name = 'platform_guidance'
  ) THEN
    ALTER TABLE scans ADD COLUMN platform_guidance JSONB NULL;
  END IF;
END $$;

-- Add updated_at column
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'scans' AND column_name = 'updated_at'
  ) THEN
    ALTER TABLE scans ADD COLUMN updated_at TIMESTAMPTZ DEFAULT now();
  END IF;
END $$;

-- Rename columns for consistency (keep backward compat)
-- input_text_hash → input_hash alias (keep original, add alias via view if needed)
-- flags_json → keep as is (code references flags_json)
-- alternatives_json → keep as is

-- ============================================
-- 2) Updated_at trigger
-- ============================================

CREATE OR REPLACE FUNCTION update_scans_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS scans_updated_at ON scans;
CREATE TRIGGER scans_updated_at
  BEFORE UPDATE ON scans
  FOR EACH ROW EXECUTE FUNCTION update_scans_updated_at();

-- ============================================
-- 3) Better RLS for scans (workspace-based, not just user-based)
-- ============================================

-- Drop old user-only policies and add workspace-based ones
DO $$ BEGIN
  -- Add workspace member policies (don't drop old ones — they still work as fallback)
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'scans_ws_select' AND tablename = 'scans') THEN
    CREATE POLICY "scans_ws_select" ON scans FOR SELECT
      USING (
        auth.uid() = user_id
        OR (workspace_id IS NOT NULL AND is_workspace_member(workspace_id))
      );
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'scans_ws_insert' AND tablename = 'scans') THEN
    CREATE POLICY "scans_ws_insert" ON scans FOR INSERT
      WITH CHECK (
        auth.uid() = user_id
        OR (workspace_id IS NOT NULL AND is_workspace_member(workspace_id))
      );
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'scans_ws_update' AND tablename = 'scans') THEN
    CREATE POLICY "scans_ws_update" ON scans FOR UPDATE
      USING (
        auth.uid() = user_id
        OR (workspace_id IS NOT NULL AND is_workspace_member(workspace_id))
      );
  END IF;
END $$;

-- ============================================
-- 4) Indexes
-- ============================================

CREATE INDEX IF NOT EXISTS idx_scans_ws_created ON scans(workspace_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_scans_input_hash ON scans(input_text_hash);

-- ============================================
-- 5) scan_unlocks table (one-time report purchases)
-- ============================================

CREATE TABLE IF NOT EXISTS scan_unlocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  scan_id UUID NOT NULL REFERENCES scans(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES profiles(id),
  stripe_checkout_session_id TEXT,
  stripe_payment_intent_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'failed')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Partial unique: only one paid unlock per scan
CREATE UNIQUE INDEX IF NOT EXISTS idx_scan_unlocks_paid
  ON scan_unlocks(scan_id) WHERE status = 'paid';

ALTER TABLE scan_unlocks ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'su_select' AND tablename = 'scan_unlocks') THEN
    CREATE POLICY "su_select" ON scan_unlocks FOR SELECT
      USING (is_workspace_member(workspace_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'su_insert' AND tablename = 'scan_unlocks') THEN
    CREATE POLICY "su_insert" ON scan_unlocks FOR INSERT
      WITH CHECK (is_workspace_member(workspace_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'su_update' AND tablename = 'scan_unlocks') THEN
    CREATE POLICY "su_update" ON scan_unlocks FOR UPDATE
      USING (is_workspace_member(workspace_id));
  END IF;
END $$;
