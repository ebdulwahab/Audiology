// client/src/pages/FollowUpAlerts.tsx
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
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Calendar,
  CheckCircle,
  Clock,
  Plus,
  User,
  X,
} from "lucide-react";

/* -------------------------
   API BASE (env-first, with prod fallback)
------------------------- */
const API_BASE =
  (import.meta as any)?.env?.VITE_API_BASE ||
  (import.meta as any)?.env?.VITE_BACKEND_URL ||
  "https://pediaudioapp.onrender.com";

/* -------------------------
   Types (kept local)
------------------------- */
type ID = string;

type Patient = { _id: ID; fullName: string; initials?: string };

type AlertType = "routine" | "intervention" | "assessment" | "compliance" | "custom";
type AlertPriority = "low" | "medium" | "high" | "urgent";
type AlertStatus = "active" | "completed" | "dismissed";

interface FollowUpAlert {
  _id: ID;
  patientId: ID;
  patientName: string;
  type: AlertType;
  priority: AlertPriority;
  message: string;
  dueDate: string;     // yyyy-mm-dd
  createdDate: string; // yyyy-mm-dd
  createdBy: string;
  status: AlertStatus;
  notes?: string;
}

type NewAlertInput = {
  patientId: ID;
  type: AlertType;
  priority: AlertPriority;
  message: string;
  dueDate: string;
  notes: string;
};

type Doctor = {
  _id: ID;
  fullName: string;
  email?: string;
  isActive?: boolean;
};

/* -------------------------
   Page Component
------------------------- */
export default function FollowUpAlerts() {
  const navigate = useNavigate();

  /* ----- patients (for dropdown) ----- */
  const [patients, setPatients] = useState<Patient[]>([]);
  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`${API_BASE}/api/patients`);
        if (r.ok) {
          const data = await r.json();
          // Normalize name → fullName if older data exists
          const normalized: Patient[] = (data || []).map((p: any) => ({
            _id: p._id,
            fullName: p.fullName ?? p.name ?? "Unnamed Patient",
            initials: p.initials,
          }));
          setPatients(normalized);
        }
      } catch {
        /* ignore silently to avoid UI noise; page has other error surfaces */
      }
    })();
  }, []);
  const patientsById = useMemo(() => {
    const m: Record<string, Patient> = {};
    for (const p of patients) m[p._id] = p;
    return m;
  }, [patients]);

  /* ----- current doctor (for createdBy) ----- */
  const [currentDoctor, setCurrentDoctor] = useState<Doctor | null>(null);
  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`${API_BASE}/api/doctors/current`);
        if (r.ok) {
          const d = (await r.json()) as Doctor;
          if (d?.fullName) setCurrentDoctor(d);
        }
      } catch {
        /* fallback handled during createAlert */
      }
    })();
  }, []);

  /* ----- alerts ----- */
  const [alerts, setAlerts] = useState<FollowUpAlert[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function loadAlerts() {
    setLoading(true);
    setErr(null);
    try {
      const r = await fetch(`${API_BASE}/api/alerts`);
      if (!r.ok) throw new Error(`Failed (${r.status})`);
      setAlerts(await r.json());
    } catch (e: any) {
      setErr(e?.message || "Failed to load alerts");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    loadAlerts();
  }, []);

  /* ----- UI state ----- */
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");

  const [newAlert, setNewAlert] = useState<NewAlertInput>({
    patientId: "",
    type: "routine",
    priority: "medium",
    message: "",
    dueDate: "",
    notes: "",
  });

  /* ----- create alert (no hardcoded doctor) ----- */
  async function createAlert() {
    const patient = patientsById[newAlert.patientId];
    if (!patient) return alert("Please select a valid patient.");
    if (!newAlert.message.trim() || !newAlert.dueDate) {
      return alert("Please fill in all required fields.");
    }

    const createdBy =
      currentDoctor?.fullName ||
      currentDoctor?.email ||
      "Clinician"; // safe backend-derived fallback (no hardcode)

    const payload = {
      patientId: newAlert.patientId,
      patientName: patient.fullName,
      type: newAlert.type,
      priority: newAlert.priority,
      message: newAlert.message.trim(),
      dueDate: newAlert.dueDate,
      createdBy,
      status: "active" as AlertStatus,
      notes: newAlert.notes.trim() || undefined,
    };

    try {
      const r = await fetch(`${API_BASE}/api/alerts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!r.ok) {
        const t = await r.json().catch(() => null);
        alert(`Failed to create alert: ${t?.message || r.status}`);
        return;
      }
      await loadAlerts();
      setNewAlert({
        patientId: "",
        type: "routine",
        priority: "medium",
        message: "",
        dueDate: "",
        notes: "",
      });
      setShowCreateForm(false);
    } catch (e: any) {
      alert(`Failed to create alert: ${e?.message || "Network error"}`);
    }
  }

  async function updateAlertStatus(id: string, status: AlertStatus) {
    try {
      const r = await fetch(`${API_BASE}/api/alerts/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!r.ok) {
        const t = await r.json().catch(() => null);
        alert(`Failed to update: ${t?.message || r.status}`);
        return;
      }
      await loadAlerts();
    } catch (e: any) {
      alert(`Failed to update: ${e?.message || "Network error"}`);
    }
  }

  /* ----- filtering ----- */
  const filteredAlerts = alerts.filter((a) => {
    if (filter !== "all" && a.status !== filter) return false;
    if (priorityFilter !== "all" && a.priority !== (priorityFilter as AlertPriority)) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      return (
        (a.patientName || "").toLowerCase().includes(q) ||
        (a.message || "").toLowerCase().includes(q) ||
        (a.type || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  /* ----- helpers ----- */
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "bg-red-100 text-red-800 border-red-200";
      case "high":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "low":
        return "bg-green-100 text-green-800 border-green-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-blue-100 text-blue-800";
      case "completed":
        return "bg-green-100 text-green-800";
      case "dismissed":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const isOverdue = (dueDate: string) => {
    // interpret dueDate as local date (yyyy-mm-dd)
    const d = new Date(dueDate + "T00:00:00");
    const today = new Date();
    // strip time from today for consistent compare
    const localToday = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );
    return d < localToday;
  };

  /* -------------------------
     Render
  ------------------------- */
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
            <h1 className="text-3xl font-bold text-gray-900">Follow-up Alerts</h1>
            <p className="text-gray-600 mt-1">
              Manage patient follow-up reminders and care alerts
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setShowCreateForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Alert
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Active Alerts</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {alerts.filter((a) => a.status === "active").length}
                  </p>
                </div>
                <Bell className="h-8 w-8 text-blue-400" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Overdue</p>
                  <p className="text-2xl font-bold text-red-600">
                    {
                      alerts.filter(
                        (a) => a.status === "active" && isOverdue(a.dueDate)
                      ).length
                    }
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
                  <p className="text-sm text-gray-600">Due Today</p>
                  <p className="text-2xl font-bold text-yellow-600">
                    {
                      alerts.filter(
                        (a) =>
                          a.status === "active" &&
                          a.dueDate === new Date().toISOString().split("T")[0]
                      ).length
                    }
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
                  <p className="text-sm text-gray-600">Completed</p>
                  <p className="text-2xl font-bold text-green-600">
                    {alerts.filter((a) => a.status === "completed").length}
                  </p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex-1 min-w-[200px]">
                <Input
                  placeholder="Search alerts by patient, message, or type..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Select value={filter} onValueChange={(v: "all" | "active" | "completed") => setFilter(v)}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Alerts</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
              <Select value={priorityFilter} onValueChange={(v: string) => setPriorityFilter(v)}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Filter by priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Create Alert Form */}
        {showCreateForm && (
          <Card className="mb-6">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Create New Follow-up Alert</CardTitle>
                <Button variant="ghost" size="icon" onClick={() => setShowCreateForm(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="patient">Patient *</Label>
                  <Select
                    value={newAlert.patientId}
                    onValueChange={(value: string) =>
                      setNewAlert({ ...newAlert, patientId: value })
                    }
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select patient" />
                    </SelectTrigger>
                    <SelectContent>
                      {patients.map((p) => (
                        <SelectItem key={p._id} value={p._id}>
                          {p.fullName} {p.initials ? `(${p.initials})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="type">Alert Type *</Label>
                  <Select
                    value={newAlert.type}
                    onValueChange={(value: AlertType) =>
                      setNewAlert({ ...newAlert, type: value })
                    }
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="routine">Routine Follow-up</SelectItem>
                      <SelectItem value="intervention">Intervention Needed</SelectItem>
                      <SelectItem value="assessment">Assessment Due</SelectItem>
                      <SelectItem value="compliance">Compliance Issue</SelectItem>
                      <SelectItem value="custom">Custom Alert</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="priority">Priority *</Label>
                  <Select
                    value={newAlert.priority}
                    onValueChange={(value: AlertPriority) =>
                      setNewAlert({ ...newAlert, priority: value })
                    }
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="dueDate">Due Date *</Label>
                  <Input
                    id="dueDate"
                    type="date"
                    value={newAlert.dueDate}
                    onChange={(e) => setNewAlert({ ...newAlert, dueDate: e.target.value })}
                    className="mt-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="message">Alert Message *</Label>
                <Textarea
                  id="message"
                  placeholder="Describe what follow-up action is needed..."
                  value={newAlert.message}
                  onChange={(e) => setNewAlert({ ...newAlert, message: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="notes">Additional Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Any additional context or instructions..."
                  value={newAlert.notes}
                  onChange={(e) => setNewAlert({ ...newAlert, notes: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div className="flex gap-2 pt-4">
                <Button onClick={createAlert}>Create Alert</Button>
                <Button variant="outline" onClick={() => setShowCreateForm(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Alerts List */}
        <Card>
          <CardHeader>
            <CardTitle>Alerts ({filteredAlerts.length})</CardTitle>
            <CardDescription>
              {loading ? "Loading…" : err ? `Error: ${err}` : "All follow-up alerts"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredAlerts.length === 0 ? (
                <div className="text-center py-8">
                  <Bell className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">No alerts found</p>
                </div>
              ) : (
                filteredAlerts.map((alert) => (
                  <div
                    key={alert._id}
                    className={`p-4 rounded-lg border ${
                      isOverdue(alert.dueDate) && alert.status === "active"
                        ? "border-red-200 bg-red-50"
                        : "border-gray-200 bg-white"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <span className="text-lg">🔔</span>
                          <Link
                            to={`/patient/${alert.patientId}`}
                            className="font-medium text-gray-900 hover:text-medical-600"
                          >
                            {alert.patientName}
                          </Link>
                          <Badge className={getPriorityColor(alert.priority)}>
                            {alert.priority}
                          </Badge>
                          <Badge className={getStatusColor(alert.status)}>
                            {alert.status}
                          </Badge>
                          {isOverdue(alert.dueDate) && alert.status === "active" && (
                            <Badge className="bg-red-100 text-red-800">Overdue</Badge>
                          )}
                        </div>
                        <p className="text-gray-900 mb-2">{alert.message}</p>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Due: {new Date(alert.dueDate).toLocaleDateString()}
                          </span>
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            Created by {alert.createdBy}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(alert.createdDate).toLocaleDateString()}
                          </span>
                        </div>
                        {alert.notes && (
                          <p className="text-sm text-gray-600 mt-2 italic">
                            Note: {alert.notes}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-2 ml-4">
                        {alert.status === "active" && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateAlertStatus(alert._id, "completed")}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Complete
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => updateAlertStatus(alert._id, "dismissed")}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        {alert.status === "completed" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateAlertStatus(alert._id, "active")}
                          >
                            Reactivate
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
