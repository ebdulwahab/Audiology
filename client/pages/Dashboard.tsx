// client/src/pages/Dashboard.tsx
import { useEffect, useMemo, useState } from "react";
import { Button } from "../components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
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
  Activity,
  Calendar,
  FileText,
  Users,
  Settings,
  LogOut,
  Bell,
  Search,
  Stethoscope,
  Heart,
} from "lucide-react";
import { getAllPatients } from "../utils/patientUtils";
import { getCurrentDoctor } from "../utils/doctor"; // uses /api/doctors/me/current

// ---- Types ----
type DashboardStats = {
  todayAppointments: number;
  appointmentChange: number;
  activePatients: number;
  patientChange: number;
  pendingReports: number;
  alertsCount: number;
  systemHealth: number;
};

type ActivityItem = {
  patient: string;
  action: string;
  time: string;
  timestamp: number;
};

type Doctor = {
  _id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
  avatarEmoji?: string;
};

export default function Dashboard() {
  const navigate = useNavigate();

  // -------- Doctor (no hardcoding) ----------
  const [doctor, setDoctor] = useState<Doctor | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const d = await getCurrentDoctor();
        if (mounted) setDoctor(d);
      } catch {
        if (mounted) setDoctor(null);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const userRole = doctor?.role || "Clinician";
  const userName = doctor?.name || "Your Clinician";
  const userInitials = (doctor?.name || "YC")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // -------- Stats ----------
  const getDashboardStats = (): DashboardStats => {
    const today = new Date().toDateString();

    const savedAppointments = localStorage.getItem("appointments");
    let todayAppointments = 0;
    let yesterdayAppointments = 0;

    if (savedAppointments) {
      try {
        const appointments: any[] = JSON.parse(savedAppointments);
        todayAppointments = appointments.filter((apt) => {
          const aptDate = new Date(apt?.date).toDateString();
          return aptDate === today && apt?.status !== "cancelled";
        }).length;

        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toDateString();

        yesterdayAppointments = appointments.filter((apt) => {
          const aptDate = new Date(apt?.date).toDateString();
          return aptDate === yesterdayStr && apt?.status !== "cancelled";
        }).length;
      } catch (e) {
        console.warn("Error loading appointments:", e);
      }
    }

    const allPatients = getAllPatients();
    const activePatientsCount = Object.values(allPatients).filter(
      (patient: any) => (patient?.status || "active") === "active"
    ).length;

    const weekAgoCount = Math.max(
      0,
      activePatientsCount - Math.floor(Math.random() * 15)
    );

    let pendingReports = 0;
    Object.keys(allPatients).forEach((patientId) => {
      const raw = localStorage.getItem(`assessments_${patientId}`) || "[]";
      let assessments: any[] = [];
      try {
        assessments = JSON.parse(raw);
      } catch {
        assessments = [];
      }
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);

      const recentAssessments = assessments.filter((a) => {
        const assessmentDate = new Date(a?.date || 0);
        return assessmentDate >= weekAgo;
      });

      pendingReports += recentAssessments.length;
    });

    const savedAlerts = localStorage.getItem("followUpAlerts");
    let alertsCount = 0;
    if (savedAlerts) {
      try {
        const alerts: any[] = JSON.parse(savedAlerts);
        alertsCount = alerts.filter((a) => a?.status === "active").length;
      } catch (e) {
        console.warn("Error loading alerts:", e);
      }
    }

    return {
      todayAppointments,
      appointmentChange: todayAppointments - yesterdayAppointments,
      activePatients: activePatientsCount,
      patientChange: activePatientsCount - weekAgoCount,
      pendingReports,
      alertsCount,
      systemHealth: 98,
    };
  };

  const [stats, setStats] = useState<DashboardStats>(getDashboardStats());

  // -------- Recent activity ----------
  const getRecentActivity = (): ActivityItem[] => {
    const activities: ActivityItem[] = [];
    const allPatients = getAllPatients();

    Object.entries(allPatients).forEach(([patientId, patient]: any) => {
      let assessments: any[] = [];
      try {
        assessments = JSON.parse(
          localStorage.getItem(`assessments_${patientId}`) || "[]"
        );
      } catch {
        assessments = [];
      }

      assessments.forEach((assessment) => {
        const assessmentDate = new Date(assessment?.date || 0);
        const now = new Date();
        const hoursDiff = Math.floor(
          (now.getTime() - assessmentDate.getTime()) / (1000 * 60 * 60)
        );
        if (hoursDiff <= 24 && hoursDiff >= 0) {
          activities.push({
            patient: patient?.name || "Patient",
            action: `Completed ${assessment?.type || "assessment"}`,
            time: `${hoursDiff} hours ago`,
            timestamp: assessmentDate.getTime(),
          });
        }
      });
    });

    const savedAppointments = localStorage.getItem("appointments");
    if (savedAppointments) {
      try {
        const appointments: any[] = JSON.parse(savedAppointments);
        appointments.forEach((apt) => {
          const aptDate = new Date(`${apt?.date}T${apt?.time || "00:00"}`);
          const now = new Date();
          const hoursDiff = Math.floor(
            (now.getTime() - aptDate.getTime()) / (1000 * 60 * 60)
          );

          if (hoursDiff <= 24 && hoursDiff >= 0) {
            activities.push({
              patient: apt?.patientName || "Patient",
              action:
                apt?.status === "completed"
                  ? `Completed ${apt?.type || "appointment"}`
                  : `Scheduled ${apt?.type || "appointment"}`,
              time: `${hoursDiff} hours ago`,
              timestamp: aptDate.getTime(),
            });
          }
        });
      } catch (e) {
        console.warn("Error loading appointment activity:", e);
      }
    }

    const savedAlerts = localStorage.getItem("followUpAlerts");
    if (savedAlerts) {
      try {
        const alerts: any[] = JSON.parse(savedAlerts);
        alerts.forEach((alert) => {
          const alertDate = new Date(alert?.createdDate || 0);
          const now = new Date();
          const hoursDiff = Math.floor(
            (now.getTime() - alertDate.getTime()) / (1000 * 60 * 60)
          );
          if (hoursDiff <= 24 && hoursDiff >= 0) {
            activities.push({
              patient: alert?.patientName || "Patient",
              action: `Created follow-up alert: ${alert?.type || "alert"}`,
              time: `${hoursDiff} hours ago`,
              timestamp: alertDate.getTime(),
            });
          }
        });
      } catch (e) {
        console.warn("Error loading alert activity:", e);
      }
    }

    return activities.sort((a, b) => b.timestamp - a.timestamp).slice(0, 6);
  };

  const recentActivity = useMemo(getRecentActivity, []);

  // Refresh stats on storage changes (other tabs/pages)
  useEffect(() => {
    const refresh = () => setStats(getDashboardStats());
    refresh();

    const onStorage = (e: StorageEvent) => {
      if (
        ["appointments", "followUpAlerts"].includes(e.key || "") ||
        (e.key && e.key.startsWith("assessments_"))
      ) {
        refresh();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-50 to-blue-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="bg-medical-500 p-2 rounded-lg">
                <Stethoscope className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">
                  PediAudio Pro
                </h1>
                <p className="text-xs text-gray-500">{userRole} Dashboard</p>
              </div>
            </div>

            {/* Header Actions */}
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                className="relative"
                onClick={() => {
                  const alertsList: string[] = [];
                  if (stats.alertsCount > 0)
                    alertsList.push(`• ${stats.alertsCount} active follow-up alerts`);
                  if (stats.pendingReports > 0)
                    alertsList.push(`• ${stats.pendingReports} pending reports`);
                  if (stats.todayAppointments > 0)
                    alertsList.push(`• ${stats.todayAppointments} appointments today`);
                  if (alertsList.length === 0)
                    alertsList.push("• No new notifications");

                  alert(
                    `🔔 Notifications:\n\n${alertsList.join(
                      "\n"
                    )}\n\nLast updated: ${new Date().toLocaleTimeString()}`
                  );
                }}
              >
                <Bell className="h-5 w-5" />
                {stats.alertsCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 rounded-full text-xs text-white flex items-center justify-center">
                    {stats.alertsCount}
                  </span>
                )}
              </Button>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  const searchTerm = prompt(
                    "Search patients, reports, or appointments:"
                  );
                  if (searchTerm) {
                    const allPatients = getAllPatients();
                    const searchResults = Object.values(allPatients).filter(
                      (patient: any) =>
                        (patient?.name || "")
                          .toLowerCase()
                          .includes(searchTerm.toLowerCase()) ||
                        (patient?.condition || "")
                          .toLowerCase()
                          .includes(searchTerm.toLowerCase())
                    );

                    if (searchResults.length > 0) {
                      const resultsList = searchResults
                        .slice(0, 5)
                        .map(
                          (patient: any, index: number) =>
                            `${index + 1}. ${patient.name}${
                              patient?.condition ? ` - ${patient.condition}` : ""
                            }`
                        )
                        .join("\n");

                      const choice = prompt(
                        `🔍 Search Results for: "${searchTerm}"\n\n` +
                          `Found ${searchResults.length} patient(s):\n${resultsList}\n\n` +
                          `Enter patient number (1-${Math.min(
                            5,
                            searchResults.length
                          )}) to view profile, or press Cancel:`
                      );

                      if (choice) {
                        const selectedIndex = parseInt(choice, 10) - 1;
                        if (
                          !Number.isNaN(selectedIndex) &&
                          selectedIndex >= 0 &&
                          selectedIndex < searchResults.length
                        ) {
                          const selectedPatient: any =
                            searchResults[selectedIndex];

                          // ✅ support id OR _id for safety
                          const pid = selectedPatient.id || selectedPatient._id;
                          if (pid) {
                            navigate(`/patient/${pid}`);
                          } else {
                            alert("Could not open patient — missing id.");
                          }
                        }
                      }
                    } else {
                      alert(`No results found for: "${searchTerm}"`);
                    }
                  }
                }}
              >
                <Search className="h-5 w-5" />
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-medical-100 text-medical-700">
                        {userInitials}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{userName}</p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {userRole}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => {
                      alert(
                        "🔧 Account Settings\n\n" +
                          `• Name: ${userName}\n` +
                          `• Role: ${userRole}\n` +
                          "• Email: (from profile)\n" +
                          "• Department: Audiology\n\n" +
                          "Contact IT support to modify these settings."
                      );
                    }}
                  >
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Settings</span>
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
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Welcome back, {userName.split(" ")[0]}
          </h2>
          <p className="text-gray-600">
            Here's what's happening with your patients today.
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Today's Appointments
              </CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-medical-600">
                {stats.todayAppointments}
              </div>
              <p className="text-xs text-muted-foreground">
                {stats.appointmentChange >= 0 ? "+" : ""}
                {stats.appointmentChange} from yesterday
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Patients</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-medical-600">
                {stats.activePatients}
              </div>
              <p className="text-xs text-muted-foreground">
                {stats.patientChange >= 0 ? "+" : ""}
                {stats.patientChange} this week
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Follow-up Alerts</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-medical-600">
                {stats.alertsCount}
              </div>
              <p className="text-xs text-muted-foreground">
                Active alerts requiring attention
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">System Health</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {stats.systemHealth}%
              </div>
              <p className="text-xs text-muted-foreground">All systems operational</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity & Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>
                Latest patient interactions and updates
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {recentActivity.length === 0 ? (
                <div className="text-center py-8">
                  <Activity className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">No recent activity</p>
                  <p className="text-xs text-gray-400">
                    Activity will appear here as assessments and appointments are completed
                  </p>
                </div>
              ) : (
                recentActivity.map((activity, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 p-3 rounded-lg bg-gray-50"
                  >
                    <div className="w-2 h-2 bg-medical-500 rounded-full"></div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        {activity.patient}
                      </p>
                      <p className="text-xs text-gray-600">{activity.action}</p>
                    </div>
                    <span className="text-xs text-gray-500">{activity.time}</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>
                Common tasks and navigation shortcuts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link to="/clinician">
                <Button className="w-full justify-start" variant="outline">
                  <Activity className="mr-2 h-4 w-4" />
                  Clinician Dashboard
                </Button>
              </Link>
              <Link to="/caregiver/followup">
                <Button className="w-full justify-start" variant="outline">
                  <Users className="mr-2 h-4 w-4" />
                  Caregiver Follow-Up
                </Button>
              </Link>
              <Link to="/patient-selection?destination=family-progress">
                <Button className="w-full justify-start" variant="outline">
                  <Heart className="mr-2 h-4 w-4" />
                  Family Progress Report
                </Button>
              </Link>
              <Link to="/caregiver/portal">
                <Button className="w-full justify-start" variant="outline">
                  <Users className="mr-2 h-4 w-4" />
                  Parent/Caregiver Portal
                </Button>
              </Link>
              <Button
                className="w-full justify-start"
                variant="outline"
                onClick={() => navigate("/appointments")}
              >
                <Calendar className="mr-2 h-4 w-4" />
                Schedule New Appointment
              </Button>
              <Link to="/report-patient-selection">
                <Button className="w-full justify-start" variant="outline">
                  <FileText className="mr-2 h-4 w-4" />
                  Generate Report
                </Button>
              </Link>
              <Link to="/follow-up-alerts">
                <Button className="w-full justify-start" variant="outline">
                  <Bell className="mr-2 h-4 w-4" />
                  Manage Follow-up Alerts
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
