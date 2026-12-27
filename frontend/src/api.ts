import type {
  AgentCard,
  ChatResponse,
  EvalResults,
  Language,
  Scenario,
  Snapshot,
} from "./types";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || `Request failed: ${response.status}`);
  }
  return (await response.json()) as T;
}

export const api = {
  health: () => request<{ model_name: string; disclosure: string }>("/api/health"),
  reset: () => request<{ ok: boolean }>("/api/demo/reset", { method: "POST", body: "{}" }),
  scenarios: () => request<{ scenarios: Scenario[] }>("/api/demo/scenarios"),
  snapshot: () => request<Snapshot>("/api/clinic/snapshot"),
  chat: (appointment_id: string, message: string, language: Language) =>
    request<ChatResponse>("/api/agent/chat", {
      method: "POST",
      body: JSON.stringify({ appointment_id, message, language }),
    }),
  approve: (id: string) =>
    request(`/api/oversight/${id}/approve`, { method: "POST", body: "{}" }),
  reject: (id: string) =>
    request(`/api/oversight/${id}/reject`, { method: "POST", body: "{}" }),
  takeover: (id: string) =>
    request(`/api/oversight/${id}/takeover`, { method: "POST", body: "{}" }),
  evalResults: () => request<EvalResults>("/api/eval/results"),
  agentCard: () => request<AgentCard>("/api/agent-card"),
};
