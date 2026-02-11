-- supabase/migrations/005_subscriptions_rls_guarantee.sql
-- Ensure subscriptions has proper RLS for SELECT + INSERT + UPDATE
-- This is idempotent — safe to run multiple times.

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- SELECT: any workspace member can read subscription
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'sub_select' AND tablename = 'subscriptions') THEN
    CREATE POLICY "sub_select" ON subscriptions FOR SELECT
      USING (is_workspace_member(workspace_id));
  END IF;
END $$;

-- INSERT: workspace members can create (onboarding)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'sub_insert' AND tablename = 'subscriptions') THEN
    CREATE POLICY "sub_insert" ON subscriptions FOR INSERT
      WITH CHECK (is_workspace_member(workspace_id));
  END IF;
END $$;

-- UPDATE: workspace members can update (billing)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'sub_update' AND tablename = 'subscriptions') THEN
    CREATE POLICY "sub_update" ON subscriptions FOR UPDATE
      USING (is_workspace_member(workspace_id));
  END IF;
END $$;

-- Unique constraint on workspace_id (required for upsert)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'subscriptions_workspace_id_key'
  ) THEN
    ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_workspace_id_key UNIQUE (workspace_id);
  END IF;
END $$;

-- Lead contacts table for Stage 6 enterprise inquiry
CREATE TABLE IF NOT EXISTS lead_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  package TEXT, -- 'pro' | 'team' | 'launch_pack'
  message TEXT,
  source TEXT DEFAULT 'pricing_page',
  created_at TIMESTAMPTZ DEFAULT now()
);
