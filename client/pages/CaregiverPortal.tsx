// client/src/pages/CaregiverPortal.tsx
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import {
  Heart,
  User,
  FileText,
  Calendar,
  Settings,
  LogOut,
  Baby,
  Users,
  Clipboard,
  Volume2,
  Ear,
} from "lucide-react";
import { Separator } from "../components/ui/separator";

const API_BASE =
  (import.meta as any)?.env?.VITE_API_BASE || "http://localhost:3000";

// Optional clinic config (only rendered if provided)
const CLINIC_SUPPORT_EMAIL =
  (import.meta as any)?.env?.VITE_SUPPORT_EMAIL ||
  JSON.parse(localStorage.getItem("clinicInfo") || "{}")?.supportEmail ||
  "";
const CLINIC_PHONE =
  (import.meta as any)?.env?.VITE_CLINIC_PHONE ||
  JSON.parse(localStorage.getItem("clinicInfo") || "{}")?.phone ||
  "";

// ---- current user (caregiver) ----
const currentUser = (() => {
  try {
    return JSON.parse(localStorage.getItem("currentUser") || "{}");
  } catch {
    return {};
  }
})();

const caregiverName: string =
  currentUser?.name || currentUser?.fullName || "Caregiver";
const caregiverRelationship: string =
  currentUser?.relationship || currentUser?.role || "Parent/Caregiver";
const caregiverEmail: string = currentUser?.email || "";

// Minimal patient shape from backend
type Patient = {
  _id: string;
  name: string;
  initials?: string;
  age?: string;
  lastVisit?: string;
  hearingAidStatus?: string;
};

// Backend models we read
type Appointment = {
  _id: string;
  patientId: string;
  date: string; // "YYYY-MM-DD"
  time: string; // "HH:mm"
  type: string;
  clinician?: string;
  status: "scheduled" | "confirmed" | "in-progress" | "completed" | "cancelled";
};

type AlertDoc = {
  _id: string;
  patientId: string;
  message: string;
  dueDate: string; // "YYYY-MM-DD"
  status: "active" | "completed" | "dismissed";
  priority: "low" | "medium" | "high" | "urgent";
};

export default function CaregiverPortal() {
  const [showFormSelector, setShowFormSelector] = useState(false);
  const [selectedChild, setSelectedChild] = useState<string>("");
  const [myChildren, setMyChildren] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [alerts, setAlerts] = useState<AlertDoc[]>([]);
  const [loading, setLoading] = useState(true);

  // Load children from backend (scoped to first 3 for now, or use your auth-scoped endpoint when ready)
  useEffect(() => {
    let cancelled = false;
    async function loadPatients() {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/api/patients`);
        if (!res.ok) throw new Error(`Failed to load patients (${res.status})`);
        const data = (await res.json()) as Patient[];
        // If your backend supports caregiver scoping, replace the line below with filtered children for this caregiver
        const children = data.slice(0, 3);
        if (!cancelled) {
          setMyChildren(children);
          if (children.length > 0 && !selectedChild) {
            setSelectedChild(children[0]._id);
          }
        }
      } catch (e) {
        console.error(e);
        if (!cancelled) setMyChildren([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadPatients();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const childData = useMemo(
    () => myChildren.find((c) => c._id === selectedChild) || myChildren[0] || null,
    [myChildren, selectedChild]
  );

  // Load this child's appointments & alerts from backend
  useEffect(() => {
    let cancelled = false;
    async function loadChildData(pid: string) {
      try {
        const [aptRes, alertRes] = await Promise.all([
          fetch(`${API_BASE}/api/appointments?patientId=${pid}`),
          fetch(`${API_BASE}/api/alerts?patientId=${pid}`),
        ]);
        if (aptRes.ok) {
          const a = (await aptRes.json()) as Appointment[];
          if (!cancelled) setAppointments(a);
        } else if (!cancelled) setAppointments([]);
        if (alertRes.ok) {
          const al = (await alertRes.json()) as AlertDoc[];
          if (!cancelled) setAlerts(al);
        } else if (!cancelled) setAlerts([]);
      } catch (e) {
        console.error(e);
        if (!cancelled) {
          setAppointments([]);
          setAlerts([]);
        }
      }
    }
    if (childData?._id) loadChildData(childData._id);
    else {
      setAppointments([]);
      setAlerts([]);
    }
    return () => {
      cancelled = true;
    };
  }, [childData?._id]);

  // Compute next appointment & last visit from backend appointments
  const { nextAppointmentText, lastVisitText, clinicianForChild } = useMemo(() => {
    let clinicianName = "";
    if (!appointments || appointments.length === 0) {
      return {
        nextAppointmentText: "No upcoming appointments",
        lastVisitText: "Not yet scheduled",
        clinicianForChild: clinicianName,
      };
    }
    const now = new Date();
    const withDate = (apt: Appointment) =>
      new Date(`${apt.date}T${apt.time || "00:00"}`);

    const upcoming = appointments
      .filter((a) => a.status !== "cancelled" && withDate(a) > now)
      .sort((a, b) => withDate(a).getTime() - withDate(b).getTime());

    const pastCompleted = appointments
      .filter((a) => a.status === "completed" && withDate(a) <= now)
      .sort((a, b) => withDate(b).getTime() - withDate(a).getTime());

    const nextApt = upcoming[0];
    const nextAppointmentText = nextApt
      ? `${new Date(nextApt.date).toLocaleDateString()} at ${nextApt.time} - ${nextApt.type}`
      : "No upcoming appointments";

    const lastApt = pastCompleted[0];
    const lastVisitText = lastApt
      ? new Date(lastApt.date).toLocaleDateString()
      : "Not yet scheduled";

    // Prefer the clinician on the next appointment; otherwise use the last completed
    clinicianName =
      (nextApt?.clinician || lastApt?.clinician || "").trim();

    return { nextAppointmentText, lastVisitText, clinicianForChild: clinicianName };
  }, [appointments]);

  // Form completion flags – if you later store completions in backend, wire here
  const availableForms = useMemo(
    () => [
      {
        id: "littleears",
        title: "LittlEARS Auditory Questionnaire",
        description:
          "For infants and toddlers (0–24 months) — 35 questions about your child's hearing development",
        icon: Baby,
        estimatedTime: "10–15 minutes",
        route: "/forms/littleears",
        completed: false,
      },
      {
        id: "peach",
        title: "PEACH Questionnaire",
        description:
          "Parents' Evaluation of Aural/oral performance — communication in daily situations",
        icon: Ear,
        estimatedTime: "5–10 minutes",
        route: "/forms/peach",
        completed: false,
      },
      {
        id: "uwo-pedamp",
        title: "UWO PedAMP Questionnaire",
        description:
          "Amplification benefit and satisfaction with pediatric hearing aids",
        icon: Volume2,
        estimatedTime: "10–15 minutes",
        route: "/forms/uwo-pedamp",
        completed: false,
      },
    ],
    []
  );

  // Recent activity: combine alerts + appointments (simple view)
  const recentActivity = useMemo(() => {
    if (!childData) return [];
    const items: { date: string; activity: string; notes: string }[] = [];

    // From appointments
    appointments.forEach((apt) => {
      const dt = new Date(`${apt.date}T${apt.time || "00:00"}`);
      const isUpcoming = dt > new Date();
      items.push({
        date: dt.toLocaleDateString(),
        activity: isUpcoming
          ? "Upcoming Appointment"
          : apt.status === "completed"
          ? "Appointment Completed"
          : "Appointment",
        notes: `${apt.type}${apt.clinician ? ` with ${apt.clinician}` : ""} at ${apt.time}`,
      });
    });

    // From alerts
    alerts.forEach((al) => {
      const dt = new Date(`${al.dueDate}T00:00`);
      items.push({
        date: dt.toLocaleDateString(),
        activity: al.status === "active" ? "Follow-up Alert" : "Alert Updated",
        notes: `${al.message} (${al.priority})`,
      });
    });

    // Sort newest first, limit 6
    return items
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 6);
  }, [appointments, alerts, childData]);

  // Tasks from alerts + appointments + device status
  const tasks = useMemo(() => {
    const urgent: string[] = [];
    const weekly: string[] = [];
    const daily: string[] = [];

    // Alerts
    alerts
      .filter((a) => a.status === "active")
      .forEach((a) => {
        const due = new Date(`${a.dueDate}T00:00`);
        const today = new Date();
        const days = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        if (days <= 0) urgent.push(`${a.message} (Overdue)`);
        else if (days <= 7) weekly.push(`${a.message} (Due ${due.toLocaleDateString()})`);
      });

    // Appointments next 7 days
    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    appointments
      .filter((a) => a.status !== "cancelled")
      .forEach((a) => {
        const dt = new Date(`${a.date}T${a.time || "00:00"}`);
        if (dt >= now && dt <= nextWeek) {
          weekly.push(`Prepare for ${a.type} on ${dt.toLocaleDateString()}`);
        }
      });

    // Device care (if present)
    if (childData?.hearingAidStatus && !/none|under evaluation/i.test(childData.hearingAidStatus)) {
      daily.push("Check hearing aid functionality");
      daily.push("Clean hearing aids");
      daily.push("Monitor child's communication");
    }

    return { urgent, weekly, daily };
  }, [alerts, appointments, childData?.hearingAidStatus]);

  // Helper: initials
  const caregiverInitials =
    (caregiverName || "")
      .split(" ")
      .map((n: string) => n[0])
      .filter(Boolean)
      .join("")
      .toUpperCase() || "CG";

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50">
      {/* Form Selector Dialog */}
      {showFormSelector && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">
              Complete a Form for {childData?.name || "Your Child"}
            </h3>
            <p className="text-gray-600 mb-6">
              Choose a questionnaire to complete. Your responses help us provide the best care for your child.
            </p>
            <div className="space-y-4">
              {availableForms.map((form) => {
                const Icon = form.icon;
                return (
                  <Link
                    key={form.id}
                    to={childData?._id ? `${form.route}?patient=${childData._id}` : "#"}
                    className={`block w-full p-4 border border-gray-200 rounded-lg transition-colors ${
                      childData?._id ? "hover:bg-gray-50 cursor-pointer" : "bg-gray-100 cursor-not-allowed opacity-50"
                    }`}
                    onClick={(e) => {
                      if (!childData?._id) {
                        e.preventDefault();
                        alert("Please select a child first to access forms.");
                      }
                    }}
                  >
                    <div className="flex items-start gap-4">
                      <div className="bg-medical-100 p-3 rounded-lg">
                        <Icon className="h-6 w-6 text-medical-600" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900 mb-1">{form.title}</h4>
                        <p className="text-sm text-gray-600 mb-2">{form.description}</p>
                        <div className="flex items-center gap-3">
                          <Badge variant="outline" className="text-xs">
                            {form.estimatedTime}
                          </Badge>
                          {form.completed ? (
                            <Badge className="bg-green-100 text-green-800 text-xs">Completed</Badge>
                          ) : (
                            <Badge variant="secondary" className="text-xs">
                              Not started
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
            <div className="mt-6 flex justify-end">
              <Button variant="outline" onClick={() => setShowFormSelector(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="bg-white/90 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="bg-medical-500 p-2 rounded-lg">
                <Heart className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">Parent Portal</h1>
                <p className="text-xs text-gray-500">PediAudio Pro</p>
              </div>
            </div>

            {/* Patient Selector */}
            {myChildren.length > 1 && (
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-gray-600">Viewing:</span>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="flex items-center gap-2">
                      <Avatar className="h-6 w-6">
                        <AvatarFallback className="bg-medical-100 text-medical-700 text-xs">
                          {childData?.initials ||
                            (childData?.name || "?")
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium">{childData?.name || "Select Child"}</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Select Child</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {myChildren.map((child) => (
                      <DropdownMenuItem
                        key={child._id}
                        onClick={() => setSelectedChild(child._id)}
                        className={selectedChild === child._id ? "bg-medical-50" : ""}
                      >
                        <Avatar className="h-6 w-6 mr-2">
                          <AvatarFallback className="bg-medical-100 text-medical-700 text-xs">
                            {(child.initials ||
                              child.name
                                .split(" ")
                                .map((n) => n[0])
                                .join("")).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{child.name}</p>
                          <p className="text-xs text-gray-500">{child.age || "—"}</p>
                        </div>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}

            {/* User Menu */}
            <div className="flex items-center gap-4">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-purple-100 text-purple-700">
                        {caregiverInitials}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{caregiverName}</p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {caregiverRelationship}
                        {caregiverEmail ? ` • ${caregiverEmail}` : ""}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() =>
                      alert(
                        "🔧 Account Settings\n\n" +
                          `• Name: ${caregiverName}\n` +
                          `• Relationship/Role: ${caregiverRelationship}\n` +
                          (caregiverEmail ? `• Email: ${caregiverEmail}\n` : "") +
                          "• Access: Parent/Caregiver\n\n" +
                          "Contact the clinic to update your access."
                      )
                    }
                  >
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Settings</span>
                  </DropdownMenuItem>
                  <Link to="/">
                    <DropdownMenuItem>
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Log out</span>
                    </DropdownMenuItem>
                  </Link>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome, {caregiverName}! 👋
          </h2>
          <p className="text-gray-600">
            {childData
              ? `Here's how ${childData.name} is doing and what you can help with today.`
              : "Please select a child to view their information."}
          </p>
        </div>

        {/* No Child Selected */}
        {!childData && !loading && (
          <Card className="mb-8">
            <CardContent className="p-8 text-center">
              <Baby className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Children Found</h3>
              <p className="text-gray-600 mb-4">
                You don't have access to any patient records yet. Please contact your audiologist to set up access.
              </p>
              <Button variant="outline">
                <Users className="h-4 w-4 mr-2" />
                Contact Clinic
              </Button>
            </CardContent>
          </Card>
        )}

        {childData && (
          <>
            {/* Caregiver Action Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <Link to={`/outcome-tracker/${childData._id}`}>
                  <CardContent className="p-6 text-center">
                    <Heart className="h-8 w-8 text-pink-500 mx-auto mb-3" />
                    <h3 className="font-semibold text-gray-900 mb-2">View Progress</h3>
                    <p className="text-sm text-gray-600">
                      See how {childData.name} is developing
                    </p>
                  </CardContent>
                </Link>
              </Card>

              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-6 text-center" onClick={() => setShowFormSelector(true)}>
                  <FileText className="h-8 w-8 text-medical-500 mx-auto mb-3" />
                  <h3 className="font-semibold text-gray-900 mb-2">Complete Forms</h3>
                  <p className="text-sm text-gray-600">Help us with assessments</p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-md transition-shadow">
                <CardContent className="p-6 text-center">
                  <Calendar className="h-8 w-8 text-blue-500 mx-auto mb-3" />
                  <h3 className="font-semibold text-gray-900 mb-2">Next Appointment</h3>
                  <p className="text-sm text-gray-600">{nextAppointmentText}</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Child Information */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5 text-medical-500" />
                    {childData.name}&apos;s Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-start gap-6">
                    <Avatar className="h-16 w-16">
                      <AvatarFallback className="bg-medical-100 text-medical-700 text-lg font-semibold">
                        {(childData.initials ||
                          childData.name
                            .split(" ")
                            .map((n) => n[0])
                            .join(""))
                          .toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">{childData.name}</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                        <div className="flex items-center gap-2">
                          <Baby className="h-4 w-4" />
                          <span>Age: {childData.age || "—"}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          <span>Next Appointment: {nextAppointmentText}</span>
                        </div>
                      </div>
                      <div className="mt-4">
                        <Badge className="bg-green-100 text-green-800">Making Great Progress! 🌟</Badge>
                      </div>
                      <Separator className="my-4" />
                      <div className="text-sm text-gray-600">
                        <span className="font-medium">Last Visit:</span> {lastVisitText}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Quick Actions / Tasks */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clipboard className="h-5 w-5 text-medical-500" />
                    How You Can Help
                  </CardTitle>
                  <CardDescription>Complete questionnaires to help us provide the best care</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    onClick={() => setShowFormSelector(true)}
                    className="w-full mb-4 bg-medical-500 hover:bg-medical-600"
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Complete a Form for {childData?.name || "Your Child"}
                  </Button>

                  <div className="space-y-3">
                    <div className="text-sm">
                      <h4 className="font-medium text-gray-900 mb-2">Available Forms:</h4>
                      <div className="space-y-2">
                        {availableForms.map((form) => (
                          <div key={form.id} className="flex items-center justify-between text-xs">
                            <span className="text-gray-600 truncate">{form.title}</span>
                            {form.completed ? (
                              <Badge className="bg-green-100 text-green-800 text-xs">✓</Badge>
                            ) : (
                              <Badge variant="outline" className="text-xs">
                                Pending
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                    <h4 className="font-medium text-blue-900 mb-2">💡 Why This Helps</h4>
                    <p className="text-sm text-blue-800">
                      Your observations at home help us understand how {childData?.name || "your child"} is
                      progressing and adjust their care plan accordingly.
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Tasks & Reminders */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clipboard className="h-5 w-5 text-blue-500" />
                    Your Tasks & Reminders
                  </CardTitle>
                  <CardDescription>
                    Based on {childData?.name || "your child"}&apos;s current needs
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {(() => {
                    const { urgent, weekly, daily } = tasks;
                    const none =
                      urgent.length === 0 && weekly.length === 0 && daily.length === 0;

                    if (none) {
                      return (
                        <div className="text-center py-6">
                          <Clipboard className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                          <p className="text-gray-500 text-sm mb-2">No active tasks or reminders</p>
                          <p className="text-xs text-gray-400">
                            All assessments are up to date! Check back later for new tasks.
                          </p>
                        </div>
                      );
                    }

                    return (
                      <>
                        {urgent.length > 0 && (
                          <div>
                            <h4 className="text-sm font-semibold text-red-600 mb-2">
                              🔴 Urgent Tasks ({urgent.length})
                            </h4>
                            <div className="space-y-2">
                              {urgent.map((t, i) => (
                                <div key={`u-${i}`} className="flex items-center gap-2 text-sm">
                                  <div className="w-2 h-2 bg-red-500 rounded-full" />
                                  <span className="text-gray-700">{t}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        {weekly.length > 0 && (
                          <div>
                            <h4 className="text-sm font-semibold text-yellow-600 mb-2">
                              🟡 This Week ({weekly.length})
                            </h4>
                            <div className="space-y-2">
                              {weekly.map((t, i) => (
                                <div key={`w-${i}`} className="flex items-center gap-2 text-sm">
                                  <div className="w-2 h-2 bg-yellow-500 rounded-full" />
                                  <span className="text-gray-700">{t}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        {daily.length > 0 && (
                          <div>
                            <h4 className="text-sm font-semibold text-green-600 mb-2">
                              🟢 Daily Care ({daily.length})
                            </h4>
                            <div className="space-y-2">
                              {daily.map((t, i) => (
                                <div key={`d-${i}`} className="flex items-center gap-2 text-sm">
                                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                                  <span className="text-gray-700">{t}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    );
                  })()}

                  {/* Access Info */}
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <h4 className="text-sm font-medium text-gray-900 mb-2">
                      🔒 Your Access Level: Parent/Caregiver
                    </h4>
                    <div className="text-xs text-gray-600 space-y-1">
                      <p>✅ View progress reports & milestones</p>
                      <p>✅ Complete assessment forms</p>
                      <p>✅ Access family resources & guides</p>
                      <p>✅ Report concerns & observations</p>
                      <p>❌ Clinical notes & medical records (clinician-only)</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Recent Activity */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-medical-500" />
                    Recent Updates
                  </CardTitle>
                  <CardDescription>
                    Latest activities and progress notes for {childData?.name || "your child"}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {recentActivity.length === 0 ? (
                      <div className="text-center py-6 text-sm text-gray-500">
                        No recent activities to show.
                      </div>
                    ) : (
                      recentActivity.map((activity, index) => (
                        <div key={index} className="flex gap-4 p-4 rounded-lg bg-gray-50">
                          <div className="w-2 h-2 bg-medical-500 rounded-full mt-2"></div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <h4 className="font-medium text-gray-900">{activity.activity}</h4>
                              <span className="text-xs text-gray-500">{activity.date}</span>
                            </div>
                            <p className="text-sm text-gray-600">{activity.notes}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Support */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-medical-500" />
                    Need Help?
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Contact Your Team</h4>
                      <div className="text-sm space-y-2">
                        {clinicianForChild ? (
                          <div>
                            <span className="text-gray-600">Audiologist:</span>
                            <br />
                            <span className="font-medium">{clinicianForChild}</span>
                          </div>
                        ) : null}
                        {CLINIC_PHONE ? (
                          <div>
                            <span className="text-gray-600">Phone:</span>
                            <br />
                            <span className="font-medium">{CLINIC_PHONE}</span>
                          </div>
                        ) : null}
                        {CLINIC_SUPPORT_EMAIL ? (
                          <div>
                            <span className="text-gray-600">Email:</span>
                            <br />
                            <span className="font-medium">{CLINIC_SUPPORT_EMAIL}</span>
                          </div>
                        ) : null}
                        {!clinicianForChild && !CLINIC_PHONE && !CLINIC_SUPPORT_EMAIL ? (
                          <div className="text-gray-600">
                            Contact information not available. Please ask the clinic to configure support details.
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-200">
                      <h4 className="font-medium text-gray-900 mb-2">Quick Resources</h4>
                      <div className="space-y-2">
                        <Button
                          variant="outline"
                          className="w-full text-left justify-start"
                          size="sm"
                          onClick={() =>
                            alert(
                              `📚 Hearing Aid Care Guide:\n\n• Clean hearing aids daily with a dry cloth\n• Remove hearing aids before bathing/swimming\n• Store in a dry container overnight\n• Check batteries weekly\n• Schedule regular checkups every 3–6 months\n• Keep spare batteries available\n• Protect from moisture and extreme temperatures`
                            )
                          }
                        >
                          📚 Hearing Aid Care Guide
                        </Button>
                        <Button
                          variant="outline"
                          className="w-full text-left justify-start"
                          size="sm"
                          onClick={() =>
                            alert(
                              `🎵 Home Activities for Hearing Development:\n\n• Sing songs and nursery rhymes together\n• Read books aloud daily\n• Play sound identification games\n• Use musical instruments (drums, bells, etc.)\n• Practice listening in different environments\n• Encourage verbal communication\n• Limit background noise during conversations\n• Make eye contact when speaking`
                            )
                          }
                        >
                          🎵 Home Activities for Hearing Development
                        </Button>
                        <Button
                          variant="outline"
                          className="w-full text-left justify-start"
                          size="sm"
                          onClick={() =>
                            alert(
                              `❓ Frequently Asked Questions:\n\nQ: How long should my child wear hearing aids?\nA: 10+ hours daily for optimal benefit\n\nQ: What if hearing aids get wet?\nA: Remove batteries immediately, dry thoroughly, contact audiologist\n\nQ: When should we schedule follow-ups?\nA: Every 3–6 months, or sooner if concerns arise\n\nQ: How do I know if hearing aids are working?\nA: Daily listening checks, monitor child's responses\n\nQ: What about swimming/bathing?\nA: Remove hearing aids before water activities`
                            )
                          }
                        >
                          ❓ Frequently Asked Questions
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
