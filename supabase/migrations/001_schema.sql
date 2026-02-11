-- ComplianceOS — Schema Migration
-- ============================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- PROFILES
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  locale TEXT DEFAULT 'ko',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_select" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_update" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "profiles_insert" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- WORKSPACES
CREATE TABLE IF NOT EXISTS workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  industry TEXT DEFAULT 'k-beauty',
  logo_url TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;

-- WORKSPACE MEMBERS
CREATE TYPE member_role AS ENUM ('owner', 'admin', 'member', 'viewer');

CREATE TABLE IF NOT EXISTS workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  role member_role DEFAULT 'member',
  invited_at TIMESTAMPTZ DEFAULT now(),
  joined_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(workspace_id, user_id)
);

ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION is_workspace_member(ws_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = ws_id AND user_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_workspace_role(ws_id UUID)
RETURNS member_role AS $$
  SELECT role FROM workspace_members
  WHERE workspace_id = ws_id AND user_id = auth.uid()
  LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER;

CREATE POLICY "ws_select" ON workspaces FOR SELECT USING (is_workspace_member(id));
CREATE POLICY "ws_insert" ON workspaces FOR INSERT WITH CHECK (auth.uid() = created_by);
CREATE POLICY "ws_update" ON workspaces FOR UPDATE USING (get_workspace_role(id) IN ('owner', 'admin'));
CREATE POLICY "wm_select" ON workspace_members FOR SELECT USING (is_workspace_member(workspace_id));
CREATE POLICY "wm_insert" ON workspace_members FOR INSERT WITH CHECK (
  get_workspace_role(workspace_id) IN ('owner', 'admin') OR auth.uid() = user_id
);
CREATE POLICY "wm_update" ON workspace_members FOR UPDATE USING (get_workspace_role(workspace_id) IN ('owner', 'admin'));
CREATE POLICY "wm_delete" ON workspace_members FOR DELETE USING (get_workspace_role(workspace_id) IN ('owner', 'admin'));

-- PRODUCTS
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sku TEXT,
  category TEXT,
  target_channels TEXT[] DEFAULT '{}',
  status TEXT DEFAULT 'draft',
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "prod_select" ON products FOR SELECT USING (is_workspace_member(workspace_id));
CREATE POLICY "prod_insert" ON products FOR INSERT WITH CHECK (
  is_workspace_member(workspace_id) AND get_workspace_role(workspace_id) IN ('owner','admin','member')
);
CREATE POLICY "prod_update" ON products FOR UPDATE USING (
  is_workspace_member(workspace_id) AND get_workspace_role(workspace_id) IN ('owner','admin','member')
);
CREATE POLICY "prod_delete" ON products FOR DELETE USING (get_workspace_role(workspace_id) IN ('owner','admin'));

-- DOCUMENTS
CREATE TYPE doc_type AS ENUM ('label', 'ingredient_list', 'marketing_copy', 'other');

CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  doc_type doc_type NOT NULL,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_size_bytes BIGINT,
  mime_type TEXT,
  extracted_text TEXT,
  version INT DEFAULT 1,
  parent_document_id UUID REFERENCES documents(id),
  uploaded_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "doc_select" ON documents FOR SELECT USING (
  EXISTS (SELECT 1 FROM products p WHERE p.id = documents.product_id AND is_workspace_member(p.workspace_id))
);
CREATE POLICY "doc_insert" ON documents FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM products p WHERE p.id = product_id AND is_workspace_member(p.workspace_id))
);
