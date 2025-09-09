// client/src/utils/doctor.ts

export type Doctor = {
  _id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
  avatarEmoji?: string;
  active?: boolean;
};

const API_BASE =
  (import.meta as any)?.env?.VITE_API_BASE ||
  (import.meta as any)?.env?.VITE_BACKEND_URL ||
  "http://localhost:3000";

export async function getCurrentDoctor(): Promise<Doctor | null> {
  const savedId = localStorage.getItem("currentDoctorId");

  try {
    // 1) Specific ID (if stored in localStorage)
    if (savedId) {
      const r = await fetch(`${API_BASE}/api/doctors/${savedId}`);
      if (r.ok) return (await r.json()) as Doctor;
    }

    // 2) Current/active doctor endpoint
    {
      const r = await fetch(`${API_BASE}/api/doctors/me/current`);
      if (r.ok) return (await r.json()) as Doctor;
    }

    // 3) Fallback: first from list
    {
      const r = await fetch(`${API_BASE}/api/doctors?limit=1`);
      if (r.ok) {
        const data = await r.json();
        if (Array.isArray(data)) return data[0] ?? null;
        // handle { items: [...] } wrapper too
        if (data?.items && Array.isArray(data.items)) return data.items[0] ?? null;
      }
    }
  } catch {
    // swallow errors, return null
  }

  return null;
}
