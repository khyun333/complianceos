-- ComplianceOS — Schema Migration Part 2
-- ============================================

-- CHECKLIST TEMPLATES
CREATE TABLE IF NOT EXISTS checklist_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  industry TEXT DEFAULT 'k-beauty',
  risk_type TEXT NOT NULL,
  channel TEXT,
  items JSONB NOT NULL DEFAULT '[]',
  is_default BOOLEAN DEFAULT false,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE checklist_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tpl_select" ON checklist_templates FOR SELECT USING (is_default = true OR auth.uid() = created_by);
CREATE POLICY "tpl_insert" ON checklist_templates FOR INSERT WITH CHECK (auth.uid() = created_by);
CREATE POLICY "tpl_update" ON checklist_templates FOR UPDATE USING (auth.uid() = created_by);

-- CHECKLIST RESULTS
CREATE TABLE IF NOT EXISTS checklist_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  template_id UUID REFERENCES checklist_templates(id),
  document_id UUID REFERENCES documents(id),
  results JSONB NOT NULL DEFAULT '[]',
  risk_score NUMERIC(5,2),
  high_risk_count INT DEFAULT 0,
  medium_risk_count INT DEFAULT 0,
  low_risk_count INT DEFAULT 0,
  completed_by UUID REFERENCES profiles(id),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE checklist_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cr_select" ON checklist_results FOR SELECT USING (
  EXISTS (SELECT 1 FROM products p WHERE p.id = checklist_results.product_id AND is_workspace_member(p.workspace_id))
);
CREATE POLICY "cr_insert" ON checklist_results FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM products p WHERE p.id = product_id AND is_workspace_member(p.workspace_id))
);
CREATE POLICY "cr_update" ON checklist_results FOR UPDATE USING (
  EXISTS (SELECT 1 FROM products p WHERE p.id = checklist_results.product_id AND is_workspace_member(p.workspace_id))
);

-- FIX SUGGESTIONS
CREATE TABLE IF NOT EXISTS fix_suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  checklist_result_id UUID REFERENCES checklist_results(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL,
  original_text TEXT,
  suggested_text TEXT,
  reasoning TEXT,
  status TEXT DEFAULT 'pending',
  source TEXT DEFAULT 'rule',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE fix_suggestions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "fs_select" ON fix_suggestions FOR SELECT USING (
  EXISTS (SELECT 1 FROM checklist_results cr JOIN products p ON p.id = cr.product_id WHERE cr.id = fix_suggestions.checklist_result_id AND is_workspace_member(p.workspace_id))
);
CREATE POLICY "fs_all" ON fix_suggestions FOR ALL USING (
  EXISTS (SELECT 1 FROM checklist_results cr JOIN products p ON p.id = cr.product_id WHERE cr.id = fix_suggestions.checklist_result_id AND is_workspace_member(p.workspace_id))
);

-- REPORTS
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  share_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  is_public BOOLEAN DEFAULT false,
  pdf_url TEXT,
  report_data JSONB,
  generated_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ
);

ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rpt_select" ON reports FOR SELECT USING (
  is_public = true OR EXISTS (SELECT 1 FROM products p WHERE p.id = reports.product_id AND is_workspace_member(p.workspace_id))
);
CREATE POLICY "rpt_insert" ON reports FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM products p WHERE p.id = product_id AND is_workspace_member(p.workspace_id))
);

-- SUBSCRIPTIONS
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  plan TEXT DEFAULT 'free',
  status TEXT DEFAULT 'active',
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sub_select" ON subscriptions FOR SELECT USING (is_workspace_member(workspace_id));

-- AUDIT LOGS
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audit_select" ON audit_logs FOR SELECT USING (
  is_workspace_member(workspace_id) AND get_workspace_role(workspace_id) IN ('owner', 'admin')
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_wm_user ON workspace_members(user_id);
CREATE INDEX IF NOT EXISTS idx_products_ws ON products(workspace_id);
CREATE INDEX IF NOT EXISTS idx_documents_product ON documents(product_id);
CREATE INDEX IF NOT EXISTS idx_cr_product ON checklist_results(product_id);
CREATE INDEX IF NOT EXISTS idx_audit_ws ON audit_logs(workspace_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_token ON reports(share_token);

-- STORAGE BUCKET
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated users can upload documents"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'documents' AND auth.role() = 'authenticated');

CREATE POLICY "Users can view their workspace documents"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'documents' AND auth.role() = 'authenticated');
