import type { Database } from "./types/database";

type GenericRelationship = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};
type GenericTable = {
  Row: Record<string, unknown>;
  Insert: Record<string, unknown>;
  Update: Record<string, unknown>;
  Relationships: GenericRelationship[];
};
type GenericView = { Row: Record<string, unknown>; Relationships: GenericRelationship[] } | { Row: Record<string, unknown> };
type GenericFunction = {
  Args: Record<string, unknown> | never;
  Returns: unknown;
};
type GenericSchema = {
  Tables: Record<string, GenericTable>;
  Views: Record<string, GenericView>;
  Functions: Record<string, GenericFunction>;
};

type Test = Database["public"] extends GenericSchema ? "yes" : "no";
const _t: Test = "yes";

type TablesCheck = Database["public"]["Tables"] extends Record<string, GenericTable> ? "yes" : "no";
const _t2: TablesCheck = "yes";

type FnsCheck = Database["public"]["Functions"] extends Record<string, GenericFunction> ? "yes" : "no";
const _t3: FnsCheck = "yes";
