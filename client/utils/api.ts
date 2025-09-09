// client/src/utils/api.ts

// Safe base URL:
// - If VITE_API_BASE is set (e.g., "http://localhost:3000" or your Render URL), we use it.
// - Otherwise, default to same-origin proxy ("") so requests go to the frontend host.
export const API_BASE: string =
  ((import.meta as any)?.env?.VITE_API_BASE as string) || "";

// Internal helper to produce better error messages
async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    try {
      const data = await res.json();
      const msg =
        (data && (data.message || data.error || data.detail)) ||
        JSON.stringify(data);
      throw new Error(msg || `HTTP ${res.status}`);
    } catch {
      const text = await res.text().catch(() => "");
      throw new Error(text || `HTTP ${res.status}`);
    }
  }
  return (await res.json()) as T;
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  return handle<T>(res);
}

export async function apiPost<T>(path: string, body: any): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  return handle<T>(res);
}

export async function apiPatch<T>(path: string, body: any): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  return handle<T>(res);
}
