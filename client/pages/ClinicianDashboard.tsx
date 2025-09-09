// client/src/pages/ClinicianDashboard.tsx
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
  Home,
  Users,
  FileText,
  Activity,
  Bell,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle,
  User,
  Stethoscope,
  Settings,
  LogOut,
  ChevronRight,
  Volume2,
  Brain,
  BarChart3,
  Plus,
} from "lucide-react";

// === API utils ===
import { getPatients, type PatientDTO } from "../utils/patients";
import {
  getAppointments,
  type Appointment as AppointmentDoc,
} from "../utils/appointments";
import {
  getAlerts,
  type FollowUpAlert as AlertDoc,
} from "../utils/alerts";

export default function ClinicianDashboard() {
  const navigate = useNavigate();

  // Sidebar state
  const [selectedNav, setSelectedNav] = useState("home");

  // Data state
  const [patients, setPatients] = useState<PatientDTO[]>([]);
  const [appointments, setAppointments] = useState<AppointmentDoc[]>([]);
  const [alerts, setAlerts] = useState<AlertDoc[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // -------- Fetch from backend via utils --------
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const [pData, aData, alData] = await Promise.all([
          getPatients().catch(() => [] as PatientDTO[]),
          getAppointments().catch(() => [] as AppointmentDoc[]),
          getAlerts().catch(() => [] as AlertDoc[]),
        ]);
        if (!cancelled) {
          setPatients(Array.isArray(pData) ? pData : []);
          setAppointments(Array.isArray(aData) ? aData : []);
          setAlerts(Array.isArray(alData) ? alData : []);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // ---- Helpers ----
  function initialsFromName(name: string) {
    return (name || "")
      .trim()
      .split(/\s+/)
      .map((n) => n[0])
      .filter(Boolean)
      .join(".")
      .toUpperCase();
  }

  const patientById = useMemo(() => {
    const map: Record<string, PatientDTO> = {};
    for (const p of patients) {
      if ((p as any)?._id) map[(p as any)._id as string] = p;
      if ((p as any)?.id) map[(p as any).id as string] = p;
    }
    return map;
  }, [patients]);

  // ---- Today appointments ----
  const todayISO = new Date().toISOString().split("T")[0];
  const todayAppointments = useMemo(() => {
    return appointments
      .filter((apt) => apt.date === todayISO && apt.status !== "cancelled")
      .map((apt) => {
        const p = patientById[apt.patientId];
        const patientName = apt.patientName || (p as any)?.name || "Patient";
        const age = apt.patientAge || (p as any)?.age || "—";
        const patientInitials =
          (p as any)?.initials || initialsFromName(patientName || "") || "—";
        return {
          time: apt.time,
          patient: patientInitials,
          patientId: apt.patientId,
          patientName,
          age,
          type: apt.type,
          status: apt.status,
          notes:
            apt.notes || (apt.clinician ? `${apt.type} with ${apt.clinician}` : apt.type),
          duration: apt.duration ?? 60,
          clinician: apt.clinician || "—",
        };
      })
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [appointments, patientById, todayISO]);

  // ---- Upcoming appointments ----
  const upcomingAppointments = useMemo(() => {
    const now = new Date();
    return appointments
      .filter((apt) => apt.status !== "cancelled")
      .map((apt) => ({ apt, dt: new Date(`${apt.date}T${apt.time}`) }))
      .filter(({ dt }) => dt.getTime() > now.getTime())
      .sort((a, b) => a.dt.getTime() - b.dt.getTime())
      .slice(0, 5)
      .map(({ apt, dt }) => {
        const p = patientById[apt.patientId];
        const patientName = apt.patientName || (p as any)?.name || "Patient";
        const patientAge = apt.patientAge || (p as any)?.age || "—";

        const ms = dt.getTime() - now.getTime();
        const days = Math.ceil(ms / (1000 * 60 * 60 * 24));
        let timeUntil = "";
        if (days <= 0) timeUntil = "Today";
        else if (days === 1) timeUntil = "Tomorrow";
        else if (days <= 7) timeUntil = `${days} days`;
        else if (days <= 30) timeUntil = `${Math.ceil(days / 7)} weeks`;
        else timeUntil = `${Math.ceil(days / 30)} months`;

        return {
          patientId: apt.patientId,
          patientName,
          patientAge,
          status: apt.status,
          type: apt.type,
          formattedDate: dt.toLocaleDateString(),
          formattedTime: apt.time,
          timeUntil,
          duration: apt.duration ?? 60,
          clinician: apt.clinician || "—",
        };
      });
  }, [appointments, patientById]);

  // ---- Follow-up alerts ----
  const followUpAlerts = useMemo(() => {
    const active = alerts.filter((a) => a.status === "active");
    const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 } as const;
    return active
      .sort((a, b) => {
        const pa = priorityOrder[a.priority];
        const pb = priorityOrder[b.priority];
        if (pa !== pb) return pb - pa;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      })
      .slice(0, 4)
      .map((a) => {
        const p = patientById[a.patientId];
        const pname = a.patientName || (p as any)?.name || "Patient";
        const initials = (p as any)?.initials || initialsFromName(pname) || "—";
        const due = new Date(a.dueDate);
        const today = new Date();
        const daysOverdue = Math.max(
          0,
          Math.floor((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24))
        );
        return {
          patient: initials,
          patientId: a.patientId,
          patientName: pname,
          age: (p as any)?.age || "—",
          alert: a.message,
          type: a.type,
          daysOverdue,
          priority: a.priority,
        };
      });
  }, [alerts, patientById]);

  // ---- Dashboard stats ----
  const dashboardStats = useMemo(() => {
    return {
      todayPatients: todayAppointments.length,
      upcomingAppointments: upcomingAppointments.length,
      followUpAlerts: followUpAlerts.length,
      activePatients: patients.length,
    };
  }, [todayAppointments, upcomingAppointments, followUpAlerts, patients]);

  // ---- Task cards (static UI) ----
  const taskCards = [
    {
      title: "Equipment Calibration",
      description: "Monthly calibration of audiometers",
      dueDate: "Dec 16",
      priority: "high",
      icon: Volume2,
    },
    {
      title: "Treatment Plans Review",
      description: "Review 8 pending treatment plans",
      dueDate: "Dec 14",
      priority: "medium",
      icon: Brain,
    },
    {
      title: "Parent Training Session",
      description: "Hearing aid care workshop prep",
      dueDate: "Dec 18",
      priority: "low",
      icon: Users,
    },
  ] as const;

  // ---- UI helpers ----
  const sidebarItems: Array<{
    id: string;
    label: string;
    icon: any;
    link?: string;
  }> = [
    { id: "home", label: "Home", icon: Home },
    { id: "patients", label: "Patients", icon: Users, link: "/patients" },
    { id: "assessments", label: "Assessments", icon: Activity, link: "/assessments" },
    { id: "appointments", label: "Appointments", icon: Calendar, link: "/appointments" },
    { id: "follow-up", label: "Follow-up Alerts", icon: Bell, link: "/follow-up-alerts" },
    { id: "reports", label: "Reports", icon: FileText, link: "/report-patient-selection" },
  ];

  function getStatusColor(status: string) {
    switch (status) {
      case "confirmed":
        return "bg-green-100 text-green-800";
      case "in-progress":
        return "bg-blue-100 text-blue-800";
      case "scheduled":
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "completed":
        return "bg-gray-100 text-gray-700";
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
      case "low":
        return "bg-green-100 text-green-800 border-green-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  }

  // ---- Render ----
  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-50 to-blue-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white/90 backdrop-blur-sm border-r border-gray-200 flex flex-col">
        {/* Logo */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="bg-medical-500 p-2 rounded-lg">
              <Stethoscope className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-900">PediAudio Pro</h1>
              <p className="text-xs text-gray-500">Pediatric Audiology</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4">
          <div className="space-y-2">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isSelected = selectedNav === item.id;

              if (item.link) {
                return (
                  <Link
                    key={item.id}
                    to={item.link}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isSelected
                        ? "bg-medical-100 text-medical-700"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    {item.label}
                    {isSelected && <ChevronRight className="h-4 w-4 ml-auto" />}
                  </Link>
                );
              }

              return (
                <button
                  key={item.id}
                  onClick={() => setSelectedNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isSelected
                      ? "bg-medical-100 text-medical-700"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                  {isSelected && <ChevronRight className="h-4 w-4 ml-auto" />}
                </button>
              );
            })}
          </div>
        </nav>

        {/* User Menu */}
        <div className="p-4 border-t border-gray-200">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="w-full justify-start p-3 h-auto">
                <Avatar className="h-8 w-8 mr-3">
                  <AvatarFallback className="bg-medical-100 text-medical-700 text-sm">DJ</AvatarFallback>
                </Avatar>
                <div className="text-left">
                  <p className="text-sm font-medium">Dr. Johnson</p>
                  <p className="text-xs text-gray-500">Pediatric Audiologist</p>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="start">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  alert(
                    "🔧 Account Settings\n\n" +
                      "Profile Settings:\n" +
                      "• Name: Dr. Johnson\n" +
                      "• Role: Pediatric Audiologist\n" +
                      "• Email: dr.johnson@clinic.com\n" +
                      "• Department: Audiology\n\n" +
                      "Preferences:\n" +
                      "• Notifications: Enabled\n" +
                      "• Theme: Light Mode\n" +
                      "• Language: English\n\n" +
                      "Security:\n" +
                      "• Last Login: " +
                      new Date().toLocaleString() +
                      "\n" +
                      "• Two-Factor Auth: Enabled\n\n" +
                      "Contact IT support to modify these settings."
                  );
                }}
                className="cursor-pointer"
              >
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  const confirmLogout = confirm(
                    "Are you sure you want to log out?\n\nYou will be redirected to the login page."
                  );
                  if (confirmLogout) {
                    localStorage.removeItem("userSession");
                    localStorage.removeItem("currentUser");
                    navigate("/");
                  }
                }}
                className="cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        {/* Header */}
        <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 p-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Clinician Dashboard</h2>
              <p className="text-gray-600 mt-1">
                Today is{" "}
                {new Date().toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}{" "}
                • {dashboardStats.todayPatients} appointments scheduled
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                className="relative"
                onClick={() => {
                  const alertsList = [
                    ...followUpAlerts.slice(0, 4).map(
                      (alert, i) =>
                        `${i + 1}. ${alert.patient} - ${alert.alert} (${alert.daysOverdue}d overdue)`
                    ),
                    ...upcomingAppointments.slice(0, 2).map(
                      (apt, i) =>
                        `${followUpAlerts.length + i + 1}. ${apt.patientName} - ${apt.type} (${apt.timeUntil})`
                    ),
                  ];
                  alert(
                    `Alerts (${alertsList.length}):\n${alertsList.join(
                      "\n"
                    )}\n\nTotal: ${dashboardStats.followUpAlerts} follow-up alerts, ${dashboardStats.upcomingAppointments} upcoming appointments`
                  );
                }}
              >
                <Bell className="h-5 w-5" />
                <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 rounded-full text-xs text-white flex items-center justify-center">
                  {dashboardStats.followUpAlerts}
                </span>
              </Button>
              <Badge
                variant="outline"
                className="bg-green-50 text-green-700 cursor-pointer"
                onClick={() => {
                  alert(
                    "System Status:\n✓ Database connected\n✓ API healthy\n✓ Network stable\n✓ Backup active\n\nLast check: " +
                      new Date().toLocaleTimeString()
                  );
                }}
              >
                <CheckCircle className="h-3 w-3 mr-1" />
                System Operational
              </Badge>
            </div>
          </div>
        </header>

        <div className="p-6 h-[calc(100vh-140px)] overflow-y-auto">
          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Today's Patients</p>
                    <p className="text-2xl font-bold text-medical-600">
                      {dashboardStats.todayPatients}
                    </p>
                  </div>
                  <Calendar className="h-8 w-8 text-medical-400" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Upcoming Appointments</p>
                    <p className="text-2xl font-bold text-yellow-600">
                      {dashboardStats.upcomingAppointments}
                    </p>
                  </div>
                  <Calendar className="h-8 w-8 text-yellow-400" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Follow-up Alerts</p>
                    <p className="text-2xl font-bold text-red-600">
                      {dashboardStats.followUpAlerts}
                    </p>
                  </div>
                  <AlertTriangle className="h-8 w-8 text-red-400" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Active Patients</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {dashboardStats.activePatients}
                    </p>
                  </div>
                  <Users className="h-8 w-8 text-blue-400" />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Today's Appointments */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-medical-500" />
                  Today's Appointments
                </CardTitle>
                <CardDescription>
                  {new Date().toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}{" "}
                  • {dashboardStats.todayPatients} scheduled appointments
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {todayAppointments.length === 0 ? (
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 text-sm mb-2">
                      No appointments scheduled for today
                    </p>
                    <p className="text-xs text-gray-400 mb-4">
                      Schedule appointments using the appointment system
                    </p>
                    <Link to="/appointments">
                      <Button size="sm">
                        <Plus className="h-4 w-4 mr-2" />
                        Schedule Appointment
                      </Button>
                    </Link>
                  </div>
                ) : (
                  todayAppointments.map((appointment, index) => (
                    <Link
                      key={index}
                      to={`/patient/${appointment.patientId}`}
                      className="block"
                    >
                      <div className="flex items-center gap-4 p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors cursor-pointer">
                        <div className="text-center min-w-[80px]">
                          <p className="text-sm font-medium text-gray-900">
                            {appointment.time}
                          </p>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-1">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-gray-400" />
                              <span className="font-medium text-gray-900">
                                {appointment.patient}
                              </span>
                              <Badge variant="secondary" className="text-xs">
                                {appointment.age}
                              </Badge>
                            </div>
                            <Badge className={getStatusColor(appointment.status)}>
                              {appointment.status}
                            </Badge>
                          </div>
                          <p className="text-sm font-medium text-medical-600 mb-1">
                            {appointment.type}
                          </p>
                          <p className="text-xs text-gray-600">{appointment.notes}</p>
                        </div>
                      </div>
                    </Link>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Quick Navigation */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5 text-medical-500" />
                  Quick Patient Access
                </CardTitle>
                <CardDescription>View patient profiles directly</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {patients.slice(0, 3).map((p) => {
                  const pid = (p as any)._id || (p as any).id || "";
                  const initials = (p as any).initials || initialsFromName((p as any).name);
                  return (
                    <Link key={pid} to={`/patient/${pid}`}>
                      <Button className="w-full justify-start" variant="outline">
                        <User className="mr-2 h-4 w-4" />
                        {(p as any).name} ({initials})
                        {(p as any).age ? ` - ${(p as any).age}` : ""}
                      </Button>
                    </Link>
                  );
                })}
                {patients.length === 0 && (
                  <div className="text-xs text-gray-500">No patients loaded.</div>
                )}
              </CardContent>
            </Card>

            {/* Task Cards */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-medical-500" />
                  Task Cards
                </CardTitle>
                <CardDescription>Important tasks and reminders</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link to="/assessment/pedamp">
                  <Button className="w-full justify-start mb-3" variant="default">
                    <Activity className="mr-2 h-4 w-4" />
                    New PedAMP Assessment
                  </Button>
                </Link>
                <Link to="/patient-selection">
                  <Button className="w-full justify-start mb-3" variant="outline">
                    <BarChart3 className="mr-2 h-4 w-4" />
                    View Outcome Tracker
                  </Button>
                </Link>
                {taskCards.map((task, index) => {
                  const Icon = task.icon;
                  return (
                    <div
                      key={index}
                      className={`p-3 rounded-lg border ${getPriorityColor(
                        task.priority
                      )} cursor-pointer hover:shadow-md transition-all`}
                      onClick={() => {
                        if (task.title === "Equipment Calibration") {
                          alert(
                            `Equipment Calibration Task:\n\n✓ Audiometer 1 - Due: ${task.dueDate}\n✓ Audiometer 2 - Due: ${task.dueDate}\n✓ Tympanometer - Due: ${task.dueDate}\n✓ OAE Equipment - Due: ${task.dueDate}\n\nClick 'Complete Calibration' to mark tasks as done.`
                          );
                        } else if (task.title === "Treatment Plans Review") {
                          alert(
                            `Treatment Plans Pending Review:\n\n• Emma Martinez - PedAMP follow-up\n• Connor Lee - Compliance improvement\n• Maya Rodriguez - Initial treatment plan\n• James Smith - Hearing aid adjustment\n• Plus 4 more patients\n\nNavigate to individual patient profiles to review and approve plans.`
                          );
                        } else if (task.title === "Parent Training Session") {
                          alert(
                            `Parent Training Workshop:\n\nTopic: Hearing Aid Care & Maintenance\nDate: ${task.dueDate}\nTime: 2:00 PM - 4:00 PM\nLocation: Conference Room A\n\nPreparation needed:\n• Print handouts\n• Setup demonstration equipment\n• Prepare Q&A materials`
                          );
                        }
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <Icon className="h-5 w-5 mt-0.5" />
                        <div className="flex-1">
                          <p className="font-medium text-sm">{task.title}</p>
                          <p className="text-xs opacity-75 mt-1">{task.description}</p>
                          <p className="text-xs font-medium mt-2">Due: {task.dueDate}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Upcoming Appointments */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-medical-500" />
                  Upcoming Appointments
                </CardTitle>
                <CardDescription>
                  Next {upcomingAppointments.length} scheduled appointments
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {upcomingAppointments.length === 0 ? (
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 text-sm">No upcoming appointments</p>
                    <Link to="/appointments">
                      <Button size="sm" className="mt-2">
                        Schedule New Appointment
                      </Button>
                    </Link>
                  </div>
                ) : (
                  upcomingAppointments.map((appointment, index) => (
                    <Link
                      key={index}
                      to={`/patient/${appointment.patientId}`}
                      className="block p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-900">
                            {appointment.patientName}
                          </span>
                          <Badge variant="secondary" className="text-xs">
                            {appointment.patientAge}
                          </Badge>
                        </div>
                        <Badge className={getStatusColor(appointment.status)}>
                          {appointment.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-medical-600 font-medium mb-2">
                        {appointment.type}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-600">
                          {appointment.formattedDate} at {appointment.formattedTime}
                        </span>
                        <span className="text-xs font-medium text-blue-600">
                          {appointment.timeUntil}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <Clock className="h-3 w-3 text-gray-400" />
                        <span className="text-xs text-gray-600">
                          {appointment.duration} minutes with {appointment.clinician}
                        </span>
                      </div>
                    </Link>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Follow-up Alerts */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-medical-500" />
                      Follow-up Alerts
                    </CardTitle>
                    <CardDescription>Patients requiring immediate attention</CardDescription>
                  </div>
                  <Link to="/follow-up-alerts">
                    <Button size="sm" variant="outline">
                      <Plus className="h-4 w-4 mr-2" />
                      Manage Alerts
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {followUpAlerts.length === 0 ? (
                  <div className="text-xs text-gray-500">No active alerts.</div>
                ) : (
                  followUpAlerts.map((alert, index) => (
                    <Link
                      key={index}
                      to={`/patient/${alert.patientId}`}
                      className={`block p-4 rounded-lg border ${getPriorityColor(
                        alert.priority
                      )} hover:opacity-80 transition-opacity cursor-pointer`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-900">{alert.patient}</span>
                          <Badge variant="secondary" className="text-xs">
                            {alert.age}
                          </Badge>
                        </div>
                        <span className="text-xs font-medium">
                          {alert.daysOverdue}d overdue
                        </span>
                      </div>
                      <p className="text-sm font-medium mb-1">{alert.alert}</p>
                      <Badge variant="outline" className="text-xs">
                        {alert.type}
                      </Badge>
                    </Link>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
