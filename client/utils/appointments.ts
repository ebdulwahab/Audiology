import { apiGet, apiPost, apiPatch } from "./api";

export type Appointment = {
  _id: string;
  patientId: string;
  patientName?: string;
  patientAge?: string;
  date: string;        // yyyy-mm-dd
  time: string;        // HH:mm
  type: string;
  clinician?: string;
  duration?: number;
  status: "scheduled" | "confirmed" | "in-progress" | "completed" | "cancelled";
  notes?: string;
  priority?: "routine" | "urgent" | "follow-up";
  reminderSent?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

// Helper to accept either [] or { items: [] }
function unwrapArray<T>(raw: any): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && Array.isArray(raw.items)) return raw.items as T[];
  return [];
}

export const getAppointments = async (q = ""): Promise<Appointment[]> => {
  const raw = await apiGet<any>(`/api/appointments${q}`);
  return unwrapArray<Appointment>(raw);
};

export const getPatientAppointments = (patientId: string) =>
  getAppointments(`?patientId=${encodeURIComponent(patientId)}`);

export const createAppointment = (data: Partial<Appointment>) =>
  apiPost<Appointment>("/api/appointments", data);

// Backend may accept PUT or PATCH for updates; your pages sometimes use PUT directly.
// This helper uses PATCH; keep using your direct PUT where needed (e.g., status updates).
export const updateAppointment = (id: string, data: Partial<Appointment>) =>
  apiPatch<Appointment>(`/api/appointments/${id}`, data);
