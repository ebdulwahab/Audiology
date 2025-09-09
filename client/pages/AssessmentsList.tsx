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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import {
  ArrowLeft,
  Search,
  Activity,
  User,
  Calendar,
  Clock,
  CheckCircle,
  AlertTriangle,
  FileText,
  Eye,
  Download,
  Plus,
} from "lucide-react";

/* ---------------------- helpers ---------------------- */
const API_BASE =
  (import.meta as any)?.env?.VITE_API_BASE || "http://localhost:3000";

type FormDoc = {
  _id: string;
  patientId: string;
  formType: string; // "ABR" | "LITTLEEARS" | "PEACH" | "UWO" etc.
  answers?: unknown;
  score?: number; // e.g. ABR ~ 0..7, PEACH/UWO ~ 0..5
  createdAt?: string;
  updatedAt?: string;
};

type PatientDoc = {
  _id: string;
  // depending on your model; we’ll support both demo ids like "EM" and ObjectIds
  id?: string;
  name?: string;
  initials?: string;
  age?: string;
};

function scoreToPercent(score: number | undefined, formType: string): number | null {
  if (score == null || isNaN(score as number)) return null;
  // normalize different scales to percentage for display
  const upper = formType.toUpperCase();
  if (upper.includes("ABR")) return Math.round((score / 7) * 100);    // 1..7
  if (upper.includes("PEACH")) return Math.round((score / 5) * 100);  // 1..5
  if (upper.includes("UWO")) return Math.round((score / 5) * 100);    // 1..5
  if (upper.includes("LITTLE")) return Math.round((score / 35) * 100); // if you later store LittlEARS as raw yes-count out of 35
  // fallback: assume already a percent-like number if <=100, else clamp
  if (score <= 100) return Math.round(score);
  return 100;
}

function getStatusColor(status: string) {
  switch (status) {
    case "completed":
      return "bg-green-100 text-green-800";
    case "in-progress":
      return "bg-blue-100 text-blue-800";
    case "pending":
      return "bg-yellow-100 text-yellow-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

function getPriorityColor(priority: string) {
  switch (priority) {
    case "high":
      return "bg-red-100 text-red-800 border-red-200";
    case "medium":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "routine":
      return "bg-green-100 text-green-800 border-green-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
}

function getScoreColor(scorePct: number) {
  if (scorePct >= 90) return "text-green-600";
  if (scorePct >= 75) return "text-blue-600";
  if (scorePct >= 60) return "text-yellow-600";
  return "text-red-600";
}

function getStatusIcon(status: string) {
  switch (status) {
    case "completed":
      return <CheckCircle className="h-4 w-4 text-green-600" />;
    case "in-progress":
      return <Clock className="h-4 w-4 text-blue-600" />;
    case "pending":
      return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
    default:
      return <FileText className="h-4 w-4 text-gray-600" />;
  }
}

/* ---------------------- component ---------------------- */
export default function AssessmentsList() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterType, setFilterType] = useState("all");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [forms, setForms] = useState<FormDoc[]>([]);
  const [patients, setPatients] = useState<PatientDoc[]>([]);

  // fetch forms + patients
  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      setLoading(true);
      setError(null);
      try {
        const [formsRes, patientsRes] = await Promise.all([
          fetch(`${API_BASE}/api/forms`),
          fetch(`${API_BASE}/api/patients`).catch(() => null), // patients API might be empty early on
        ]);

        if (!formsRes.ok) {
          const detail = await formsRes.json().catch(() => ({}));
          throw new Error(detail?.message || `Forms request failed (${formsRes.status})`);
        }
        const formsJson = (await formsRes.json()) as FormDoc[];

        let patientsJson: PatientDoc[] = [];
        if (patientsRes && patientsRes.ok) {
          patientsJson = (await patientsRes.json()) as PatientDoc[];
        }

        if (!cancelled) {
          setForms(formsJson || []);
          setPatients(patientsJson || []);
        }
      } catch (e: any) {
        if (!cancelled) setError(e?.message || "Failed to load assessments.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchData();
    return () => {
      cancelled = true;
    };
  }, []);

  // map patientId -> name/initials/age
  const patientMap = useMemo(() => {
    const map = new Map<string, { name: string; initials: string; age: string }>();
    for (const p of patients) {
      const key = (p.id as string) || (p._id as string) || "";
      if (!key) continue;
      const name = p.name || `Patient ${key}`;
      const initials =
        p.initials ||
        name
          .split(" ")
          .map((n) => n.charAt(0).toUpperCase())
          .join(".");
      const age = p.age || "N/A";
      map.set(key, { name, initials, age });
    }
    return map;
  }, [patients]);

  // shape UI items
  const assessments = useMemo(() => {
    return (forms || [])
      .map((f) => {
        const pid = f.patientId;
        const meta = patientMap.get(pid) || {
          name: `Patient ${pid}`,
          initials: pid?.slice(0, 2)?.toUpperCase() || "PT",
          age: "N/A",
        };
        const created =
          f.createdAt || new Date().toISOString();
        const scorePct = scoreToPercent(f.score, f.formType);
        return {
          id: f._id,
          patientId: pid,
          patientName: meta.name,
          patientInitials: meta.initials,
          patientAge: meta.age,
          assessmentType: formTypeToTitle(f.formType),
          status: "completed",
          scorePct,
          dateCompleted: new Date(created).toLocaleDateString(),
          datetime: created,
          completedBy: "Parent/Caregiver",
          priority: "routine",
          notes:
            scorePct != null
              ? `${formTypeToTitle(f.formType)} completed with ${scorePct}% score`
              : `${formTypeToTitle(f.formType)} completed`,
        };
      })
      .sort((a, b) => {
        const da = new Date(a.datetime).getTime();
        const db = new Date(b.datetime).getTime();
        return db - da;
      });
  }, [forms, patientMap]);

  const assessmentTypes = useMemo(
    () => Array.from(new Set(assessments.map((a) => a.assessmentType))),
    [assessments]
  );

  const filteredAssessments = useMemo(() => {
    return assessments.filter((a) => {
      const matchesSearch =
        a.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.assessmentType.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.patientInitials.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = filterStatus === "all" || a.status === filterStatus;
      const matchesType = filterType === "all" || a.assessmentType === filterType;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [assessments, searchTerm, filterStatus, filterType]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-700">
        Loading assessments…
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center text-red-600">
        Error: {error}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-50 to-blue-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 p-6">
        <div className="flex items-center gap-4">
          <Link to="/clinician">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Assessment Management
            </h1>
            <p className="text-gray-600 mt-1">
              View and manage all patient assessments • {assessments.length} total assessments
            </p>
          </div>
        </div>
      </header>

      <div className="p-6">
        {/* Filters and Search */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search by patient name or assessment type..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              <div className="flex gap-3">
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="in-progress">In Progress</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Filter by type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {assessmentTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Button
                  className="flex items-center gap-2"
                  onClick={() => {
                    const assessmentType = prompt(
                      "Select Assessment Type:\n1. PedAMP Assessment\n2. LittlEARS Questionnaire\n3. PEACH Questionnaire\n4. UWO PedAmp Form\n\nEnter the number (1-4):"
                    );

                    if (assessmentType) {
                      let route = "";
                      switch (assessmentType) {
                        case "1":
                          route = "/assessment/pedamp";
                          break;
                        case "2":
                          route = "/forms/littleears";
                          break;
                        case "3":
                          route = "/forms/peach";
                          break;
                        case "4":
                          route = "/forms/uwo-pedamp";
                          break;
                        default:
                          alert("Invalid selection.");
                          return;
                      }
                      if (route) window.location.href = route;
                    }
                  }}
                >
                  <Plus className="h-4 w-4" />
                  New Assessment
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Assessments</p>
                  <p className="text-2xl font-bold text-medical-600">
                    {assessments.length}
                  </p>
                </div>
                <Activity className="h-8 w-8 text-medical-400" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Completed</p>
                  <p className="text-2xl font-bold text-green-600">
                    {assessments.filter((a) => a.status === "completed").length}
                  </p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-400" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">In Progress</p>
                  <p className="text-2xl font-bold text-blue-600">0</p>
                </div>
                <Clock className="h-8 w-8 text-blue-400" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Pending</p>
                  <p className="text-2xl font-bold text-yellow-600">0</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-yellow-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Assessments List */}
        <Card>
          <CardHeader>
            <CardTitle>All Assessments</CardTitle>
            <CardDescription>
              {filteredAssessments.length} assessments found
              {searchTerm && ` for "${searchTerm}"`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredAssessments.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center gap-4 p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-medical-100 text-medical-700 text-sm font-medium">
                      {a.patientInitials}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <Link
                        to={`/patient/${a.patientId}`}
                        className="font-semibold text-gray-900 hover:text-medical-600"
                      >
                        {a.patientName}
                      </Link>
                      <Badge variant="secondary" className="text-xs">
                        {a.patientAge}
                      </Badge>
                      <Badge className={getPriorityColor(a.priority)}>
                        {a.priority}
                      </Badge>
                    </div>

                    <p className="text-sm text-medical-600 font-medium mb-1">
                      {a.assessmentType}
                    </p>

                    <p className="text-xs text-gray-600 mb-2">{a.notes}</p>

                    <div className="flex items-center gap-4 text-xs text-gray-600">
                      <div className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {a.completedBy}
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {a.dateCompleted}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <div className="flex items-center gap-2 mb-1">
                        {getStatusIcon(a.status)}
                        <Badge className={getStatusColor(a.status)}>
                          {a.status}
                        </Badge>
                      </div>
                      {a.scorePct != null && (
                        <p className={`text-sm font-bold ${getScoreColor(a.scorePct)}`}>
                          Score: {a.scorePct}%
                        </p>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="View Details"
                        onClick={() => {
                          const details = `Assessment Details:

Patient: ${a.patientName} (${a.patientAge})
Assessment Type: ${a.assessmentType}
Status: ${a.status}
${a.scorePct != null ? `Score: ${a.scorePct}%` : ""}
Completed: ${a.dateCompleted}
Clinician: ${a.completedBy}
Priority: ${a.priority}

Clinical Notes:
${a.notes}

Assessment has been completed and results are available for review.`;
                          alert(details);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        title="Download Report"
                        onClick={() => {
                          const reportContent = `PEDIATRIC AUDIOLOGY ASSESSMENT REPORT
============================================

Patient Information:
Name: ${a.patientName}
Age: ${a.patientAge}
Patient ID: ${a.patientId}

Assessment Details:
Type: ${a.assessmentType}
Date Completed: ${a.dateCompleted}
Clinician: ${a.completedBy}
${a.scorePct != null ? `Score: ${a.scorePct}%` : "Score: N/A"}

Clinical Notes:
${a.notes}

Assessment Results:
${
  a.scorePct != null
    ? a.scorePct >= 90
      ? "EXCELLENT - Patient shows excellent progress in auditory development."
      : a.scorePct >= 75
      ? "GOOD - Patient demonstrates good auditory skills with room for improvement."
      : a.scorePct >= 60
      ? "FAIR - Patient shows moderate progress. Additional intervention recommended."
      : "NEEDS ATTENTION - Patient requires focused intervention and follow-up."
    : "No numeric score provided."
}

Recommendations:
- Continue current treatment plan
- Schedule follow-up in 3 months
- Monitor progress closely
- Consider additional assessments if needed

Generated on: ${new Date().toLocaleDateString()}
PEDAMP Project
`;

                          const blob = new Blob([reportContent], { type: "text/plain" });
                          const url = window.URL.createObjectURL(blob);
                          const aLink = document.createElement("a");
                          aLink.href = url;
                          aLink.download = `${a.patientName.replace(/\s+/g, "_")}_${a.assessmentType.replace(/\s+/g, "_")}_Report_${a.dateCompleted}.txt`;
                          document.body.appendChild(aLink);
                          aLink.click();
                          window.URL.revokeObjectURL(url);
                          document.body.removeChild(aLink);

                          alert(`Assessment report for ${a.patientName} has been downloaded successfully!`);
                        }}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}

              {filteredAssessments.length === 0 && (
                <div className="text-center py-8">
                  <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 font-medium">No assessments found</p>
                  <p className="text-gray-500 text-sm">
                    {searchTerm ? `No assessments match your search criteria` : "No assessments available yet"}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ---------------------- tiny utils ---------------------- */
function formTypeToTitle(t: string) {
  const u = (t || "").toUpperCase();
  if (u.includes("ABR")) return "Amplification Benefit (ABR-like)";
  if (u.includes("PEACH")) return "PEACH Questionnaire";
  if (u.includes("UWO")) return "UWO PedAmp Form";
  if (u.includes("LITTLE")) return "LittlEARS Questionnaire";
  return t || "Assessment";
}
