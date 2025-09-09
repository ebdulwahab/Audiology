// client/src/pages/PatientsList.tsx
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Avatar, AvatarFallback } from "../components/ui/avatar";
import { Input } from "../components/ui/input";

import { Search, User, Calendar, Phone, Mail } from "lucide-react";

/* ---------------------- API base ---------------------- */
/** Uses your Render URL by default; can be overridden via VITE_BACKEND_URL */
const API_BASE =
  (import.meta as any).env?.VITE_BACKEND_URL || "https://pediaudioapp.onrender.com";

/* ---------------------- types ---------------------- */
type Patient = {
  _id?: string;           // MongoDB id
  id?: string;            // fallback id (older local data)
  fullName: string;
  ageYears?: number | null;
  ageMonths?: number | null;
  parentPhone?: string | null;
  parentEmail?: string | null;
  illness?: string | null;
};

/* ---------------------- utils ---------------------- */
function getId(p: Patient): string {
  return (p._id || p.id || p.fullName || "").toString();
}
function initials(name: string): string {
  if (!name) return "PT";
  const parts = name.trim().split(/\s+/);
  const a = parts[0]?.[0] ?? "";
  const b = parts[1]?.[0] ?? "";
  return (a + b).toUpperCase();
}
function formatAge(y?: number | null, m?: number | null): string {
  const yy = typeof y === "number" ? y : 0;
  const mm = typeof m === "number" ? m : 0;
  if (yy === 0 && mm === 0) return "Age: N/A";
  if (yy === 0) return `${mm} mo`;
  if (mm === 0) return `${yy} yr`;
  return `${yy} yr ${mm} mo`;
}

/* ---------------------- component ---------------------- */
export default function PatientsList() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [query, setQuery] = useState<string>("");

  useEffect(() => {
    let isMounted = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`${API_BASE}/api/patients`, {
          headers: { "Content-Type": "application/json" },
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as Patient[] | { data: Patient[] };
        const list = Array.isArray(data) ? data : (data as any)?.data ?? [];
        if (isMounted) setPatients(list);
      } catch (e: any) {
        if (isMounted) setError(e?.message || "Failed to fetch patients");
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    load();
    return () => {
      isMounted = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter((p) => {
      const name = p.fullName?.toLowerCase() ?? "";
      const phone = p.parentPhone?.toLowerCase() ?? "";
      const email = p.parentEmail?.toLowerCase() ?? "";
      const ill = p.illness?.toLowerCase() ?? "";
      return (
        name.includes(q) ||
        phone.includes(q) ||
        email.includes(q) ||
        ill.includes(q)
      );
    });
  }, [patients, query]);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Patients</h1>
          <p className="text-sm text-muted-foreground">
            Browse and search patient records from the live database.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-72">
            <span className="pointer-events-none absolute left-2 top-2.5">
              <Search className="h-4 w-4 text-muted-foreground" />
            </span>
            <Input
              className="pl-8"
              placeholder="Search by name, phone, email, illness"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Link to="/patients/new">
            <Button>Add patient</Button>
          </Link>
        </div>
      </div>

      {/* States */}
      {loading && (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle>Loading patients…</CardTitle>
            <CardDescription>Please wait.</CardDescription>
          </CardHeader>
        </Card>
      )}

      {!loading && error && (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive">Error</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
        </Card>
      )}

      {!loading && !error && filtered.length === 0 && (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle>No patients found</CardTitle>
            <CardDescription>
              Try a different search or add a new patient.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Grid */}
      {!loading && !error && filtered.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const pid = getId(p);
            const safeLink = pid ? `/patients/${pid}` : "#";
            return (
              <Link key={pid || p.fullName} to={safeLink}>
                <Card className="hover:shadow-md transition-shadow">
                  <CardHeader className="flex flex-row items-center gap-4">
                    <Avatar className="h-12 w-12">
                      <AvatarFallback>{initials(p.fullName)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <CardTitle className="text-base">{p.fullName}</CardTitle>
                      <CardDescription className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        <span>{formatAge(p.ageYears, p.ageMonths)}</span>
                      </CardDescription>
                    </div>
                    {p.illness ? (
                      <Badge variant="secondary" className="whitespace-nowrap">
                        {p.illness}
                      </Badge>
                    ) : null}
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm text-muted-foreground">
                    {p.parentPhone ? (
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4" />
                        <span>{p.parentPhone}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 opacity-60">
                        <Phone className="h-4 w-4" />
                        <span>No phone</span>
                      </div>
                    )}
                    {p.parentEmail ? (
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        <span>{p.parentEmail}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 opacity-60">
                        <Mail className="h-4 w-4" />
                        <span>No email</span>
                      </div>
                    )}
                    {!pid && (
                      <div className="mt-2 flex items-center gap-2 text-amber-600">
                        <User className="h-4 w-4" />
                        <span>
                          This record has no id. Detail page link is disabled.
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
