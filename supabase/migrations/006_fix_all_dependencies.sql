-- supabase/migrations/006_fix_all_dependencies.sql
-- Ensures all prerequisites for auth → onboarding → billing flow exist.
-- 100% idempotent — safe to run on any state of the DB.

-- 1) Profile creation trigger (may not exist if migrations were partial)
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- 2) Subscriptions: ensure unique constraint (required for upsert)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'subscriptions_workspace_id_key'
  ) THEN
    ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_workspace_id_key UNIQUE (workspace_id);
  END IF;
END $$;

-- 3) Subscriptions: ensure cancel_at_period_end column exists
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'subscriptions' AND column_name = 'cancel_at_period_end'
  ) THEN
    ALTER TABLE subscriptions ADD COLUMN cancel_at_period_end boolean DEFAULT false;
  END IF;
END $$;

-- 4) Subscriptions RLS: ensure SELECT/INSERT/UPDATE policies exist
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'sub_select' AND tablename = 'subscriptions') THEN
    CREATE POLICY "sub_select" ON subscriptions FOR SELECT USING (is_workspace_member(workspace_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'sub_insert' AND tablename = 'subscriptions') THEN
    CREATE POLICY "sub_insert" ON subscriptions FOR INSERT WITH CHECK (is_workspace_member(workspace_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'sub_update' AND tablename = 'subscriptions') THEN
    CREATE POLICY "sub_update" ON subscriptions FOR UPDATE USING (is_workspace_member(workspace_id));
  END IF;
END $$;
