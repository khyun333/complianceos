// ============================================
// ComplianceOS Database Types
// Generated from Supabase schema — keep in sync
// ============================================

export type MemberRole = "owner" | "admin" | "member" | "viewer";
export type DocType = "label" | "ingredient_list" | "marketing_copy" | "other";
export type RiskType = "label_claim" | "platform_policy" | "operational";
export type RiskLevel = "low" | "medium" | "high";
export type CheckStatus = "pass" | "fail" | "na" | "pending";
export type SubscriptionPlan = "free" | "pro" | "team";
export type SubscriptionStatus = "trialing" | "active" | "past_due" | "canceled";
export type ProductStatus = "draft" | "in_review" | "compliant" | "flagged";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          avatar_url: string | null;
          locale: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          avatar_url?: string | null;
          locale?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
      };
      workspaces: {
        Row: {
          id: string;
          name: string;
          slug: string;
          industry: string;
          logo_url: string | null;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          name: string;
          slug: string;
          industry?: string;
          logo_url?: string | null;
          created_by: string;
        };
        Update: Partial<Database["public"]["Tables"]["workspaces"]["Insert"]>;
      };
      workspace_members: {
        Row: {
          id: string;
          workspace_id: string;
          user_id: string;
          role: MemberRole;
          invited_at: string;
          joined_at: string | null;
        };
        Insert: {
          workspace_id: string;
          user_id: string;
          role?: MemberRole;
        };
        Update: Partial<
          Database["public"]["Tables"]["workspace_members"]["Insert"]
        >;
      };
      products: {
        Row: {
          id: string;
          workspace_id: string;
          name: string;
          sku: string | null;
          category: string | null;
          target_channels: string[];
          status: ProductStatus;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          workspace_id: string;
          name: string;
          sku?: string | null;
          category?: string | null;
          target_channels?: string[];
          status?: ProductStatus;
          created_by: string;
        };
        Update: Partial<Database["public"]["Tables"]["products"]["Insert"]>;
      };
      documents: {
        Row: {
          id: string;
          product_id: string;
          doc_type: DocType;
          file_name: string;
          file_url: string;
          file_size_bytes: number | null;
          mime_type: string | null;
          extracted_text: string | null;
          version: number;
          parent_document_id: string | null;
          uploaded_by: string;
          created_at: string;
        };
        Insert: {
          product_id: string;
          doc_type: DocType;
          file_name: string;
          file_url: string;
          file_size_bytes?: number | null;
          mime_type?: string | null;
          extracted_text?: string | null;
          version?: number;
          parent_document_id?: string | null;
          uploaded_by: string;
        };
        Update: Partial<Database["public"]["Tables"]["documents"]["Insert"]>;
      };
      checklist_templates: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          industry: string;
          risk_type: RiskType;
          channel: string | null;
          items: ChecklistItem[];
          is_default: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          name: string;
          description?: string | null;
          industry?: string;
          risk_type: RiskType;
          channel?: string | null;
          items: ChecklistItem[];
          is_default?: boolean;
          created_by?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["checklist_templates"]["Insert"]
        >;
      };
      checklist_results: {
        Row: {
          id: string;
          product_id: string;
          template_id: string;
          document_id: string | null;
          results: ChecklistResultItem[];
          risk_score: number | null;
          high_risk_count: number;
          medium_risk_count: number;
          low_risk_count: number;
          completed_by: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          product_id: string;
          template_id: string;
          document_id?: string | null;
          results?: ChecklistResultItem[];
          risk_score?: number | null;
          completed_by?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["checklist_results"]["Insert"]
        >;
      };
      fix_suggestions: {
        Row: {
          id: string;
          checklist_result_id: string;
          item_id: string;
          original_text: string | null;
          suggested_text: string | null;
          reasoning: string | null;
          status: string;
          source: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          checklist_result_id: string;
          item_id: string;
          original_text?: string | null;
          suggested_text?: string | null;
          reasoning?: string | null;
          status?: string;
          source?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["fix_suggestions"]["Insert"]
        >;
      };
      reports: {
        Row: {
          id: string;
          product_id: string;
          title: string;
          share_token: string;
          is_public: boolean;
          pdf_url: string | null;
          report_data: Record<string, unknown> | null;
          generated_by: string;
          created_at: string;
          expires_at: string | null;
        };
        Insert: {
          product_id: string;
          title: string;
          share_token?: string;
          is_public?: boolean;
          pdf_url?: string | null;
          report_data?: Record<string, unknown> | null;
          generated_by: string;
        };
        Update: Partial<Database["public"]["Tables"]["reports"]["Insert"]>;
      };
      subscriptions: {
        Row: {
          id: string;
          workspace_id: string;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          plan: SubscriptionPlan;
          status: SubscriptionStatus;
          current_period_start: string | null;
          current_period_end: string | null;
          cancel_at_period_end: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          workspace_id: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          plan?: SubscriptionPlan;
          status?: SubscriptionStatus;
          cancel_at_period_end?: boolean;
        };
        Update: Partial<
          Database["public"]["Tables"]["subscriptions"]["Insert"]
        >;
      };
      scans: {
        Row: {
          id: string;
          user_id: string;
          workspace_id: string | null;
          product_id: string | null;
          created_by: string | null;
          input_text: string;
          input_text_hash: string;
          score: number;
          risk_level: string;
          flags_json: unknown;
          alternatives_json: unknown;
          rewrites: unknown | null;
          platform_guidance: unknown | null;
          is_full_report_unlocked: boolean;
          unlocked_via: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          workspace_id?: string | null;
          product_id?: string | null;
          created_by?: string | null;
          input_text: string;
          input_text_hash: string;
          score: number;
          risk_level: string;
          flags_json?: unknown;
          alternatives_json?: unknown;
          rewrites?: unknown | null;
          platform_guidance?: unknown | null;
          is_full_report_unlocked?: boolean;
          unlocked_via?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["scans"]["Insert"]>;
      };
      scan_unlocks: {
        Row: {
          id: string;
          workspace_id: string;
          scan_id: string;
          created_by: string;
          stripe_checkout_session_id: string | null;
          stripe_payment_intent_id: string | null;
          status: string;
          created_at: string;
        };
        Insert: {
          workspace_id: string;
          scan_id: string;
          created_by: string;
          stripe_checkout_session_id?: string | null;
          stripe_payment_intent_id?: string | null;
          status?: string;
        };
        Update: Partial<Database["public"]["Tables"]["scan_unlocks"]["Insert"]>;
      };
      lead_contacts: {
        Row: {
          id: string;
          name: string;
          email: string;
          company: string | null;
          package: string | null;
          message: string | null;
          source: string | null;
          created_at: string;
        };
        Insert: {
          name: string;
          email: string;
          company?: string | null;
          package?: string | null;
          message?: string | null;
          source?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["lead_contacts"]["Insert"]>;
      };
      audit_logs: {
        Row: {
          id: string;
          workspace_id: string;
          user_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          metadata: Record<string, unknown> | null;
          created_at: string;
        };
        Insert: {
          workspace_id: string;
          user_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          metadata?: Record<string, unknown> | null;
        };
        Update: never;
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_workspace_member: {
        Args: { p_workspace_id: string };
        Returns: boolean;
      };
      get_monthly_scan_count: {
        Args: { p_workspace_id: string };
        Returns: number;
      };
    };
    Enums: {
      member_role: MemberRole;
    };
  };
}

// ============================================
// Shared Sub-types
// ============================================

export interface ChecklistItem {
  id: string;
  question: string;
  description?: string;
  severity: RiskLevel;
  category: string;
}

export interface ChecklistResultItem {
  item_id: string;
  status: CheckStatus;
  note?: string;
  flagged_text?: string;
}

// ============================================
// Risk Engine Types
// ============================================

export interface RiskScanResult {
  risk_level: RiskLevel;
  overall_score: number;
  flagged_phrases: FlaggedPhrase[];
  safer_alternatives: SaferAlternative[];
}

export interface FlaggedPhrase {
  phrase: string;
  category: string;
  severity: RiskLevel;
  position: { start: number; end: number };
}

export interface SaferAlternative {
  original: string;
  suggested: string;
  reason: string;
}
