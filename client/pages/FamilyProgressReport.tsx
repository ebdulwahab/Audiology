// client/src/pages/FamilyProgressReport.tsx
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
  Star,
  Heart,
  Calendar,
  TrendingUp,
  Download,
  Share,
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
  dob?: string; // optional ISO
};

type FormSubmission = {
  _id: ID;
  patientId: ID;
  formType: "LITTLEEARS" | "PEACH" | "PEDAMP" | "CAREGIVER_FOLLOWUP" | string;
  answers?: Record<string, any>;
  score?: number; // 0..100 or raw depending on form
  createdAt?: string;
  updatedAt?: string;
};

type Appointment = {
  _id: ID;
  patientId: ID;
  date: string; // yyyy-mm-dd
  time: string; // HH:mm
  type: string;
  clinician?: string;
  duration?: number;
  status: "scheduled" | "confirmed" | "in-progress" | "completed" | "cancelled" | string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
};

type Doctor = {
  _id: ID;
  fullName?: string;
  email?: string;
  isActive?: boolean;
};

type ChildData = {
  name: string;
  fullName: string;
  age: string;
  nickname: string;
  avatar: string;
};

/* -------------------------
   Helpers (date/formatting)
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
      `${years ? `${years}y` : ""}${years && months ? " " : ""}${months ? `${months}m` : ""}`.trim() ||
      "—"
    );
  }
  if (!y && !m) return "—";
  const yPart = y ? `${y}y` : "";
  const mPart = m ? `${m}m` : "";
  return [yPart, mPart].filter(Boolean).join(" ");
}

function toShortMonth(date: Date) {
  return date.toLocaleDateString("en-US", { month: "short" });
}
function toLongMonthYear(date: Date) {
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}
function ymdToDate(ymd: string, time?: string) {
  if (!ymd) return null;
  if (time) return new Date(`${ymd}T${time}:00`);
  return new Date(`${ymd}T00:00:00`);
}
function formatICSDate(dt: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    dt.getFullYear().toString() +
    pad(dt.getMonth() + 1) +
    pad(dt.getDate()) +
    "T" +
    pad(dt.getHours()) +
    pad(dt.getMinutes()) +
    pad(dt.getSeconds())
  );
}

/* -------------------------
   Main Component
------------------------- */
export default function FamilyProgressReport() {
  const { patientId } = useParams<{ patientId: string }>();

  /* ----- Backend state ----- */
  const [patient, setPatient] = useState<Patient | null>(null);
  const [forms, setForms] = useState<FormSubmission[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [currentDoctor, setCurrentDoctor] = useState<Doctor | null>(null);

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
        // keep raw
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
      if (!patientId) return;
      setLoading(true);
      setErr(null);
      try {
        // Patient
        const pRes = await fetch(`${API_BASE}/api/patients/${patientId}`);
        const pData = await fetchJsonOrThrow(pRes);
        const normalizedPatient: Patient = {
          _id: pData._id,
          fullName: pData.fullName ?? pData.name ?? "Unnamed Patient",
          initials: pData.initials ?? initialsOf(pData.fullName ?? pData.name ?? "NP"),
          ageYears: pData.ageYears,
          ageMonths: pData.ageMonths,
          age: pData.age,
          dob: pData.dob,
        };

        // Forms: try ?patientId=... then fallback to ?patient=...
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
          if (!fRes2.ok) {
            // throw first error text so user sees server message
            await fetchJsonOrThrow(fRes1);
          } else {
            fData = await fRes2.json();
          }
        }

        // Appointments: try ?patientId=... then fallback to ?patient=...
        let aData: Appointment[] = [];
        const aRes1 = await fetch(
          `${API_BASE}/api/appointments?patientId=${encodeURIComponent(patientId)}`,
        );
        if (aRes1.ok) {
          aData = await aRes1.json();
        } else {
          const aRes2 = await fetch(
            `${API_BASE}/api/appointments?patient=${encodeURIComponent(patientId)}`,
          );
          if (!aRes2.ok) {
            await fetchJsonOrThrow(aRes1);
          } else {
            aData = await aRes2.json();
          }
        }

        // Current doctor (optional)
        let doc: Doctor | null = null;
        try {
          const dRes = await fetch(`${API_BASE}/api/doctors/current`);
          if (dRes?.ok) {
            doc = (await dRes.json()) as Doctor;
          }
        } catch {
          // ignore
        }

        if (!cancel) {
          setPatient(normalizedPatient);
          setForms(fData || []);
          setAppointments(aData || []);
          setCurrentDoctor(doc);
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

  /* ----- Derived child data for UI ----- */
  const childData: ChildData = useMemo(() => {
    const fullName = patient?.fullName ?? "New Patient";
    const firstName = (fullName || "New").split(" ")[0] || "New";
    return {
      name: firstName,
      fullName,
      age: ageLabel(patient) || "—",
      nickname: firstName,
      avatar: "👶",
    };
  }, [patient]);

  /* ----- Build progress data from forms ----- */
  type ProgressPoint = {
    month: string;
    date: string; // "Month Year"
    overallProgress: number;
    hearingSkills: number;
    speechClarity: number;
    socialSkills: number;
    schoolReadiness: number;
    assessmentType: string;
    assessmentScore: number;
  };

  function formScoreToPercent(sub: FormSubmission) {
    if (typeof sub.score === "number") {
      if (sub.score <= 100) return Math.max(0, Math.min(100, Math.round(sub.score)));
      const total =
        (sub.answers && (sub.answers.total || sub.answers.totalScore || sub.answers.max)) || 100;
      return Math.round((sub.score / total) * 100);
    }
    const answers = sub.answers || {};
    const values = Object.values(answers).filter((v) => typeof v === "number") as number[];
    if (values.length) {
      const max = Math.max(...values) || 1;
      const avg = values.reduce((a, b) => a + b, 0) / values.length;
      return Math.round((avg / max) * 100);
    }
    return 0;
  }

  function mapFormToSkills(sub: FormSubmission, basePercent: number) {
    const t = (sub.formType || "").toUpperCase();
    let hearingSkills = 0;
    let speechClarity = 0;
    let socialSkills = 0;
    let schoolReadiness = 0;

    if (t.includes("PEACH")) {
      hearingSkills = Math.round(basePercent * 0.9);
      speechClarity = Math.round(basePercent * 1.0);
      socialSkills = Math.round(basePercent * 0.95);
      schoolReadiness = Math.round(basePercent * 0.8);
    } else if (t.includes("LITTLEEARS")) {
      hearingSkills = Math.round(basePercent * 1.0);
      speechClarity = Math.round(basePercent * 0.7);
      socialSkills = Math.round(basePercent * 0.6);
      schoolReadiness = Math.round(basePercent * 0.5);
    } else if (t.includes("PEDAMP")) {
      hearingSkills = Math.round(basePercent * 1.0);
      speechClarity = Math.round(basePercent * 0.85);
      socialSkills = Math.round(basePercent * 0.75);
      schoolReadiness = Math.round(basePercent * 0.8);
    } else {
      hearingSkills = speechClarity = socialSkills = schoolReadiness = Math.round(basePercent);
    }
    const overallProgress = Math.round(
      (hearingSkills + speechClarity + socialSkills + schoolReadiness) / 4,
    );

    return { hearingSkills, speechClarity, socialSkills, schoolReadiness, overallProgress };
  }

  const progressData: ProgressPoint[] = useMemo(() => {
    if (!forms || forms.length === 0) {
      return [
        {
          month: "Today",
          date: toLongMonthYear(new Date()),
          overallProgress: 0,
          hearingSkills: 0,
          speechClarity: 0,
          socialSkills: 0,
          schoolReadiness: 0,
          assessmentType: "Baseline",
          assessmentScore: 0,
        },
      ];
    }

    const points = forms
      .map((sub) => {
        const when = new Date(sub.createdAt || sub.updatedAt || Date.now());
        const percent = formScoreToPercent(sub);
        const skills = mapFormToSkills(sub, percent);
        return {
          month: toShortMonth(when),
          date: toLongMonthYear(when),
          ...skills,
          assessmentType: sub.formType || "Assessment",
          assessmentScore: percent,
        } as ProgressPoint;
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    if (points.length === 1) {
      const firstDate = new Date(points[0].date);
      const baseline = new Date(firstDate);
      baseline.setMonth(baseline.getMonth() - 1);
      points.unshift({
        month: toShortMonth(baseline),
        date: toLongMonthYear(baseline),
        overallProgress: 0,
        hearingSkills: 0,
        speechClarity: 0,
        socialSkills: 0,
        schoolReadiness: 0,
        assessmentType: "Baseline",
        assessmentScore: 0,
      });
    }
    return points;
  }, [forms]);

  /* ----- Progress analysis ----- */
  const analyzeProgress = (data: ProgressPoint[], childName: string) => {
    if (!data || data.length === 0) {
      return {
        mainMessage: `We're just getting started with ${childName}'s hearing journey!`,
        detailedAnalysis:
          "No assessment data available yet. Once we complete the initial evaluations, we'll have lots of exciting progress to share with you!",
        mood: "expectant",
        recommendations: [
          "Schedule initial hearing assessment",
          "Complete baseline evaluations",
          "Begin family training sessions",
        ],
      };
    }

    const latestData = data[data.length - 1];
    const isNewPatient = data.length === 1 && latestData.overallProgress === 0;

    if (isNewPatient) {
      return {
        mainMessage: `Welcome to ${childName}'s hearing journey!`,
        detailedAnalysis: `${childName} is a new patient and we haven't completed any assessments yet. This is an exciting time as we begin to understand ${childName}'s unique hearing profile and create a personalized plan for success.`,
        mood: "welcoming",
        recommendations: [
          "Complete comprehensive hearing evaluation",
          "Begin initial therapy sessions",
          "Establish daily hearing aid routine",
        ],
      };
    }

    const scores = [
      latestData.overallProgress,
      latestData.hearingSkills,
      latestData.speechClarity,
      latestData.socialSkills,
      latestData.schoolReadiness,
    ];
    const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;

    let improvement = 0;
    if (data.length > 1) {
      const previousData = data[data.length - 2];
      const prevAvg =
        [
          previousData.overallProgress,
          previousData.hearingSkills,
          previousData.speechClarity,
          previousData.socialSkills,
          previousData.schoolReadiness,
        ].reduce((a, b) => a + b, 0) / 5;
      improvement = avgScore - prevAvg;
    }

    let mainMessage, detailedAnalysis, mood, recommendations;
    if (avgScore >= 90) {
      mainMessage = `${childName} is absolutely thriving! 🌟`;
      detailedAnalysis = `${childName} is performing exceptionally well across all areas! With an average score of ${Math.round(
        avgScore,
      )}%, ${childName} is showing outstanding progress in hearing skills, speech development, and social interaction. This is truly remarkable achievement!`;
      mood = "celebrating";
      recommendations = [
        "Continue current excellent routine",
        "Consider advanced listening challenges",
        "Celebrate these amazing milestones!",
      ];
    } else if (avgScore >= 75) {
      mainMessage = `${childName} is making excellent progress! 🎉`;
      detailedAnalysis = `${childName} is doing really well with an average score of ${Math.round(
        avgScore,
      )}%. ${
        improvement > 0
          ? `We're especially excited to see ${Math.round(improvement)}% improvement since the last assessment!`
          : "The consistency in performance shows great dedication."
      } ${childName} is building strong foundations in all key areas.`;
      mood = "proud";
      recommendations = [
        "Keep up the great daily practice",
        "Try new listening activities",
        "Continue building on current strengths",
      ];
    } else if (avgScore >= 50) {
      mainMessage = `${childName} is working hard and making steady progress! 💪`;
      detailedAnalysis = `${childName} is on a positive path with ${Math.round(
        avgScore,
      )}% overall progress. ${
        improvement > 0
          ? `The ${Math.round(improvement)}% improvement shows that our strategies are working!`
          : "We're building important skills step by step."
      } Every day brings new opportunities for growth.`;
      mood = "encouraging";
      recommendations = [
        "Focus on consistent daily practice",
        "Celebrate small daily victories",
        "Work on areas needing extra support",
      ];
    } else if (avgScore >= 25) {
      mainMessage = `${childName} is in the early stages of the journey - every step counts! 🌱`;
      detailedAnalysis = `${childName} is building important foundational skills with ${Math.round(
        avgScore,
      )}% progress. This is a normal part of the hearing development process. ${
        improvement > 0
          ? `We're encouraged by the ${Math.round(improvement)}% improvement!`
          : "We're working together to establish strong basics."
      } Patience and consistency are key.`;
      mood = "supportive";
      recommendations = [
        "Focus on basic listening skills",
        "Ensure consistent hearing aid use",
        "Practice simple daily activities",
      ];
    } else {
      mainMessage = `${childName} is beginning an important journey! 🌟`;
      detailedAnalysis = `${childName} is just starting out, and that's perfectly okay! With ${Math.round(
        avgScore,
      )}% baseline progress, we have a clear starting point. Every child's hearing journey is unique, and we're here to support ${childName} every step of the way.`;
      mood = "hopeful";
      recommendations = [
        "Establish consistent routines",
        "Focus on hearing aid compliance",
        "Begin with simple listening exercises",
      ];
    }

    return { mainMessage, detailedAnalysis, mood, recommendations };
  };

  const progressAnalysis = analyzeProgress(progressData, childData.name);

  /* ----- Milestones (from forms) ----- */
  const recentMilestones = useMemo(() => {
    const list = (forms || []).map((sub) => {
      const when = new Date(sub.createdAt || sub.updatedAt || Date.now());
      const percent = formScoreToPercent(sub);
      let icon = "📋";
      let title = "Assessment Completed";
      let description = `Scored ${percent}%`;

      const t = (sub.formType || "").toUpperCase();
      if (t.includes("PEACH")) {
        icon = "🗣️";
        title = "Communication Assessment Completed";
        description = `${percent}% communication score`;
      } else if (t.includes("LITTLEEARS")) {
        icon = "👂";
        title = "Early Hearing Development Assessed";
        description = `${percent}% developmental score`;
      } else if (t.includes("PEDAMP")) {
        icon = "🎧";
        title = "Hearing Aid Benefits Evaluated";
        description = `${percent}% hearing aid benefit score`;
      }

      return {
        title,
        description,
        date: when.toLocaleDateString(),
        icon,
        category: "assessment",
      };
    });

    if (list.length === 0) {
      list.push({
        title: "Welcome to our clinic!",
        description: "Started the hearing journey with our team",
        date: new Date().toLocaleDateString(),
        icon: "🏥",
        category: "welcome",
      });
    }

    return list
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [forms]);

  /* ----- Latest progress snapshot for skill cards ----- */
  const latestProgress =
    progressData.length > 0 ? progressData[progressData.length - 1] : null;

  const skillAreas = [
    {
      name: "Hearing Skills",
      key: "hearingSkills",
      color: "#0078e0",
      icon: "👂",
      description: `How well ${childData.name} hears sounds around them`,
      currentLevel: latestProgress?.hearingSkills || 0,
    },
    {
      name: "Speech Clarity",
      key: "speechClarity",
      color: "#10b981",
      icon: "🗣️",
      description: `How clearly ${childData.name} speaks to others`,
      currentLevel: latestProgress?.speechClarity || 0,
    },
    {
      name: "Social Skills",
      key: "socialSkills",
      color: "#f59e0b",
      icon: "👫",
      description: `How ${childData.name} plays and talks with friends`,
      currentLevel: latestProgress?.socialSkills || 0,
    },
    {
      name: "School Readiness",
      key: "schoolReadiness",
      color: "#ef4444",
      icon: "📚",
      description: `${childData.name}'s learning and school skills`,
      currentLevel: latestProgress?.schoolReadiness || 0,
    },
  ] as const;

  const [selectedSkills, setSelectedSkills] = useState<Record<string, boolean>>(
    skillAreas.reduce(
      (acc, skill) => ({ ...acc, [skill.key]: true }),
      {} as Record<string, boolean>,
    ),
  );

  const toggleSkill = (skillKey: string) => {
    setSelectedSkills((prev) => ({ ...prev, [skillKey]: !prev[skillKey] }));
  };

  const getProgressDescription = (level: number) => {
    if (level >= 90) return { text: "Excellent! 🌟", color: "text-green-600" };
    if (level >= 80) return { text: "Great job! 😊", color: "text-blue-600" };
    if (level >= 70) return { text: "Good progress! 🙂", color: "text-yellow-600" };
    return { text: "Keep trying! 💪", color: "text-orange-600" };
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload as any;
      return (
        <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-medium text-gray-900 mb-2">{data.date}</p>
          {payload
            .filter((entry: any) => selectedSkills[entry.dataKey])
            .map((entry: any) => {
              const skill = skillAreas.find((s) => s.key === entry.dataKey);
              return (
                <div key={entry.dataKey} className="flex items-center gap-2 text-sm">
                  <span className="text-lg">{skill?.icon}</span>
                  <span style={{ color: entry.color }}>
                    {skill?.name}: {entry.value}%
                  </span>
                </div>
              );
            })}
        </div>
      );
    }
    return null;
  };

  const averageProgress = Math.round(
    skillAreas.reduce((sum, skill) => sum + (skill.currentLevel || 0), 0) /
      skillAreas.length,
  );

  /* ----- Upcoming appointment (next future) ----- */
  const nextAppointment = useMemo(() => {
    const now = new Date();
    return (appointments || [])
      .filter((a) => {
        if (a.status === "cancelled") return false;
        const dt = ymdToDate(a.date, a.time);
        return dt && dt.getTime() >= now.getTime();
      })
      .sort((a, b) => {
        const da = ymdToDate(a.date, a.time)!.getTime();
        const db = ymdToDate(b.date, b.time)!.getTime();
        return da - db;
      })[0];
  }, [appointments]);

  const clinicianDisplay =
    currentDoctor?.fullName || currentDoctor?.email || "Clinician";

  /* -------------------------
     Render
  ------------------------- */
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-600">
        Loading…
      </div>
    );
  }
  if (err) {
    return (
      <div className="min-h-screen flex items-center justify-center text-red-600">
        Error: {err}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50">
      {/* Header */}
      <div className="bg-white/90 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to={patientId ? `/outcome-tracker/${patientId}` : "/outcome-tracker"}>
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Clinical View
                </Button>
              </Link>
              <Separator orientation="vertical" className="h-6" />
              <div className="flex items-center gap-3">
                <Avatar className="h-8 w-8">
                  <AvatarFallback>{initialsOf(childData.fullName)}</AvatarFallback>
                </Avatar>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    {childData.name}'s Progress Report 📈
                  </h1>
                  <p className="text-gray-600 text-sm">
                    See how amazing your little one is doing!
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const nextApptStr = nextAppointment
                    ? `${new Date(
                        ymdToDate(nextAppointment.date, nextAppointment.time)!,
                      ).toLocaleDateString()} @ ${nextAppointment.time}`
                    : "Not scheduled";

                  const reportContent = `${childData.name} Family Progress Report
Generated: ${new Date().toLocaleDateString()}

Overall Progress: ${averageProgress}% (${getProgressDescription(averageProgress).text})

Recent Achievements:
${recentMilestones
  .slice(0, 3)
  .map((m, i) => `${i + 1}. ${m.title}`)
  .join("\n")}

Next Steps:
- Continue excellent progress
- Next appointment: ${nextApptStr}
- Keep up daily hearing aid use

Contact: ${clinicianDisplay}`;

                  const blob = new Blob([reportContent], { type: "text/plain" });
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement("a");
                  link.href = url;
                  link.download = `${childData.name}-progress-summary.txt`;
                  link.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download className="h-4 w-4 mr-2" />
                Save Report
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const shareText = `${childData.name} is making amazing progress! Overall score: ${averageProgress}%`;
                  if (navigator.share) {
                    navigator
                      .share({
                        title: `${childData.name}'s Progress Report`,
                        text: shareText,
                        url: window.location.href,
                      })
                      .catch(() => {});
                  } else {
                    navigator.clipboard.writeText(window.location.href);
                    alert("Link copied to clipboard!");
                  }
                }}
              >
                <Share className="h-4 w-4 mr-2" />
                Share
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* Child Header */}
        <Card className="mb-6 bg-gradient-to-r from-purple-100 to-pink-100 border-0">
          <CardContent className="p-6">
            <div className="flex items-center gap-6">
              <div className="text-6xl">{childData.avatar}</div>
              <div className="flex-1">
                <h2 className="text-3xl font-bold text-gray-900 mb-2">
                  {progressAnalysis.mainMessage}
                </h2>
                <div className="flex items-center gap-4 text-lg text-gray-700 mb-3">
                  <span>{childData.age} old</span>
                  <span>•</span>
                  <span>Overall progress: {averageProgress}%</span>
                  <span className={getProgressDescription(averageProgress).color}>
                    {getProgressDescription(averageProgress).text}
                  </span>
                </div>
                <p className="text-gray-600">{progressAnalysis.detailedAnalysis}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Progress Chart */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <TrendingUp className="h-6 w-6 text-purple-500" />
                {childData.name}'s Growing Skills 📊
              </CardTitle>
              <CardDescription className="text-base">
                Watch how {childData.nickname} has improved over the months!
                Click on the skills below to show/hide them.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* Skill Toggle Buttons */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                {skillAreas.map((skill) => (
                  <button
                    key={skill.key}
                    onClick={() => toggleSkill(skill.key)}
                    className={`p-3 rounded-lg border-2 text-left transition-all ${
                      selectedSkills[skill.key]
                        ? "border-purple-300 bg-purple-50"
                        : "border-gray-200 bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xl">{skill.icon}</span>
                      <span className="font-medium text-sm">{skill.name}</span>
                      <span className="text-xs font-bold" style={{ color: skill.color }}>
                        {skill.currentLevel}%
                      </span>
                    </div>
                    <p className="text-xs text-gray-600">{skill.description}</p>
                  </button>
                ))}
              </div>

              {/* Chart */}
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={progressData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#666" />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 12 }}
                      stroke="#666"
                      label={{ value: "Skill Level (%)", angle: -90, position: "insideLeft" }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    {skillAreas.map((skill) => (
                      <Line
                        key={skill.key}
                        type="monotone"
                        dataKey={skill.key}
                        stroke={skill.color}
                        strokeWidth={selectedSkills[skill.key] ? 4 : 0}
                        dot={{
                          fill: skill.color,
                          strokeWidth: 2,
                          r: selectedSkills[skill.key] ? 6 : 0,
                        }}
                        activeDot={{
                          r: 8,
                          fill: skill.color,
                          stroke: "#fff",
                          strokeWidth: 3,
                        }}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* AI-Powered Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <TrendingUp className="h-6 w-6 text-blue-500" />
                Next Steps for {childData.name} 💡
              </CardTitle>
              <CardDescription className="text-base">
                Personalized recommendations based on current progress
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {progressAnalysis.recommendations.map((rec, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 p-3 rounded-lg bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200"
                >
                  <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold">
                    {index + 1}
                  </div>
                  <p className="text-gray-700 flex-1">{rec}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Recent Celebrations */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Star className="h-6 w-6 text-yellow-500" />
                Recent Celebrations! 🎊
              </CardTitle>
              <CardDescription className="text-base">
                {recentMilestones.length > 1
                  ? `Amazing things ${childData.name} has accomplished lately`
                  : `The beginning of ${childData.name}'s journey with us`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {recentMilestones.map((m, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-lg bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200"
                >
                  <div className="flex items-start gap-3">
                    <span className="text-2xl">{m.icon}</span>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 mb-1">{m.title}</h4>
                      <p className="text-sm text-gray-700 mb-2">{m.description}</p>
                      <Badge variant="secondary" className="text-xs">
                        {m.date}
                      </Badge>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Progress Summary */}
        <Card className="mt-6 bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Heart className="h-6 w-6 text-red-500" />
              What This Means for Your Family 💕
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">🌟 Celebrating Success</h3>
                <ul className="space-y-2 text-gray-700">
                  <li className="flex items-start gap-2">
                    <span className="text-green-500">✅</span>
                    <span>
                      {childData.name} is making excellent progress with their hearing aids
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-green-500">✅</span>
                    <span>Speech is becoming clearer every day</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-green-500">✅</span>
                    <span>Building wonderful friendships at school</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-green-500">✅</span>
                    <span>Hearing skills are developing beautifully</span>
                  </li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">💪 Keep Up the Great Work</h3>
                <ul className="space-y-2 text-gray-700">
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500">📅</span>
                    <span>Continue daily hearing aid wear — you're doing amazing!</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500">🎵</span>
                    <span>Keep singing and reading together</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500">👨‍👩‍👧</span>
                    <span>Your support makes all the difference</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500">📞</span>
                    <span>Call us anytime with questions — we're here to help!</span>
                  </li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Next Steps */}
        <Card className="mt-6 bg-gradient-to-r from-blue-100 to-purple-100 border-blue-200">
          <CardContent className="p-6 text-center">
            <div className="text-4xl mb-3">🗓️</div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {nextAppointment
                ? `Next Appointment: ${new Date(
                    ymdToDate(nextAppointment.date, nextAppointment.time)!,
                  ).toLocaleDateString()} @ ${nextAppointment.time}`
                : "No upcoming appointment scheduled"}
            </h3>
            <p className="text-gray-700 mb-4">
              {nextAppointment
                ? `We can't wait to see ${childData.name} again and celebrate even more progress!`
                : `When you're ready, schedule the next appointment to keep the momentum going.`}
            </p>
            <div className="flex justify-center gap-3">
              {nextAppointment && (
                <Button
                  className="bg-purple-500 hover:bg-purple-600"
                  onClick={() => {
                    const dt = ymdToDate(nextAppointment.date, nextAppointment.time)!;
                    const ics = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
DTSTART:${formatICSDate(dt)}
SUMMARY:${childData.name} - Audiology Appointment
DESCRIPTION:Pediatric audiology appointment with ${nextAppointment.clinician || clinicianDisplay}
END:VEVENT
END:VCALENDAR`;
                    const calendarUrl = `data:text/calendar;charset=utf8,${encodeURIComponent(ics)}`;
                    const link = document.createElement("a");
                    link.href = calendarUrl;
                    link.download = "appointment.ics";
                    link.click();
                  }}
                >
                  <Calendar className="h-4 w-4 mr-2" />
                  Add to Calendar
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() => {
                  const nextApptStr = nextAppointment
                    ? `${new Date(
                        ymdToDate(nextAppointment.date, nextAppointment.time)!,
                      ).toLocaleDateString()} @ ${nextAppointment.time}`
                    : "Not scheduled";

                  const reportContent = `${childData.name} Family Progress Report
Date: ${new Date().toLocaleDateString()}
Age: ${childData.age}

Overall Progress: ${averageProgress}% - ${getProgressDescription(averageProgress).text}

Skill Areas:
${skillAreas.map((s) => `- ${s.name}: ${s.currentLevel}%`).join("\n")}

Recent Celebrations:
${recentMilestones.map((m, i) => `${i + 1}. ${m.title} (${m.date})`).join("\n")}

Next Appointment: ${nextApptStr}

For questions, contact ${clinicianDisplay}`;

                  const blob = new Blob([reportContent], { type: "text/plain" });
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement("a");
                  link.href = url;
                  link.download = `${childData.name}-family-progress-report.txt`;
                  link.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download className="h-4 w-4 mr-2" />
                Download Report
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
