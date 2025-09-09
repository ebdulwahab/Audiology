import { apiGet } from "./api";

export type PatientDTO = {
  _id: string;
  id?: string;
  name?: string;
  fullName?: string;
  age?: string;
  ageYears?: number;
  ageMonths?: number;
  initials?: string;
  status?: string;
  condition?: string;
};

function normalizePatient(p: PatientDTO) {
  return {
    _id: p._id,
    id: p.id ?? p._id,
    name: p.fullName ?? p.name ?? "Unnamed Patient",
    initials:
      p.initials ??
      (p.fullName || p.name || "PT")
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase(),
    age:
      p.age ??
      (p.ageYears || p.ageMonths
        ? `${p.ageYears ?? 0}y ${p.ageMonths ?? 0}m`
        : ""),
    status: p.status ?? "active",
    condition: p.condition ?? "",
  };
}

export const getPatients = async () => {
  const raw = await apiGet<any>(`/api/patients`);

  // unwrap items if backend wraps the array
  const data = Array.isArray(raw) ? raw : raw?.items || [];

  return data.map(normalizePatient);
};

export const getPatient = async (id: string) => {
  const raw = await apiGet<PatientDTO>(`/api/patients/${id}`);
  return normalizePatient(raw);
};
