import { apiGet, apiPost, apiPatch } from "./api";

export type FollowUpAlert = {
  _id: string;
  patientId: string;
  patientName: string;
  type: string;
  message: string;
  priority: "urgent" | "high" | "medium" | "low";
  status: "active" | "resolved";
  dueDate: string;
  createdDate: string;
};

// Helper to accept either [] or { items: [] }
function unwrapArray<T>(raw: any): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && Array.isArray(raw.items)) return raw.items as T[];
  return [];
}

export const getAlerts = async (q = ""): Promise<FollowUpAlert[]> => {
  const raw = await apiGet<any>(`/api/alerts${q}`);
  return unwrapArray<FollowUpAlert>(raw);
};

export const getPatientAlerts = (patientId: string) =>
  getAlerts(`?patientId=${encodeURIComponent(patientId)}`);

export const createAlert = (data: Partial<FollowUpAlert>) =>
  apiPost<FollowUpAlert>("/api/alerts", data);

export const resolveAlert = (id: string) =>
  apiPatch<FollowUpAlert>(`/api/alerts/${id}`, { status: "resolved" });
