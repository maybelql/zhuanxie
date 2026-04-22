export interface User {
  id: string;
  email: string;
  name: string | null;
  role: "USER" | "ADMIN";
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  title: string;
  user_id: string;
  status: "DRAFTING" | "REVIEWING" | "COMPLETED" | "ARCHIVED";
  compliance_score: number | null;
  created_at: string;
  updated_at: string;
  assets?: Asset[];
  drafts?: Draft[];
  review_logs?: ReviewLog[];
}

export interface Asset {
  id: string;
  project_id: string;
  type: "IMAGE" | "CODE" | "PDF" | "ARCHITECTURE_JSON";
  file_name: string;
  file_path: string;
  extracted_data: TopologyData | null;
  created_at: string;
}

export interface Draft {
  id: string;
  project_id: string;
  content: string;
  version: number;
  compliance_score: number | null;
  annotations: Annotation[] | null;
  created_at: string;
}

export interface ReviewLog {
  id: string;
  project_id: string;
  draft_version: number;
  score_before: number;
  score_after: number;
  annotations: Annotation[] | null;
  model_used: string;
  latency_ms: number;
  created_at: string;
}

export interface Annotation {
  type: "High Risk" | "Medium Risk" | "Low Risk" | "Suggestion";
  dimension: string;
  content_snippet: string;
  violation: string;
  legal_reference: string;
  matched_case: string | null;
  suggestion: string;
  start_index: number;
  end_index: number;
}

export interface TopologyData {
  layers: TopologyLayer[];
  data_flow: string[];
}

export interface TopologyLayer {
  name: string;
  params: Record<string, unknown>;
  input: string;
  output: string;
}

export interface ReviewResult {
  review_id: string;
  compliance_score: number;
  previous_score: number | null;
  annotations: Annotation[];
  trend_data: {
    version_history: {
      version: number;
      score: number;
      date: string;
    }[];
  } | null;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  name: string;
  password: string;
}

export interface ReviewDimension {
  key: string;
  label: string;
  description: string;
  policy_reference: string;
  enabled: boolean;
}
