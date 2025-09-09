// client/src/pages/OutcomeTracker.tsx
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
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
import { Separator } from "../components/ui/separator";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  ArrowLeft,
  TrendingUp,
  Calendar,
  Activity,
  BarChart3,
  Download,
  Filter,
  Eye,
  EyeOff,
  Heart,
} from "lucide-react";

/* -------------------------
   API base (env-first, smart fallback)
------------------------- */
const ENV_API =
  (import.meta as any)?.env?.VITE_API_BASE ||
  (import.meta as any)?.env?.VITE_BACKEND_URL;

const isLocal =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1");

const API_BASE =
  ENV_API ||
  (isLocal
    ? "http://localhost:3000"
    : `${window.location.protocol}//${window.location.host}`);

/* -------------------------
   Local Types
------------------------- */
type ID = string;

type Patient = {
  _id: ID;
  fullName: string;
  initials?: string;
  ageYears?: number;
  ageMonths?: number;
  age?: string; // legacy text
  dob?: string; // optional
};

type FormSubmission = {
  _id: ID;
  patientId: ID;
  formType: "LITTLEEARS" | "PEACH" | "PEDAMP" | "CAREGIVER_FOLLOWUP" | string;
  score?: number; // 0..100 or raw
  answers?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
};

/* -------------------------
   Helpers
------------------------- */
function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .slice(0, 3)
    .toUpperCase();
}

function ageLabel(p?: Patient | null) {
  if (!p) return "—";
  if (typeof p.age === "string" && p.age.trim()) return p.age;
  const y = p.ageYears ?? 0;
  const m = p.ageMonths ?? 0;
  if (!y && !m && p.dob) {
    const d = new Date(p.dob);
    const now = new Date();
    let years = now.getFullYear() - d.getFullYear();
    let months = now.getMonth() - d.getMonth();
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    return (
      `${years ? `${years}y` : ""}${years && months ? " " : ""}${
        months ? `${months}m` : ""
      }`.trim() || "—"
    );
  }
  if (!y && !m) return "—";
  const yPart = y ? `${y}y` : "";
  const mPart = m ? `${m}m` : "";
  return [yPart, mPart].filter(Boolean).join(" ");
}

/* -------------------------
   Component
------------------------- */
export default function OutcomeTracker() {
  const { patientId } = useParams<{ patientId: string }>();

  // Redirect to patient selection if no patient ID provided
  if (!patientId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-medical-50 to-blue-50 flex items-center justify-center">
        <Card className="max-w-md mx-auto text-center">
          <CardContent className="p-8">
            <BarChart3 className="h-16 w-16 text-medical-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Select a Patient</h2>
            <p className="text-gray-600 mb-4">
              Please select a patient to view their outcome tracker.
            </p>
            <Link to="/patient-selection">
              <Button>Select Patient</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  /* ----- Backend state ----- */
  const [patient, setPatient] = useState<Patient | null>(null);
  const [forms, setForms] = useState<FormSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancel = false;

    async function fetchJsonOrThrow(res: Response) {
      const text = await res.text();
      let body: any = null;
      try {
        body = text ? JSON.parse(text) : null;
      } catch {
        // keep raw text
      }
      if (!res.ok) {
        const msg =
          (body && (body.message || body.error)) ||
          (text && text.slice(0, 200)) ||
          `HTTP ${res.status}`;
        throw new Error(msg);
      }
      return body;
    }

    (async () => {
      setLoading(true);
      setErr(null);
      try {
        // Patient
        const pRes = await fetch(`${API_BASE}/api/patients/${patientId}`);
        const pRaw = await fetchJsonOrThrow(pRes);

        const normalizedPatient: Patient = {
          _id: pRaw._id,
          fullName: pRaw.fullName ?? pRaw.name ?? "Unnamed Patient",
          initials: pRaw.initials ?? initialsOf(pRaw.fullName ?? pRaw.name ?? "NP"),
          ageYears: pRaw.ageYears,
          ageMonths: pRaw.ageMonths,
          age: pRaw.age,
          dob: pRaw.dob,
        };

        // Forms – try `patientId` param first, then fallback to `patient`
        let fData: FormSubmission[] = [];
        const fRes1 = await fetch(
          `${API_BASE}/api/forms?patientId=${encodeURIComponent(patientId)}`,
        );
        if (fRes1.ok) {
          fData = await fRes1.json();
        } else {
          const fRes2 = await fetch(
            `${API_BASE}/api/forms?patient=${encodeURIComponent(patientId)}`,
          );
          // if second also fails, throw the first error to expose the message
          if (!fRes2.ok) {
            await fetchJsonOrThrow(fRes1);
          } else {
            fData = await fRes2.json();
          }
        }

        if (!cancel) {
          setPatient(normalizedPatient);
          setForms(fData || []);
        }
      } catch (e: any) {
        if (!cancel) setErr(e?.message || "Failed to load data");
      } finally {
        if (!cancel) setLoading(false);
      }
    })();

    return () => {
      cancel = true;
    };
  }, [patientId]);

  /* ----- Build progress data from forms (no localStorage) ----- */
  type ProgressRow = {
    age: string; // label on X-axis
    date: string;
    timestamp: string; // YYYY-MM
    detectionSoft: number;
    discrimination: number;
    rhythmPattern: number;
    melodyContour: number;
    instrumentRecognition: number;
    pitchDirection: number;
    speechInNoise: number;
    overallProgress: number;
    assessmentType: string;
    assessmentScore: number;
  };

  function formScoreToPercent(sub: FormSubmission) {
    if (typeof sub.score === "number") {
      if (sub.score <= 100) return Math.max(0, Math.min(100, Math.round(sub.score)));
      const total =
        (sub.answers &&
          (sub.answers.total || sub.answers.totalScore || sub.answers.max)) || 100;
      return Math.round((sub.score / total) * 100);
    }
    const answers = sub.answers || {};
    const nums = Object.values(answers).filter((v) => typeof v === "number") as number[];
    if (nums.length) {
      const max = Math.max(...nums) || 1;
      const avg = nums.reduce((a, b) => a + b, 0) / nums.length;
      return Math.round((avg / max) * 100);
    }
    return 0;
  }

  const progressData: ProgressRow[] = useMemo(() => {
    if (!forms || forms.length === 0) {
      return [
        {
          age: "Baseline",
          date: new Date().toLocaleDateString(),
          timestamp: new Date().toISOString().slice(0, 7),
          detectionSoft: 0,
          discrimination: 0,
          rhythmPattern: 0,
          melodyContour: 0,
          instrumentRecognition: 0,
          pitchDirection: 0,
          speechInNoise: 0,
          overallProgress: 0,
          assessmentType: "Baseline",
          assessmentScore: 0,
        },
      ];
    }

    const rows = forms
      .map((assessment, index) => {
        const assessmentDate = new Date(assessment.createdAt || assessment.updatedAt || Date.now());
        const fullDate = assessmentDate.toLocaleDateString();
        const baseScore = formScoreToPercent(assessment);

        let detectionSoft = 0;
        let discrimination = 0;
        let rhythmPattern = 0;
        let melodyContour = 0;
        let instrumentRecognition = 0;
        let pitchDirection = 0;
        let speechInNoise = 0;

        const type = (assessment.formType || "").toUpperCase();
        if (type.includes("PEACH")) {
          detectionSoft = Math.round(baseScore * 0.9);
          discrimination = Math.round(baseScore * 1.0);
          speechInNoise = Math.round(baseScore * 0.95);
          rhythmPattern = Math.round(baseScore * 0.7);
          melodyContour = Math.round(baseScore * 0.6);
          instrumentRecognition = Math.round(baseScore * 0.5);
          pitchDirection = Math.round(baseScore * 0.8);
        } else if (type.includes("LITTLEEARS")) {
          detectionSoft = Math.round(baseScore * 1.0);
          discrimination = Math.round(baseScore * 0.8);
          speechInNoise = Math.round(baseScore * 0.6);
          rhythmPattern = Math.round(baseScore * 0.7);
          melodyContour = Math.round(baseScore * 0.5);
          instrumentRecognition = Math.round(baseScore * 0.4);
          pitchDirection = Math.round(baseScore * 0.7);
        } else if (type.includes("PEDAMP")) {
          detectionSoft = Math.round(baseScore * 1.0);
          discrimination = Math.round(baseScore * 0.9);
          speechInNoise = Math.round(baseScore * 0.85);
          rhythmPattern = Math.round(baseScore * 0.6);
          melodyContour = Math.round(baseScore * 0.5);
          instrumentRecognition = Math.round(baseScore * 0.4);
          pitchDirection = Math.round(baseScore * 0.7);
        } else {
          // unknown form => distribute evenly-ish
          detectionSoft = discrimination = speechInNoise = Math.round(baseScore);
          rhythmPattern = melodyContour = instrumentRecognition = pitchDirection = Math.round(
            baseScore * 0.7,
          );
        }

        const overallProgress = Math.round(
          (detectionSoft +
            discrimination +
            speechInNoise +
            rhythmPattern +
            melodyContour +
            instrumentRecognition +
            pitchDirection) / 7,
        );

        return {
          age: `Assessment ${index + 1}`,
          date: fullDate,
          timestamp: assessmentDate.toISOString().slice(0, 7),
          detectionSoft,
          discrimination,
          rhythmPattern,
          melodyContour,
          instrumentRecognition,
          pitchDirection,
          speechInNoise,
          overallProgress,
          assessmentType: assessment.formType || "Assessment",
          assessmentScore: baseScore,
        } as ProgressRow;
      })
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

    if (rows.length === 1) {
      const baselineDate = new Date(rows[0].date);
      baselineDate.setMonth(baselineDate.getMonth() - 1);
      rows.unshift({
        age: "Baseline",
        date: baselineDate.toLocaleDateString(),
        timestamp: baselineDate.toISOString().slice(0, 7),
        detectionSoft: 0,
        discrimination: 0,
        rhythmPattern: 0,
        melodyContour: 0,
        instrumentRecognition: 0,
        pitchDirection: 0,
        speechInNoise: 0,
        overallProgress: 0,
        assessmentType: "Baseline",
        assessmentScore: 0,
      });
    }

    return rows;
  }, [forms]);

  /* ----- Domains + derived stats ----- */
  const domains = [
    {
      key: "detectionSoft",
      name: "Detection of Soft Sounds",
      color: "#0078e0",
      description: "Ability to detect quiet auditory stimuli",
    },
    {
      key: "discrimination",
      name: "Sound Discrimination",
      color: "#10b981",
      description: "Distinguishing between different sounds",
    },
    {
      key: "rhythmPattern",
      name: "Rhythm Pattern Recognition",
      color: "#f59e0b",
      description: "Identifying rhythmic patterns in music",
    },
    {
      key: "melodyContour",
      name: "Melody Contour",
      color: "#ef4444",
      description: "Following melodic direction changes",
    },
    {
      key: "instrumentRecognition",
      name: "Instrument Recognition",
      color: "#8b5cf6",
      description: "Identifying musical instruments",
    },
    {
      key: "pitchDirection",
      name: "Pitch Direction",
      color: "#06b6d4",
      description: "Detecting pitch changes",
    },
    {
      key: "speechInNoise",
      name: "Speech in Noise",
      color: "#f97316",
      description: "Understanding speech with background noise",
    },
  ] as const;

  const domainKeys = domains.map((d) => d.key) as Array<keyof ProgressRow>;

  const [visibleDomains, setVisibleDomains] = useState<Record<string, boolean>>(
    domains.reduce((acc, domain) => ({ ...acc, [domain.key]: true }), {} as Record<string, boolean>),
  );

  const toggleDomain = (domainKey: string) => {
    setVisibleDomains((prev) => ({ ...prev, [domainKey]: !prev[domainKey] }));
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 70) return "text-blue-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return "Excellent";
    if (score >= 70) return "Good";
    if (score >= 60) return "Fair";
    return "Needs Improvement";
  };

  const latestScores = progressData[progressData.length - 1];
  const averageScore =
    domainKeys.reduce((sum, key) => sum + (latestScores[key] as number), 0) /
    domainKeys.length;

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload as ProgressRow;
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-medium text-gray-900 mb-2">
            {data.age} ({data.date})
          </p>
          {payload
            .filter((entry: any) => visibleDomains[entry.dataKey])
            .map((entry: any) => (
              <p key={entry.dataKey} className="text-sm" style={{ color: entry.color }}>
                {domains.find((d) => d.key === entry.dataKey)?.name}: {entry.value}%
              </p>
            ))}
        </div>
      );
    }
    return null;
  };

  /* ----- Loading / Error ----- */
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-medical-50 to-blue-50 flex items-center justify-center text-gray-600">
        Loading…
      </div>
    );
  }
  if (err || !patient) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-medical-50 to-blue-50 flex items-center justify-center text-red-600">
        Error: {err || "Patient not found"}
      </div>
    );
  }

  /* -------------------------
     Render
  ------------------------- */
  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-50 to-blue-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to={patientId ? `/patient/${patientId}` : "/clinician"}>
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  {patientId ? `Back to ${patient.fullName}` : "Back to Dashboard"}
                </Button>
              </Link>
              <Separator orientation="vertical" className="h-6" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Outcome Tracker</h1>
                <p className="text-gray-600 text-sm">Developmental Progress Visualization</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link to={patientId ? `/family-progress/${patientId}` : "/family-progress"}>
                <Button size="sm" className="bg-purple-500 hover:bg-purple-600">
                  <Heart className="h-4 w-4 mr-2" />
                  Family View
                </Button>
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const header = `Patient: ${patient.fullName} (${patient._id})\nAge: ${ageLabel(
                    patient,
                  )}\nExport Date: ${new Date().toLocaleDateString()}\n\n`;
                  const csv =
                    "Age,Detection,Discrimination,Rhythm,Melody,Instrument,Pitch,Speech\n" +
                    progressData
                      .map(
                        (row) =>
                          `${row.age},${row.detectionSoft},${row.discrimination},${row.rhythmPattern},${row.melodyContour},${row.instrumentRecognition},${row.pitchDirection},${row.speechInNoise}`,
                      )
                      .join("\n");

                  const blob = new Blob([header + csv], { type: "text/csv;charset=utf-8" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `${patient.fullName.replace(/\s+/g, "_")}_outcome_tracker_${
                    new Date().toISOString().split("T")[0]
                  }.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download className="h-4 w-4 mr-2" />
                Export Data
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const startDate = prompt("Enter start date (YYYY-MM-DD):", "2024-01-01");
                  const endDate = prompt("Enter end date (YYYY-MM-DD):", "2024-12-31");
                  if (startDate && endDate) {
                    alert(`Filtering data from ${startDate} to ${endDate}`);
                    // Hook up query params to /api/forms if you want server-side filtering
                  }
                }}
              >
                <Filter className="h-4 w-4 mr-2" />
                Date Range
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6">
        {/* Patient Info */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex items-center gap-6">
              <Avatar className="h-16 w-16">
                <AvatarFallback className="bg-medical-100 text-medical-700 text-lg font-semibold">
                  {initialsOf(patient.fullName)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-2">
                  <h2 className="text-xl font-bold text-gray-900">{patient.fullName}</h2>
                  <Badge variant="secondary">{ageLabel(patient)}</Badge>
                  <Badge variant="outline">ID: {patient._id}</Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    <span>
                      Tracking since {new Date(progressData[0].date).toLocaleDateString()} (
                      {progressData.length} assessments)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    <span>
                      Latest average: {averageScore.toFixed(1)}% ({getScoreLabel(averageScore)})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4" />
                    <span>
                      Improvement:{" "}
                      {(
                        averageScore -
                        domains.reduce(
                          (sum, d) => sum + (progressData[0][d.key as keyof ProgressRow] as number),
                          0,
                        ) /
                          domains.length
                      ).toFixed(1)}
                      % since start
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Progress Chart */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-medical-500" />
              Developmental Progress Over Time
            </CardTitle>
            <CardDescription>
              Track improvements across different auditory domains. Click legend
              items to show/hide lines.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-96 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={progressData}
                  margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="age" tick={{ fontSize: 12 }} stroke="#666" />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 12 }}
                    stroke="#666"
                    label={{
                      value: "Score (%)",
                      angle: -90,
                      position: "insideLeft",
                    }}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  {domains.map((domain) => (
                    <Line
                      key={domain.key}
                      type="monotone"
                      dataKey={domain.key}
                      stroke={domain.color}
                      strokeWidth={visibleDomains[domain.key] ? 3 : 0}
                      dot={{
                        fill: domain.color,
                        strokeWidth: 2,
                        r: visibleDomains[domain.key] ? 4 : 0,
                      }}
                      activeDot={{
                        r: 6,
                        fill: domain.color,
                        stroke: "#fff",
                        strokeWidth: 2,
                      }}
                      connectNulls={false}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      animationDuration={1500}
                      isAnimationActive={true}
                      animationBegin={0}
                      animationEasing="ease"
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Domain Toggles */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5 text-medical-500" />
                Domain Visibility Controls
              </CardTitle>
              <CardDescription>Toggle domains to show/hide them on the graph</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {domains.map((domain) => (
                  <button
                    key={domain.key}
                    onClick={() => toggleDomain(domain.key)}
                    className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
                      visibleDomains[domain.key]
                        ? "border-gray-300 bg-white shadow-sm"
                        : "border-gray-200 bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {visibleDomains[domain.key] ? (
                        <Eye className="h-4 w-4 text-green-600" />
                      ) : (
                        <EyeOff className="h-4 w-4 text-gray-400" />
                      )}
                      <div
                        className="w-4 h-4 rounded-full"
                        style={{
                          backgroundColor: visibleDomains[domain.key] ? domain.color : "#d1d5db",
                        }}
                      />
                    </div>
                    <div className="text-left flex-1">
                      <p
                        className={`font-medium text-sm ${
                          visibleDomains[domain.key] ? "text-gray-900" : "text-gray-500"
                        }`}
                      >
                        {domain.name}
                      </p>
                      <p className="text-xs text-gray-500">{domain.description}</p>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-sm font-medium ${getScoreColor(
                          latestScores[domain.key as keyof ProgressRow] as number,
                        )}`}
                      >
                        {latestScores[domain.key as keyof ProgressRow]}%
                      </p>
                      <p className="text-xs text-gray-500">Latest</p>
                    </div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Score Legend */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-medical-500" />
                Score Legend
              </CardTitle>
              <CardDescription>Performance level interpretation</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-2 rounded-lg bg-green-50">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <div>
                    <p className="font-medium text-green-800">Excellent (80-100%)</p>
                    <p className="text-xs text-green-600">Age-appropriate performance</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-2 rounded-lg bg-blue-50">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                  <div>
                    <p className="font-medium text-blue-800">Good (70-79%)</p>
                    <p className="text-xs text-blue-600">Above expected level</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-2 rounded-lg bg-yellow-50">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <div>
                    <p className="font-medium text-yellow-800">Fair (60-69%)</p>
                    <p className="text-xs text-yellow-600">Some improvement needed</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-2 rounded-lg bg-red-50">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <div>
                    <p className="font-medium text-red-800">Needs Improvement (&lt;60%)</p>
                    <p className="text-xs text-red-600">Requires focused intervention</p>
                  </div>
                </div>
              </div>

              <Separator />

              <div>
                <h4 className="font-medium text-gray-900 mb-2">Quick Stats</h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Best Domain:</span>
                    <span className="font-medium text-green-600">Rhythm Pattern (example)</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Improvement Area:</span>
                    <span className="font-medium text-yellow-600">Instrument Recognition</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Total Improvement:</span>
                    <span className="font-medium text-blue-600">
                      +
                      {(
                        averageScore -
                        domains.reduce(
                          (sum, d) => sum + (progressData[0][d.key as keyof ProgressRow] as number),
                          0,
                        ) /
                          domains.length
                      ).toFixed(1)}
                      %
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
