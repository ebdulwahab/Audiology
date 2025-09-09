// client/src/pages/PatientProfile.tsx
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Separator } from "../components/ui/separator";
import {
  ArrowLeft,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Volume2,
  User,
  Phone,
  Mail,
  MapPin,
  FileText,
  Activity,
  Plus,
  Stethoscope,
  Shield,
} from "lucide-react";

/* ----------------------- API base ----------------------- */
/** Resolves to:
 * 1) VITE_API_BASE or VITE_BACKEND_URL if provided
 * 2) http://localhost:3000 when app is served from http://localhost:8080
 * 3) same-origin (window.location.origin)
 */
const API_BASE =
  (import.meta as any)?.env?.VITE_API_BASE ||
  (import.meta as any)?.env?.VITE_BACKEND_URL ||
  (typeof window !== "undefined" && window.location.host === "localhost:8080"
    ? "http://localhost:3000"
    : (typeof window !== "undefined" ? window.location.origin : ""));

/* ----------------------- Types ----------------------- */
type Patient = {
  _id: string;
  name?: string;
  fullName?: string;
  initials?: string;
  age?: string;
  dateOfBirth?: string; // preferred
  gender?: string;
  phone?: string;
  email?: string;
  address?: string;
  status?: "active" | "pending" | "inactive";
  lastVisit?: string;
  nextAppointment?: string;
  condition?: string; // diagnosis/problem

  // hearing
  hearingAidStatus?: string;
  hearingAidModel?: string;
  hearingLoss?: string;

  // guardians
  parentContact?: {
    mother?: string;
    father?: string;
    phone?: string;
    email?: string;
  };

  insurance?: string;

  alerts?: {
    overdueFollowup?: boolean;
    daysSinceLastFit?: number;
    complianceIssue?: boolean;
  };

  // legacy/synonyms that we normalize from
  dob?: string;                    // legacy
  illness?: string;                // legacy synonym of condition
  addressLine1?: string;           // legacy address parts
  city?: string;
  province?: string;
  postalCode?: string;
  insuranceName?: string;          // legacy synonym
};

type FormDoc = {
  _id: string;
  patientId: string;
  formType: string;
  score?: number;
  createdAt?: string;
  updatedAt?: string;
  answers?: any;
  status?: "completed" | "in-progress" | "pending";
};

/* ----------------------- helpers ----------------------- */
function joinAddress(p: Patient) {
  if (p.address && p.address.trim()) return p.address.trim();
  const parts = [p.addressLine1, p.city, p.province, p.postalCode]
    .map((x) => (x || "").trim())
    .filter(Boolean);
  return parts.length ? parts.join(", ") : "";
}

function normalizePatient(raw: Patient): Patient {
  const displayName = raw.fullName ?? raw.name ?? "Unnamed Patient";
  const initials =
    raw.initials ||
    displayName
      .trim()
      .split(/\s+/)
      .map((n) => n[0])
      .filter(Boolean)
      .join("")
      .toUpperCase();

  return {
    ...raw,
    name: displayName,
    initials,
    dateOfBirth: raw.dateOfBirth || raw.dob || "",
    condition: (raw.condition && raw.condition.trim()) || raw.illness || "",
    insurance: (raw.insurance && raw.insurance.trim()) || raw.insuranceName || "",
    address: joinAddress(raw),
  };
}

function humanizeFormType(formType: string) {
  const t = (formType || "").toUpperCase();
  if (t.includes("LITTLE")) return "LittlEARS Questionnaire";
  if (t.includes("PEACH")) return "PEACH Questionnaire";
  if (t.includes("UWO")) return "UWO PedAMP Questionnaire";
  if (t.includes("ABR")) return "ABR Assessment";
  return formType;
}

function formTypeToCategory(formType: string) {
  const t = (formType || "").toUpperCase();
  if (t.includes("PEACH")) return "communication";
  if (t.includes("LITTLE")) return "development";
  if (t.includes("UWO")) return "hearing_aid";
  return "assessment";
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

function getAssessmentIcon(type: string) {
  switch (type) {
    case "communication":
      return "💬";
    case "development":
      return "🌱";
    case "hearing_aid":
      return "🦻";
    default:
      return "📊";
  }
}

function getTimelineIcon(type: string) {
  switch (type) {
    case "assessment":
      return Activity;
    case "consultation":
      return User;
    case "evaluation":
      return Stethoscope;
    case "fitting":
      return Volume2;
    case "appointment":
      return Calendar;
    default:
      return FileText;
  }
}

/* ----------------------- Component ----------------------- */
export default function PatientProfile() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState("overview");

  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState<string | null>(null);

  const [patient, setPatient] = useState<Patient | null>(null);
  const [forms, setForms] = useState<FormDoc[]>([]);

  const [clinicalNotes, setClinicalNotes] = useState<any[]>([]);
  const [timelineEvents, setTimelineEvents] = useState<any[]>([]);

  /* ----------------------- Data load with robust fallback ----------------------- */
  useEffect(() => {
    let cancelled = false;

    async function fetchPatientPreferId(pid: string) {
      // 1) try the canonical endpoint
      const res = await fetch(`${API_BASE}/api/patients/${encodeURIComponent(pid)}`);
      if (res.ok) {
        return res.json();
      }

      // 2) if not found/invalid id, fallback to search endpoint
      if (res.status === 404 || res.status === 400) {
        const listRes = await fetch(
          `${API_BASE}/api/patients?q=${encodeURIComponent(pid)}&limit=1`
        );
        if (listRes.ok) {
          const payload = await listRes.json();
          const first = Array.isArray(payload)
            ? payload[0]
            : Array.isArray(payload?.items)
            ? payload.items[0]
            : null;
          if (first) return first;
        }
      }

      // throw with message from server if available
      let msg = `Patient not found (${res.status})`;
      try {
        const detail = await res.json();
        if (detail?.message) msg = detail.message + ` (${res.status})`;
      } catch {}
      throw new Error(msg);
    }

    async function run() {
      if (!id) return;
      setLoading(true);
      setLoadErr(null);
      try {
        // patient (with resilience)
        const raw = (await fetchPatientPreferId(id)) as Patient;
        if (cancelled) return;
        const p = normalizePatient(raw);
        setPatient(p);

        // forms
        const fRes = await fetch(`${API_BASE}/api/forms?patientId=${encodeURIComponent(p._id)}`);
        if (fRes.ok) {
          const rawF = await fRes.json();
          const list: FormDoc[] = Array.isArray(rawF) ? rawF : rawF?.items || [];
          if (!cancelled) setForms(list ?? []);
        } else if (!cancelled) {
          setForms([]);
        }

        // local notes & timeline
        if (!cancelled) {
          try {
            const storedNotes = localStorage.getItem(`clinicalNotes_${p._id}`);
            setClinicalNotes(storedNotes ? JSON.parse(storedNotes) : []);
          } catch {
            setClinicalNotes([]);
          }

          const baseTimeline: any[] = [];
          const nowFallback = new Date().toISOString();
          for (const form of (Array.isArray(forms) ? forms : []) as FormDoc[]) {
            baseTimeline.push({
              date: new Date(form.createdAt || form.updatedAt || nowFallback).toLocaleDateString(),
              type: "assessment",
              title: humanizeFormType(form.formType),
              description: `Completed ${humanizeFormType(form.formType)} assessment`,
              status: form.status || "completed",
              score: typeof form.score === "number" ? `${form.score}` : undefined,
            });
          }

          try {
            const storedTimeline = localStorage.getItem(`timelineEvents_${p._id}`);
            const extra = storedTimeline ? JSON.parse(storedTimeline) : [];
            baseTimeline.unshift(...(Array.isArray(extra) ? extra : []));
          } catch {}

          baseTimeline.sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
          );
          setTimelineEvents(baseTimeline);
        }
      } catch (err: any) {
        if (!cancelled) setLoadErr(err?.message || "Failed to load patient.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  /* ----------------------- Derived: assessments ----------------------- */
  const pedAMPAssessments = useMemo(() => {
    return (forms || []).map((form) => {
      const name = humanizeFormType(form.formType);
      const status = form.status || "completed";
      const scoreText = typeof form.score === "number" ? `${form.score}` : null;

      return {
        id: form._id,
        name,
        date: new Date(form.createdAt || form.updatedAt || Date.now()).toLocaleDateString(),
        status,
        score: scoreText,
        notes: scoreText ? `${name} completed (score: ${scoreText})` : `${name} submitted`,
        type: formTypeToCategory(form.formType),
      };
    });
  }, [forms]);

  /* ----------------------- Locals: save helpers ----------------------- */
  function saveClinicalNotes(notes: any[]) {
    if (!patient?._id) return;
    localStorage.setItem(`clinicalNotes_${patient._id}`, JSON.stringify(notes));
    setClinicalNotes(notes);
  }

  function saveTimelineEvents(events: any[]) {
    if (!patient?._id) return;
    localStorage.setItem(`timelineEvents_${patient._id}`, JSON.stringify(events));
    setTimelineEvents(events);
  }

  function addClinicalNote(note: string, type: string = "general") {
    const newNote = {
      date: new Date().toLocaleDateString(),
      author: "Dr. Johnson",
      note,
      type,
    };
    const updated = [newNote, ...clinicalNotes];
    saveClinicalNotes(updated);
  }

  function addTimelineEvent(title: string, description: string, type = "general") {
    const newEvent = {
      date: new Date().toLocaleDateString(),
      type,
      title,
      description,
      status: "completed",
    };
    const updated = [newEvent, ...timelineEvents];
    saveTimelineEvents(updated);
  }

  /* ----------------------- Guards ----------------------- */
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-600">
        Loading patient…
      </div>
    );
  }

  if (loadErr || !patient) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-center p-6">
        <p className="text-red-600 font-medium mb-2">Failed to load patient.</p>
        <p className="text-gray-600 mb-6">
          {loadErr || "Patient not found or an error occurred."}
        </p>
        <Button onClick={() => navigate("/patients")}>Back to Patients</Button>
      </div>
    );
  }

  const displayName = patient.name ?? patient.fullName ?? "Patient";
  const initials =
    patient.initials ||
    displayName
      .split(" ")
      .map((n) => n[0])
      .filter(Boolean)
      .join("")
      .toUpperCase();

  /* ----------------------- Render ----------------------- */
  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-50 to-blue-50">
      <div className="container mx-auto p-6 max-w-7xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/clinician")}
            className="rounded-full"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-gray-900">Patient Profile</h1>
            <p className="text-gray-600 mt-1">
              Comprehensive view of {displayName}&apos;s audiology care
            </p>
          </div>
          <div className="flex gap-2">
            <Link to={`/patient-selection?destination=outcomes&patient=${patient._id}`}>
              <Button variant="outline" size="sm">
                <Activity className="h-4 w-4 mr-2" />
                View Outcomes
              </Button>
            </Link>
            <Button
              size="sm"
              onClick={() => {
                const alertMessages = [
                  `🏥 ${displayName} - Complete Patient Overview`,
                  "",
                  `🔔 Current Status:`,
                  `• Next Appointment: ${patient.nextAppointment || "—"}`,
                  `• Last Visit: ${patient.lastVisit || "—"}`,
                  `• Hearing Aid Status: ${patient.hearingAidStatus || "—"}`,
                  `• Insurance: ${patient.insurance || "—"}`,
                  `• Address: ${patient.address || "—"}`,
                  `• DOB: ${patient.dateOfBirth || "—"}`,
                  `• Diagnosis: ${patient.condition || "—"}`,
                ];
                alert(alertMessages.join("\n"));
              }}
            >
              <FileText className="h-4 w-4 mr-2" />
              Generate Report
            </Button>
          </div>
        </div>

        {/* Summary */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex items-start gap-6">
              <Avatar className="h-20 w-20">
                <AvatarFallback className="bg-medical-100 text-medical-700 text-2xl">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">
                      {displayName}
                    </h2>

                    {/* Row: age, DOB, gender, last visit */}
                    <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-3">
                      <span className="flex items-center gap-1">
                        <User className="h-4 w-4" />
                        {patient.age || "—"} • DOB: {patient.dateOfBirth || "—"} •{" "}
                        {patient.gender || "—"}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        Last Visit: {patient.lastVisit || "—"}
                      </span>
                    </div>

                    {/* Badges: hearing + condition */}
                    <div className="flex flex-wrap items-center gap-3">
                      <Badge className="bg-medical-100 text-medical-700">
                        <Volume2 className="h-3 w-3 mr-1" />
                        {patient.hearingAidStatus || "—"}
                      </Badge>
                      <Badge variant="outline">{patient.hearingLoss || "—"}</Badge>
                      <Badge variant="secondary">{patient.hearingAidModel || "—"}</Badge>
                      {patient.condition ? (
                        <Badge variant="outline" className="flex items-center gap-1">
                          <Stethoscope className="h-3.5 w-3.5" />
                          {patient.condition}
                        </Badge>
                      ) : null}
                    </div>

                    {/* Row: insurance + address */}
                    <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-gray-700">
                      <span className="flex items-center gap-2">
                        <Shield className="h-4 w-4" />
                        Insurance: {patient.insurance || "—"}
                      </span>
                      <span className="flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        {patient.address || "—"}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-sm text-gray-600 mb-1">Next Appointment</p>
                    <p className="font-semibold text-medical-600">
                      {patient.nextAppointment || "—"}
                    </p>
                    {patient.alerts?.overdueFollowup && (
                      <div className="flex items-center gap-1 text-red-600 mt-2">
                        <AlertTriangle className="h-4 w-4" />
                        <span className="text-sm font-medium">
                          {patient.alerts.daysSinceLastFit} days since last fit
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="notes">Clinical Notes</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
          </TabsList>

          {/* Overview */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Contact */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Phone className="h-5 w-5 text-medical-500" />
                    Contact Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Primary Contact</p>
                    <p className="font-medium">
                      {patient.parentContact?.mother ||
                        patient.parentContact?.father ||
                        "Contact needed"}
                    </p>
                    <p className="text-sm text-gray-600">Parent/Guardian</p>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-gray-400" />
                    <span>{patient.parentContact?.phone || patient.phone || "—"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-gray-400" />
                    <span>{patient.parentContact?.email || patient.email || "—"}</span>
                  </div>
                  <div className="flex items-start gap-2 text-sm">
                    <MapPin className="h-4 w-4 text-gray-400 mt-0.5" />
                    <span>{patient.address || "—"}</span>
                  </div>
                  <Separator />
                  <div className="grid grid-cols-1 gap-2">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Insurance</p>
                      <p className="text-sm">{patient.insurance || "—"}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">Diagnosis</p>
                      <p className="text-sm">{patient.condition || "—"}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">DOB</p>
                      <p className="text-sm">{patient.dateOfBirth || "—"}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Assessments */}
              <Card className="lg:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Activity className="h-5 w-5 text-medical-500" />
                      Assessments
                    </CardTitle>
                    <CardDescription>Recent submitted forms</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Link to="/assessment/pedamp">
                      <Button size="sm" variant="outline">
                        <Plus className="h-4 w-4 mr-2" />
                        New PedAMP Assessment
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        alert(
                          `📊 ${displayName} - Assessment History\n\n` +
                            `Total: ${pedAMPAssessments.length}\n` +
                            `Completed: ${pedAMPAssessments.filter((a) => a.status === "completed").length}\n` +
                            `In Progress: ${pedAMPAssessments.filter((a) => a.status === "in-progress").length}\n` +
                            `Pending: ${pedAMPAssessments.filter((a) => a.status === "pending").length}\n\n` +
                            `Latest Scores:\n${
                              pedAMPAssessments
                                .filter((a) => a.score)
                                .map((a) => `• ${a.name}: ${a.score}`)
                                .join("\n") || "—"
                            }`
                        );
                      }}
                    >
                      <Activity className="h-4 w-4 mr-2" />
                      View History
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {pedAMPAssessments.length === 0 ? (
                      <div className="text-center py-8">
                        <Activity className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                        <p className="text-gray-500 text-sm mb-2">
                          No assessments completed yet
                        </p>
                        <p className="text-xs text-gray-400">
                          Start with a clinical assessment form below
                        </p>
                      </div>
                    ) : (
                      pedAMPAssessments.map((assessment) => (
                        <div
                          key={assessment.id}
                          className="flex items-center gap-4 p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                        >
                          <div className="text-2xl">
                            {getAssessmentIcon(assessment.type)}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-1">
                              <h4 className="font-medium text-gray-900">
                                {assessment.name}
                              </h4>
                              <Badge className={getStatusColor(assessment.status)}>
                                {assessment.status}
                              </Badge>
                              {assessment.score && (
                                <Badge variant="secondary">Score: {assessment.score}</Badge>
                              )}
                            </div>
                            <p className="text-sm text-gray-600 mb-1">
                              {assessment.notes}
                            </p>
                            <p className="text-xs text-gray-500">{assessment.date}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            {assessment.status === "completed" ? (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            ) : assessment.status === "pending" ? (
                              <Clock className="h-5 w-5 text-yellow-500" />
                            ) : (
                              <XCircle className="h-5 w-5 text-red-500" />
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Forms launcher */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="h-5 w-5 text-medical-500" />
                    Clinical Forms
                  </CardTitle>
                  <CardDescription>Standardized assessment questionnaires</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" })
                    }
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Form
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    {
                      title: "PEACH Questionnaire",
                      description: "Parent evaluation of communication in daily situations",
                      path: `/forms/peach?patient=${patient._id}`,
                      icon: "💬",
                    },
                    {
                      title: "LittlEARS Questionnaire",
                      description: "Early auditory development assessment",
                      path: `/forms/littleears?patient=${patient._id}`,
                      icon: "👂",
                    },
                    {
                      title: "UWO PedAMP Questionnaire",
                      description: "Pediatric hearing aid benefit evaluation",
                      path: `/forms/uwo-pedamp?patient=${patient._id}`,
                      icon: "🦻",
                    },
                    {
                      title: "ABR Assessment",
                      description: "Auditory brainstem response testing",
                      path: `/forms/abr?patient=${patient._id}`,
                      icon: "🧠",
                    },
                  ].map((form, index) => (
                    <Link key={index} to={form.path} className="block">
                      <div className="p-4 rounded-lg border border-gray-200 hover:bg-gray-50 hover:border-medical-300 transition-all cursor-pointer">
                        <div className="text-2xl mb-3">{form.icon}</div>
                        <h4 className="font-medium text-gray-900 mb-2">
                          {form.title}
                        </h4>
                        <p className="text-sm text-gray-600">{form.description}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Clinical Notes */}
          <TabsContent value="notes" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="h-5 w-5 text-medical-500" />
                    Clinical Notes
                  </CardTitle>
                  <CardDescription>
                    Documentation and observations for {displayName}
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    const note = prompt("Enter a new clinical note for " + displayName + ":");
                    if (note) addClinicalNote(note);
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Note
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {clinicalNotes.length === 0 ? (
                    <div className="text-center py-8">
                      <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500 text-sm mb-2">No clinical notes yet</p>
                      <p className="text-xs text-gray-400">
                        Add notes as assessments are completed
                      </p>
                    </div>
                  ) : (
                    clinicalNotes.map((note, index) => (
                      <div
                        key={index}
                        className="p-4 rounded-lg border border-gray-200 bg-white"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{note.type}</Badge>
                            <span className="text-sm text-gray-600">{note.date}</span>
                          </div>
                          <span className="text-sm font-medium text-gray-600">
                            {note.author}
                          </span>
                        </div>
                        <p className="text-gray-900">{note.note}</p>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Timeline */}
          <TabsContent value="timeline" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Clock className="h-5 w-5 text-medical-500" />
                    Patient Timeline
                  </CardTitle>
                  <CardDescription>
                    Chronological history of care for {displayName}
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    const title = prompt("Event title:");
                    if (!title) return;
                    const description = prompt("Event description:") || "";
                    addTimelineEvent(title, description);
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Event
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {timelineEvents.length === 0 ? (
                    <div className="text-center py-8">
                      <Clock className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500 text-sm mb-2">No timeline events yet</p>
                      <p className="text-xs text-gray-400">
                        Timeline will populate as assessments and appointments are
                        completed
                      </p>
                    </div>
                  ) : (
                    timelineEvents.map((event, index) => {
                      const Icon = getTimelineIcon(event.type);
                      return (
                        <div
                          key={index}
                          className="flex items-start gap-4 p-4 rounded-lg border border-gray-200 bg-white"
                        >
                          <div className="p-2 rounded-full bg-medical-100">
                            <Icon className="h-4 w-4 text-medical-600" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-1">
                              <h4 className="font-medium text-gray-900">
                                {event.title}
                              </h4>
                              <Badge className={getStatusColor(event.status)}>
                                {event.status}
                              </Badge>
                              {event.score && (
                                <Badge variant="secondary">{event.score}</Badge>
                              )}
                              {event.time && (
                                <Badge variant="outline">{event.time}</Badge>
                              )}
                            </div>
                            <p className="text-sm text-gray-600 mb-1">
                              {event.description}
                            </p>
                            <p className="text-xs text-gray-500">{event.date}</p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
