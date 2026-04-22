const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

import type {
  AuthTokens,
  LoginRequest,
  RegisterRequest,
  User,
  Project,
  Draft,
  Asset,
  ReviewResult,
  ReviewLog,
  ReviewDimension,
} from "@/types";

interface ReviewRequestData {
  draft_id: string;
  mode: "realtime" | "batch" | "incremental";
  dimensions?: string[];
}

function getStoredTokens(): AuthTokens | null {
  if (typeof window === "undefined") return null;
  const tokens = localStorage.getItem("auth_tokens");
  return tokens ? JSON.parse(tokens) : null;
}

function setStoredTokens(tokens: AuthTokens | null) {
  if (typeof window === "undefined") return;
  if (tokens) {
    localStorage.setItem("auth_tokens", JSON.stringify(tokens));
  } else {
    localStorage.removeItem("auth_tokens");
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const tokens = getStoredTokens();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (tokens?.access_token) {
    headers["Authorization"] = `Bearer ${tokens.access_token}`;
  }
  const response = await fetch(`${API_BASE_URL}/${path}`, {
    ...options,
    headers,
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: response.statusText }));
    throw new Error(error.detail || "请求失败");
  }
  return response.json();
}

export const authApi = {
  login: async (data: LoginRequest) => {
    const response = await request<{ user: User; tokens: AuthTokens }>("auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    });
    setStoredTokens(response.tokens);
    return response;
  },
  register: async (data: RegisterRequest) => {
    const response = await request<{ user: User; tokens: AuthTokens }>("auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
    setStoredTokens(response.tokens);
    return response;
  },
  me: async () => request<User>("auth/me"),
  logout: () => setStoredTokens(null),
};

export const projectApi = {
  list: async () => request<Project[]>("projects"),
  get: async (id: string) => request<Project>(`projects/${id}`),
  create: async (data: { title: string }) =>
    request<Project>("projects", { method: "POST", body: JSON.stringify(data) }),
  update: async (id: string, data: Partial<Project>) =>
    request<Project>(`projects/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: async (id: string) => request<void>(`projects/${id}`, { method: "DELETE" }),
};

export const draftApi = {
  list: async (projectId: string) => request<Draft[]>(`drafts/project/${projectId}`),
  get: async (id: string) => request<Draft>(`drafts/${id}`),
  create: async (projectId: string, content: string) =>
    request<Draft>(`drafts/project/${projectId}`, { method: "POST", body: JSON.stringify({ content }) }),
  update: async (id: string, content: string) =>
    request<Draft>(`drafts/${id}`, { method: "PATCH", body: JSON.stringify({ content }) }),
  versions: async (projectId: string) =>
    request<Draft[]>(`drafts/project/${projectId}/versions`),
  diff: async (projectId: string, versionA: number, versionB: number) =>
    request<{ version_a: number; version_b: number; diff_html: string; additions: number; deletions: number }>(
      `drafts/project/${projectId}/diff?version_a=${versionA}&version_b=${versionB}`
    ),
};

export const assetApi = {
  listAll: async () => request<Asset[]>("assets/"),
  list: async (projectId: string) => request<Asset[]>(`assets/project/${projectId}`),
  upload: async (projectId: string, formData: FormData) => {
    const tokens = getStoredTokens();
    const headers: Record<string, string> = {};
    if (tokens?.access_token) {
      headers["Authorization"] = `Bearer ${tokens.access_token}`;
    }
    const response = await fetch(`${API_BASE_URL}/assets/project/${projectId}`, {
      method: "POST",
      headers,
      body: formData,
    });
    return response.json() as Promise<Asset>;
  },
  delete: async (id: string) => request<void>(`assets/${id}`, { method: "DELETE" }),
};

export const settingsApi = {
  getDimensions: async () =>
    request<{ dimensions: ReviewDimension[] }>("settings/dimensions"),
  updateDimensions: async (dimensions: ReviewDimension[]) =>
    request<{ message: string; dimensions: ReviewDimension[] }>("settings/dimensions", { method: "PUT", body: JSON.stringify({ dimensions }) }),
  getModels: async () =>
    request<{ vision_model: string; text_model: string; base_url: string; api_key: string }>("settings/models"),
  updateModels: async (data: { vision_model: string; text_model: string; base_url: string; api_key: string }) =>
    request<{ message: string; vision_model: string; text_model: string; base_url: string; api_key: string }>("settings/models", { method: "PUT", body: JSON.stringify(data) }),
  getReviewMode: async () =>
    request<{ default_mode: string; auto_review_on_save: boolean; review_timeout_seconds: number }>("settings/review-mode"),
  updateReviewMode: async (data: { default_mode: string; auto_review_on_save: boolean; review_timeout_seconds: number }) =>
    request<{ message: string; default_mode: string; auto_review_on_save: boolean; review_timeout_seconds: number }>("settings/review-mode", { method: "PUT", body: JSON.stringify(data) }),
  getCacheStats: async () =>
    request<{ total_entries: number; keys: string[] }>("settings/cache-stats"),
  clearCache: async () =>
    request<{ message: string }>("settings/cache/clear", { method: "POST" }),
};

export const reviewApi = {
  submit: async (data: ReviewRequestData) =>
    request<ReviewResult>("reviews", { method: "POST", body: JSON.stringify(data) }),
  getHistory: async (projectId: string) =>
    request<ReviewLog[]>(`reviews/project/${projectId}`),
  exportPdf: async (reviewId: string, draftId: string): Promise<Blob> => {
    const tokens = getStoredTokens();
    const headers: Record<string, string> = {};
    if (tokens?.access_token) {
      headers["Authorization"] = `Bearer ${tokens.access_token}`;
    }
    const response = await fetch(`${API_BASE_URL}/reviews/${reviewId}/pdf?draft_id=${draftId}`, {
      headers,
    });
    if (!response.ok) {
      throw new Error("PDF导出失败");
    }
    return response.blob();
  },
};

export const generateApi = {
  parseImage: async (projectId: string, file: File) => {
    const tokens = getStoredTokens();
    const formData = new FormData();
    formData.append("project_id", projectId);
    formData.append("file", file);
    const headers: Record<string, string> = {};
    if (tokens?.access_token) {
      headers["Authorization"] = `Bearer ${tokens.access_token}`;
    }
    const response = await fetch(`${API_BASE_URL}/generate/parse-image`, {
      method: "POST",
      headers,
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: response.statusText }));
      throw new Error(error.detail || "图片解析失败");
    }
    return response.json() as Promise<{ asset_id: string; topology_data: any }>;
  },
  analyzeCode: async (projectId: string, code: string, language: string = "python") => {
    const tokens = getStoredTokens();
    const formData = new FormData();
    formData.append("project_id", projectId);
    formData.append("code", code);
    formData.append("language", language);
    const headers: Record<string, string> = {};
    if (tokens?.access_token) {
      headers["Authorization"] = `Bearer ${tokens.access_token}`;
    }
    const response = await fetch(`${API_BASE_URL}/generate/analyze-code`, {
      method: "POST",
      headers,
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: response.statusText }));
      throw new Error(error.detail || "代码分析失败");
    }
    return response.json() as Promise<{ asset_id: string; code_analysis: any }>;
  },
  inferTechEffects: async (projectId: string, topologyData: any, codeAnalysis: any) => {
    const tokens = getStoredTokens();
    const formData = new FormData();
    formData.append("project_id", projectId);
    formData.append("topology_data", JSON.stringify(topologyData));
    formData.append("code_analysis", JSON.stringify(codeAnalysis));
    const headers: Record<string, string> = {};
    if (tokens?.access_token) {
      headers["Authorization"] = `Bearer ${tokens.access_token}`;
    }
    const response = await fetch(`${API_BASE_URL}/generate/tech-effects`, {
      method: "POST",
      headers,
      body: formData,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: response.statusText }));
      throw new Error(error.detail || "技术效果推断失败");
    }
    return response.json() as Promise<{ tech_effects: string[] }>;
  },
  streamDraft: async (
    projectId: string,
    topologyData: any,
    codeAnalysis: any,
    techEffects: string[],
    onChunk: (content: string) => void,
    onDone: (draftId: string, version: number) => void,
    onError: (error: Error) => void,
  ) => {
    const tokens = getStoredTokens();
    const formData = new FormData();
    formData.append("project_id", projectId);
    formData.append("topology_data", JSON.stringify(topologyData));
    formData.append("code_analysis", JSON.stringify(codeAnalysis));
    formData.append("tech_effects", JSON.stringify(techEffects));
    const headers: Record<string, string> = {};
    if (tokens?.access_token) {
      headers["Authorization"] = `Bearer ${tokens.access_token}`;
    }
    try {
      const response = await fetch(`${API_BASE_URL}/generate/draft/stream`, {
        method: "POST",
        headers,
        body: formData,
      });
      if (!response.ok) {
        throw new Error("草稿生成失败");
      }
      const reader = response.body?.getReader();
      if (!reader) throw new Error("无法读取响应流");
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataStr = line.slice(6);
            try {
              const data = JSON.parse(dataStr);
              if (data.done) {
                onDone(data.draft_id, data.version);
              } else if (data.content) {
                onChunk(data.content);
              }
            } catch {
              // skip
            }
          }
        }
      }
    } catch (error) {
      onError(error instanceof Error ? error : new Error(String(error)));
    }
  },
};

export { setStoredTokens, getStoredTokens };
