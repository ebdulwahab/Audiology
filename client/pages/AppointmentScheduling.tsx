// client/src/pages/AppointmentScheduling.tsx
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
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import { Avatar, AvatarFallback } from "../components/ui/avatar";
import { Separator } from "../components/ui/separator";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Search,
  Plus,
  Trash2,
  CheckCircle,
  Users,
  Stethoscope,
  CalendarDays,
} from "lucide-react";

/* -------------------------
   API BASE (env-first, same-origin fallback)
------------------------- */
const API_BASE =
  ((import.meta as any)?.env?.VITE_API_BASE as string) ||
  ((import.meta as any)?.env?.VITE_BACKEND_URL as string) ||
  ""; // same-origin/proxy

/* -------------------------
   Types (kept local)
------------------------- */
type ID = string;

type Patient = {
  _id: ID;
  fullName: string;
  ageYears?: number;
  ageMonths?: number;
  age?: string; // legacy
  initials?: string;
};

type AppointmentStatus =
  | "scheduled"
  | "confirmed"
  | "in-progress"
  | "completed"
  | "cancelled";

type AppointmentPriority = "routine" | "urgent" | "follow-up";

interface Appointment {
  _id: ID;
  patientId: ID;
  patientName: string;
  patientAge?: string;
  date: string; // yyyy-mm-dd
  time: string; // HH:mm
  type: string;
  clinician: string; // doctor full name or email
  duration: number;
  status: AppointmentStatus;
  notes?: string;
  priority: AppointmentPriority;
  reminderSent?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

type NewAppointmentInput = {
  patientId: ID;
  date: string; // yyyy-mm-dd
  time: string; // HH:mm
  type: string;
  clinician: string; // display name/email
  duration: number;
  notes: string;
  priority: AppointmentPriority;
};

type Doctor = {
  _id: ID;
  fullName: string;
  email?: string;
  isActive?: boolean;
};

/* -------------------------
   Component
------------------------- */
export default function AppointmentScheduling() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  /* ----- Patients ----- */
  const [patients, setPatients] = useState<Patient[]>([]);
  const [patientsLoading, setPatientsLoading] = useState(true);
  const [patientsErr, setPatientsErr] = useState<string | null>(null);

  const patientsById = useMemo(() => {
    const m: Record<string, Patient> = {};
    for (const p of patients) m[p._id] = p;
    return m;
  }, [patients]);

  useEffect(() => {
    let cancel = false;
    (async () => {
      setPatientsLoading(true);
      setPatientsErr(null);
      try {
        const r = await fetch(`${API_BASE}/api/patients`);
        if (!r.ok) throw new Error(`Failed (${r.status})`);
        const raw = await r.json();
        // Support both shapes: [] OR { items: [] }
        const arr = Array.isArray(raw) ? raw : raw?.items || [];
        if (cancel) return;
        // Normalize legacy records
        const normalized: Patient[] = (arr || []).map((p: any) => ({
          _id: p._id,
          fullName: p.fullName ?? p.name ?? "Unnamed Patient",
          ageYears: p.ageYears,
          ageMonths: p.ageMonths,
          age: p.age, // legacy
          initials: p.initials,
        }));
        setPatients(normalized);
      } catch (e: any) {
        if (!cancel) setPatientsErr(e?.message || "Failed to load patients");
      } finally {
        if (!cancel) setPatientsLoading(false);
      }
    })();
    return () => {
      cancel = true;
    };
  }, []);

  /* ----- Doctors (list + current for default) ----- */
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [currentDoctor, setCurrentDoctor] = useState<Doctor | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [listRes, currentRes] = await Promise.allSettled([
          fetch(`${API_BASE}/api/doctors`),
          // FIX: match your backend route to avoid :id conflict
          fetch(`${API_BASE}/api/doctors/me/current`),
        ]);

        if (listRes.status === "fulfilled" && listRes.value.ok) {
          const list = (await listRes.value.json()) as Doctor[];
          setDoctors(list || []);
        }

        if (currentRes.status === "fulfilled" && currentRes.value.ok) {
          const doc = (await currentRes.value.json()) as Doctor;
          if (doc?.fullName || doc?.email) setCurrentDoctor(doc);
        }
      } catch {
        // Silent: UI still works with manual selection and safe defaults
      }
    })();
  }, []);

  /* ----- UI state ----- */
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [showNewAppointment, setShowNewAppointment] = useState(false);

  /* ----- Appointments ----- */
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loadingApt, setLoadingApt] = useState(false);
  const [errApt, setErrApt] = useState<string | null>(null);

  const [newAppointment, setNewAppointment] = useState<NewAppointmentInput>({
    patientId: "",
    date: new Date().toISOString().split("T")[0],
    time: "09:00",
    type: "Initial Consultation",
    clinician: "", // will be set from currentDoctor effect below
    duration: 60,
    notes: "",
    priority: "routine",
  });

  // Once currentDoctor is fetched, set default clinician if empty
  useEffect(() => {
    if (!newAppointment.clinician && currentDoctor) {
      setNewAppointment((prev) => ({
        ...prev,
        clinician: currentDoctor.fullName || currentDoctor.email || "Clinician",
      }));
    }
  }, [currentDoctor]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ----- Options ----- */
  const appointmentTypes = [
    "Initial Consultation",
    "Follow-up Assessment",
    "Hearing Aid Fitting",
    "Hearing Aid Adjustment",
    "Comprehensive Evaluation",
    "Speech Audiometry",
    "Tympanometry",
    "ABR Testing",
    "OAE Testing",
    "Real Ear Measurement",
    "Parent Training",
    "Progress Review",
  ];

  const timeSlots = [
    "08:00","08:30","09:00","09:30","10:00","10:30","11:00","11:30",
    "12:00","12:30","13:00","13:30","14:00","14:30","15:00","15:30",
    "16:00","16:30",
  ];

  /* ----- Load appointments ----- */
  async function loadAppointments() {
    setLoadingApt(true);
    setErrApt(null);
    try {
      const r = await fetch(`${API_BASE}/api/appointments`);
      if (!r.ok) throw new Error(`Failed (${r.status})`);
      const data = (await r.json()) as Appointment[];
      setAppointments(data);
    } catch (e: any) {
      setErrApt(e?.message || "Failed to load appointments");
    } finally {
      setLoadingApt(false);
    }
  }
  useEffect(() => {
    loadAppointments();
  }, []);

  /* ----- Preselect patient via URL ?patient= ----- */
  useEffect(() => {
    const pre = searchParams.get("patient");
    if (pre) {
      setNewAppointment((prev) => ({ ...prev, patientId: pre }));
      setShowNewAppointment(true);
    }
  }, [searchParams]);

  /* ----- Helpers ----- */
  const ageLabel = (p: Patient) => {
    if (typeof p.age === "string" && p.age.trim()) return p.age; // legacy display
    const y = p.ageYears ?? 0;
    const m = p.ageMonths ?? 0;
    if (!y && !m) return "—";
    const yPart = y ? `${y}y` : "";
    const mPart = m ? `${m}m` : "";
    return [yPart, mPart].filter(Boolean).join(" ");
  };

  const getFilteredAppointments = () =>
    appointments
      .filter((apt) => {
        const matchesDate = apt.date === selectedDate;
        const q = searchTerm.toLowerCase();
        const matchesSearch =
          (apt.patientName || "").toLowerCase().includes(q) ||
          (apt.type || "").toLowerCase().includes(q);
        return matchesDate && matchesSearch;
      })
      .sort((a, b) => a.time.localeCompare(b.time));

  const isTimeSlotAvailable = (date: string, time: string) =>
    !appointments.some(
      (apt) => apt.date === date && apt.time === time && apt.status !== "cancelled"
    );

  /* ----- Create / Update ----- */
  async function createAppointment() {
    if (!newAppointment.patientId || !newAppointment.date || !newAppointment.time) {
      alert("Please fill in all required fields.");
      return;
    }
    if (!isTimeSlotAvailable(newAppointment.date, newAppointment.time)) {
      alert("This time slot is already booked. Please choose another time.");
      return;
    }

    const p = patientsById[newAppointment.patientId];
    if (!p) {
      alert("Please select a valid patient.");
      return;
    }

    const clinicianDisplay =
      newAppointment.clinician ||
      currentDoctor?.fullName ||
      currentDoctor?.email ||
      "Clinician";

    const payload = {
      patientId: newAppointment.patientId,
      patientName: p.fullName,
      patientAge: ageLabel(p),
      date: newAppointment.date,
      time: newAppointment.time,
      type: newAppointment.type,
      clinician: clinicianDisplay,
      duration: newAppointment.duration,
      status: "scheduled" as AppointmentStatus,
      notes: newAppointment.notes || undefined,
      priority: newAppointment.priority,
      reminderSent: false,
    };

    try {
      const r = await fetch(`${API_BASE}/api/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!r.ok) {
        const t = await r.json().catch(() => null);
        alert(`Failed to create appointment: ${t?.message || r.status}`);
        return;
      }
      await loadAppointments();

      setNewAppointment({
        patientId: "",
        date: new Date().toISOString().split("T")[0],
        time: "09:00",
        type: "Initial Consultation",
        clinician: currentDoctor?.fullName || currentDoctor?.email || "Clinician",
        duration: 60,
        notes: "",
        priority: "routine",
      });
      setShowNewAppointment(false);
    } catch (e: any) {
      alert(`Failed to create appointment: ${e?.message || "Network error"}`);
    }
  }

  async function updateAppointmentStatus(id: string, status: AppointmentStatus) {
    try {
      const r = await fetch(`${API_BASE}/api/appointments/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!r.ok) {
        const t = await r.json().catch(() => null);
        alert(`Failed to update: ${t?.message || r.status}`);
        return;
      }
      await loadAppointments();
    } catch (e: any) {
      alert(`Failed to update: ${e?.message || "Network error"}`);
    }
  }

  async function cancelAppointment(id: string) {
    if (!confirm("Are you sure you want to cancel this appointment?")) return;
    await updateAppointmentStatus(id, "cancelled");
  }

  const getStatusColor = (status: AppointmentStatus) => {
    switch (status) {
      case "scheduled":
        return "bg-blue-100 text-blue-800";
      case "confirmed":
        return "bg-green-100 text-green-800";
      case "in-progress":
        return "bg-yellow-100 text-yellow-800";
      case "completed":
        return "bg-gray-100 text-gray-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getPriorityColor = (priority: AppointmentPriority | "all") => {
    switch (priority) {
      case "urgent":
        return "bg-red-100 text-red-800 border-red-200";
      case "follow-up":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "routine":
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const filteredAppointments = getFilteredAppointments();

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
              <Link to="/clinician">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
              <Separator orientation="vertical" className="h-6" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Appointment Scheduling
                </h1>
                <p className="text-gray-600 text-sm">
                  Manage patient appointments and clinic schedule
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="secondary">
                <Calendar className="h-4 w-4 mr-1" />
                {appointments.filter((a) => a.status !== "cancelled").length} Active
              </Badge>
              <Button onClick={() => setShowNewAppointment(true)}>
                <Plus className="h-4 w-4 mr-2" />
                New Appointment
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6">
        {/* Date Selector */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div>
                  <Label htmlFor="date" className="text-sm font-medium">
                    Select Date
                  </Label>
                  <Input
                    id="date"
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div className="flex-1 max-w-md">
                  <Label htmlFor="search" className="text-sm font-medium">
                    Search Appointments
                  </Label>
                  <div className="relative mt-1">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="search"
                      placeholder="Search by patient or type..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">
                  {new Date(selectedDate).toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
                <p className="text-lg font-semibold text-gray-900">
                  {loadingApt ? "Loading…" : `${filteredAppointments.length} appointments`}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* List */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarDays className="h-5 w-5 text-medical-500" />
                  Appointments for {new Date(selectedDate).toLocaleDateString()}
                </CardTitle>
                <CardDescription>
                  {errApt
                    ? `Error: ${errApt}`
                    : filteredAppointments.length === 0
                    ? "No appointments scheduled for this date"
                    : `${filteredAppointments.length} appointments scheduled`}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {filteredAppointments.length === 0 ? (
                  <div className="text-center py-12">
                    <Calendar className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      No appointments scheduled
                    </h3>
                    <p className="text-gray-600 mb-4">
                      Schedule a new appointment for this date.
                    </p>
                    <Button onClick={() => setShowNewAppointment(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Schedule Appointment
                    </Button>
                  </div>
                ) : (
                  filteredAppointments.map((appointment) => (
                    <Card key={appointment._id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-4">
                            <div className="text-center min-w-[80px]">
                              <p className="text-lg font-bold text-medical-600">
                                {appointment.time}
                              </p>
                              <p className="text-xs text-gray-500">
                                {appointment.duration}min
                              </p>
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <Avatar className="h-8 w-8">
                                  <AvatarFallback className="bg-medical-100 text-medical-600 text-sm">
                                    {appointment.patientName
                                      .split(" ")
                                      .map((n) => n[0])
                                      .join("")}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <Link
                                    to={`/patient/${appointment.patientId}`}
                                    className="font-medium text-gray-900 hover:text-medical-600"
                                  >
                                    {appointment.patientName}
                                  </Link>
                                  <p className="text-xs text-gray-500">
                                    {appointment.patientAge || "—"}
                                  </p>
                                </div>
                              </div>
                              <p className="text-sm font-medium text-medical-600 mb-1">
                                {appointment.type}
                              </p>
                              <p className="text-xs text-gray-600 mb-2">
                                with {appointment.clinician}
                              </p>
                              {appointment.notes && (
                                <p className="text-xs text-gray-600 italic">
                                  "{appointment.notes}"
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <Badge className={getStatusColor(appointment.status)}>
                              {appointment.status}
                            </Badge>
                            <Badge
                              variant="outline"
                              className={`text-xs ${getPriorityColor(appointment.priority)}`}
                            >
                              {appointment.priority}
                            </Badge>
                            <div className="flex gap-1">
                              {appointment.status === "scheduled" && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    updateAppointmentStatus(appointment._id, "confirmed")
                                  }
                                >
                                  <CheckCircle className="h-3 w-3" />
                                </Button>
                              )}
                              {appointment.status === "confirmed" && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    updateAppointmentStatus(appointment._id, "in-progress")
                                  }
                                >
                                  <Clock className="h-3 w-3" />
                                </Button>
                              )}
                              {appointment.status === "in-progress" && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    updateAppointmentStatus(appointment._id, "completed")
                                  }
                                >
                                  <CheckCircle className="h-3 w-3" />
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => cancelAppointment(appointment._id)}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* New Appointment Form */}
          {showNewAppointment && (
            <div className="lg:col-span-1">
              <Card className="sticky top-24">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Plus className="h-5 w-5 text-medical-500" />
                    Schedule New Appointment
                  </CardTitle>
                  <CardDescription>
                    Fill in the details to schedule a new appointment
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="patient" className="text-sm font-medium">
                      Patient *
                    </Label>
                    <Select
                      value={newAppointment.patientId}
                      onValueChange={(value: string) =>
                        setNewAppointment((prev) => ({ ...prev, patientId: value }))
                      }
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue
                          placeholder={patientsLoading ? "Loading..." : "Select patient"}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {patientsErr && (
                          <SelectItem value="__err" disabled>
                            Failed to load patients
                          </SelectItem>
                        )}
                        {!patientsErr &&
                          patients.map((p) => (
                            <SelectItem key={p._id} value={p._id}>
                              {p.fullName} {ageLabel(p) !== "—" ? `(${ageLabel(p)})` : ""}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="apt-date" className="text-sm font-medium">
                        Date *
                      </Label>
                      <Input
                        id="apt-date"
                        type="date"
                        value={newAppointment.date}
                        onChange={(e) =>
                          setNewAppointment((prev) => ({ ...prev, date: e.target.value }))
                        }
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="apt-time" className="text-sm font-medium">
                        Time *
                      </Label>
                      <Select
                        value={newAppointment.time}
                        onValueChange={(value: string) =>
                          setNewAppointment((prev) => ({ ...prev, time: value }))
                        }
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Select time" />
                        </SelectTrigger>
                        <SelectContent>
                          {timeSlots.map((t) => {
                            const available = isTimeSlotAvailable(newAppointment.date, t);
                            return (
                              <SelectItem key={t} value={t} disabled={!available}>
                                {t} {!available && "(Booked)"}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="apt-type" className="text-sm font-medium">
                      Appointment Type *
                    </Label>
                    <Select
                      value={newAppointment.type}
                      onValueChange={(value: string) =>
                        setNewAppointment((prev) => ({ ...prev, type: value }))
                      }
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {appointmentTypes.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="clinician" className="text-sm font-medium">
                      Clinician
                    </Label>
                    <Select
                      value={newAppointment.clinician}
                      onValueChange={(value: string) =>
                        setNewAppointment((prev) => ({ ...prev, clinician: value }))
                      }
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select clinician" />
                      </SelectTrigger>
                      <SelectContent>
                        {doctors.length === 0 ? (
                          <SelectItem value={currentDoctor?.fullName || currentDoctor?.email || "Clinician"}>
                            {currentDoctor?.fullName || currentDoctor?.email || "Clinician"}
                          </SelectItem>
                        ) : (
                          doctors.map((d) => (
                            <SelectItem key={d._id} value={d.fullName || d.email || d._id}>
                              {d.fullName || d.email || "Clinician"}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="duration" className="text-sm font-medium">
                        Duration (min)
                      </Label>
                      <Select
                        value={newAppointment.duration.toString()}
                        onValueChange={(value: string) =>
                          setNewAppointment((prev) => ({
                            ...prev,
                            duration: parseInt(value, 10),
                          }))
                        }
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Duration" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="30">30 minutes</SelectItem>
                          <SelectItem value="45">45 minutes</SelectItem>
                          <SelectItem value="60">1 hour</SelectItem>
                          <SelectItem value="90">1.5 hours</SelectItem>
                          <SelectItem value="120">2 hours</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="priority" className="text-sm font-medium">
                        Priority
                      </Label>
                      <Select
                        value={newAppointment.priority}
                        onValueChange={(value: string) =>
                          setNewAppointment((prev) => ({
                            ...prev,
                            priority: value as AppointmentPriority,
                          }))
                        }
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Priority" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="routine">Routine</SelectItem>
                          <SelectItem value="follow-up">Follow-up</SelectItem>
                          <SelectItem value="urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="notes" className="text-sm font-medium">
                      Notes
                    </Label>
                    <Textarea
                      id="notes"
                      placeholder="Additional notes or special instructions..."
                      value={newAppointment.notes}
                      onChange={(e) =>
                        setNewAppointment((prev) => ({ ...prev, notes: e.target.value }))
                      }
                      className="mt-1 min-h-[80px]"
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={createAppointment}
                      className="flex-1"
                      disabled={patientsLoading || !!patientsErr}
                    >
                      <Calendar className="h-4 w-4 mr-2" />
                      Schedule Appointment
                    </Button>
                    <Button variant="outline" onClick={() => setShowNewAppointment(false)}>
                      Cancel
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Quick Actions */}
          {!showNewAppointment && (
            <div className="lg:col-span-1">
              <Card className="sticky top-24">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Stethoscope className="h-5 w-5 text-medical-500" />
                    Quick Actions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button className="w-full justify-start" onClick={() => setShowNewAppointment(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Schedule New Appointment
                  </Button>
                  <Button
                    className="w-full justify-start"
                    variant="outline"
                    onClick={() => {
                      const today = new Date().toISOString().split("T")[0];
                      setSelectedDate(today);
                    }}
                  >
                    <Calendar className="h-4 w-4 mr-2" />
                    View Today's Schedule
                  </Button>
                  <Button
                    className="w-full justify-start"
                    variant="outline"
                    onClick={() => {
                      const tomorrow = new Date();
                      tomorrow.setDate(tomorrow.getDate() + 1);
                      setSelectedDate(tomorrow.toISOString().split("T")[0]);
                    }}
                  >
                    <CalendarDays className="h-4 w-4 mr-2" />
                    View Tomorrow's Schedule
                  </Button>
                  <Link to="/patients" className="block w-full">
                    <Button className="w-full justify-start" variant="outline">
                      <Users className="h-4 w-4 mr-2" />
                      View All Patients
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
