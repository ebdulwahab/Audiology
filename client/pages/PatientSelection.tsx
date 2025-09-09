// client/src/pages/PatientSelection.tsx
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { Avatar, AvatarFallback } from "../components/ui/avatar";
import {
  ArrowLeft,
  Search,
  User,
  Calendar,
  Activity,
  BarChart3,
  Users,
} from "lucide-react";

const API_BASE =
  (import.meta as any)?.env?.VITE_API_BASE || "http://localhost:3000";

type BackendPatient = {
  _id?: string;
  id?: string;
  name: string;
  age?: string;
  status?: string;
  // allow extra fields (safe parsing)
  [key: string]: any;
};

type PatientCard = {
  id: string;
  name: string;
  age: string;
  lastAssessment: string;
  assessmentCount: number;
  status: string;
};

export default function PatientSelection() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const destination = searchParams.get("destination") || "outcome-tracker";

  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [patients, setPatients] = useState<PatientCard[]>([]);

  // --- helpers ---
  function computeAssessmentInfo(pid: string): {
    lastAssessment: string;
    assessmentCount: number;
  } {
    try {
      const assessments = JSON.parse(
        localStorage.getItem(`assessments_${pid}`) || "[]"
      ) as Array<{ date?: string; datetime?: string }>;

      const assessmentCount = Array.isArray(assessments)
        ? assessments.length
        : 0;

      if (assessmentCount === 0) {
        return { lastAssessment: "No assessments yet", assessmentCount: 0 };
      }

      const last = assessments[assessmentCount - 1];
      const lastDateStr = last?.datetime || last?.date;
      if (!lastDateStr) {
        return { lastAssessment: "Unknown", assessmentCount };
      }

      const lastDate = new Date(lastDateStr);
      const daysAgo = Math.floor(
        (Date.now() - lastDate.getTime()) / (1000 * 60 * 60 * 24)
      );

      let label = "";
      if (daysAgo === 0) label = "Today";
      else if (daysAgo === 1) label = "Yesterday";
      else if (daysAgo < 7) label = `${daysAgo} days ago`;
      else if (daysAgo < 30) label = `${Math.floor(daysAgo / 7)} weeks ago`;
      else label = `${Math.floor(daysAgo / 30)} months ago`;

      return { lastAssessment: label, assessmentCount };
    } catch {
      return { lastAssessment: "No assessments yet", assessmentCount: 0 };
    }
  }

  // --- load from backend (no hardcoded patients) ---
  useEffect(() => {
    let cancelled = false;

    async function loadPatients() {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/api/patients`);
        if (!res.ok) throw new Error(`Failed to load patients (${res.status})`);
        const data = (await res.json()) as BackendPatient[];

        const normalized: PatientCard[] = (data || [])
          .filter((p) => p && (p._id || p.id) && p.name)
          .map((p) => {
            const pid = (p._id || p.id) as string;
            const { lastAssessment, assessmentCount } = computeAssessmentInfo(pid);
            return {
              id: pid,
              name: p.name,
              age: p.age || "—",
              lastAssessment,
              assessmentCount,
              status: (p.status as string) || "active",
            };
          });

        if (!cancelled) setPatients(normalized);
      } catch (e) {
        console.warn("PatientSelection: failed to load patients", e);
        if (!cancelled) setPatients([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPatients();
    return () => {
      cancelled = true;
    };
  }, []);

  // search
  const filteredPatients = useMemo(() => {
    if (!searchTerm) return patients;
    const q = searchTerm.toLowerCase();
    return patients.filter((p) => p.name.toLowerCase().includes(q));
  }, [patients, searchTerm]);

  const handlePatientSelect = (patientId: string) => {
    if (destination === "family-progress") {
      navigate(`/family-progress/${patientId}`);
    } else {
      navigate(`/outcome-tracker/${patientId}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-50 to-blue-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/clinician">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {destination === "family-progress"
                    ? "Select Patient for Family Progress Report"
                    : "Select Patient for Outcome Tracker"}
                </h1>
                <p className="text-gray-600 text-sm">
                  {destination === "family-progress"
                    ? "Choose a patient to view their family-friendly progress report"
                    : "Choose a patient to view their progress and outcomes"}
                </p>
              </div>
            </div>
            <Badge variant="secondary">
              <Users className="h-4 w-4 mr-1" />
              {patients.length} Patients
            </Badge>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* Search */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search patients by name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Loading / Empty */}
        {loading && (
          <Card className="text-center py-12 mb-6">
            <CardContent>
              <div className="flex items-center justify-center gap-2 text-gray-600">
                <div className="animate-spin h-4 w-4 border-2 border-gray-300 border-t-transparent rounded-full" />
                Loading patients…
              </div>
            </CardContent>
          </Card>
        )}

        {/* Patient Grid */}
        {!loading && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPatients.map((patient) => (
                <Card
                  key={patient.id}
                  className="hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() => handlePatientSelect(patient.id)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback className="bg-medical-100 text-medical-600">
                            {patient.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <CardTitle className="text-lg">{patient.name}</CardTitle>
                          <CardDescription>{patient.age}</CardDescription>
                        </div>
                      </div>
                      <Badge variant={patient.status === "active" ? "default" : "secondary"}>
                        {patient.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600 flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Last Assessment:
                        </span>
                        <span className="font-medium">{patient.lastAssessment}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600 flex items-center gap-1">
                          <Activity className="h-3 w-3" />
                          Total Assessments:
                        </span>
                        <Badge variant="outline">{patient.assessmentCount}</Badge>
                      </div>
                    </div>
                    <Button
                      className="w-full mt-4"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePatientSelect(patient.id);
                      }}
                    >
                      <BarChart3 className="h-4 w-4 mr-2" />
                      {destination === "family-progress"
                        ? "View Family Report"
                        : "View Outcome Tracker"}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>

            {filteredPatients.length === 0 && (
              <Card className="text-center py-12">
                <CardContent>
                  <User className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No patients found</h3>
                  <p className="text-gray-600">
                    {searchTerm ? `No patients match "${searchTerm}"` : "No patients available"}
                  </p>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}
