-- supabase/migrations/008_monthly_scan_quota.sql
-- Monthly free scan quota: 10 scans per workspace per calendar month

-- Function to count scans for a workspace in the current month
CREATE OR REPLACE FUNCTION get_monthly_scan_count(p_workspace_id UUID)
RETURNS INTEGER
LANGUAGE sql
STABLE
AS $$
  SELECT COUNT(*)::integer
  FROM scans
  WHERE workspace_id = p_workspace_id
    AND created_at >= date_trunc('month', now())
    AND created_at < date_trunc('month', now()) + interval '1 month';
$$;
