// Shared utility for patient data management across the application

export interface Patient {
  id: string;
  name: string;
  initials: string;
  age: string;
  dateOfBirth?: string;
  gender?: string;
  phone?: string;
  email?: string;
  address?: string;
  status?: string;
  lastVisit?: string;
  nextAppointment?: string;
  condition?: string;
  assessmentsCompleted?: number;
  totalAssessments?: number;
  hearingAidStatus?: string;
  hearingAidModel?: string;
  hearingLoss?: string;
  parentContact?: {
    mother?: string;
    phone?: string;
    email?: string;
  };
  insurance?: string;
  alerts?: {
    overdueFollowup?: boolean;
    daysSinceLastFit?: number;
    complianceIssue?: boolean;
  };
}

// Get all patients including newly created ones from localStorage
export const getAllPatients = (): Record<string, Patient> => {
  const defaultPatients: Record<string, Patient> = {
    EM: {
      id: "EM",
      name: "Emma Martinez",
      initials: "E.M.",
      age: "4 years 7 months",
      dateOfBirth: "June 15, 2019",
      gender: "Female",
      phone: "(555) 123-4567",
      email: "maria.martinez@email.com",
      address: "123 Oak Street, Springfield",
      status: "active",
      lastVisit: "December 10, 2024",
      nextAppointment: "December 20, 2024",
      condition: "Suspected hearing loss",
      assessmentsCompleted: 3,
      totalAssessments: 5,
      hearingAidStatus: "Bilateral - Active",
      hearingAidModel: "Phonak Sky™ Link Marvel",
      hearingLoss: "Moderate-Severe Sensorineural",
      parentContact: {
        mother: "Maria Martinez",
        phone: "(555) 123-4567",
        email: "maria.martinez@email.com",
      },
      insurance: "Blue Cross Blue Shield",
      alerts: {
        overdueFollowup: true,
        daysSinceLastFit: 45,
        complianceIssue: false,
      },
    },
    LK: {
      id: "LK",
      name: "Liam Kim",
      initials: "L.K.",
      age: "7 years 3 months",
      dateOfBirth: "August 22, 2017",
      gender: "Male",
      phone: "(555) 234-5678",
      email: "jennifer.kim@email.com",
      address: "456 Pine Avenue, Springfield",
      status: "active",
      lastVisit: "December 8, 2024",
      nextAppointment: "December 13, 2024",
      condition: "Hearing aid follow-up",
      assessmentsCompleted: 4,
      totalAssessments: 4,
      hearingAidStatus: "Bilateral - Active",
      hearingAidModel: "Oticon Xceed Play",
      hearingLoss: "Severe Sensorineural",
      parentContact: {
        mother: "Jennifer Kim",
        phone: "(555) 234-5678",
        email: "jennifer.kim@email.com",
      },
      insurance: "United Healthcare",
      alerts: {
        overdueFollowup: false,
        daysSinceLastFit: 15,
        complianceIssue: false,
      },
    },
    MR: {
      id: "MR",
      name: "Maya Rodriguez",
      initials: "M.R.",
      age: "3 years 11 months",
      dateOfBirth: "January 10, 2021",
      gender: "Female",
      phone: "(555) 345-6789",
      email: "carlos.rodriguez@email.com",
      address: "789 Elm Drive, Springfield",
      status: "active",
      lastVisit: "December 5, 2024",
      nextAppointment: "December 13, 2024",
      condition: "Diagnostic ABR pending",
      assessmentsCompleted: 2,
      totalAssessments: 6,
    },
    JS: {
      id: "JS",
      name: "James Smith",
      initials: "J.S.",
      age: "6 years 1 month",
      dateOfBirth: "November 3, 2018",
      gender: "Male",
      phone: "(555) 456-7890",
      email: "sarah.smith@email.com",
      address: "321 Maple Street, Springfield",
      status: "active",
      lastVisit: "November 28, 2024",
      nextAppointment: "December 13, 2024",
      condition: "New hearing aid fitting",
      assessmentsCompleted: 5,
      totalAssessments: 5,
    },
    AW: {
      id: "AW",
      name: "Aisha Wilson",
      initials: "A.W.",
      age: "5 years 5 months",
      dateOfBirth: "June 18, 2019",
      gender: "Female",
      phone: "(555) 567-8901",
      email: "rachel.wilson@email.com",
      address: "654 Cedar Lane, Springfield",
      status: "active",
      lastVisit: "November 20, 2024",
      nextAppointment: "December 13, 2024",
      condition: "Middle ear evaluation",
      assessmentsCompleted: 1,
      totalAssessments: 3,
    },
    CL: {
      id: "CL",
      name: "Connor Lee",
      initials: "C.L.",
      age: "4 years 10 months",
      dateOfBirth: "February 14, 2020",
      gender: "Male",
      phone: "(555) 678-9012",
      email: "daniel.lee@email.com",
      address: "987 Birch Road, Springfield",
      status: "pending",
      lastVisit: "November 15, 2024",
      nextAppointment: "December 15, 2024",
      condition: "Comprehensive evaluation incomplete",
      assessmentsCompleted: 3,
      totalAssessments: 5,
    },
  };

  // Load additional patients from localStorage
  try {
    const additionalPatients = localStorage.getItem("additionalPatients");
    if (additionalPatients) {
      const parsed = JSON.parse(additionalPatients);
      if (Array.isArray(parsed)) {
        parsed.forEach((p: any) => {
          if (p.id && p.name) {
            defaultPatients[p.id] = {
              id: p.id,
              name: p.name,
              initials: p.initials || "N.P.",
              age: p.age || "Age TBD",
              dateOfBirth: p.dateOfBirth || "TBD",
              gender: p.gender || "Not specified",
              phone: p.phone || "Phone TBD",
              email: p.email || "Email TBD",
              address: p.address || "Address to be updated",
              status: p.status || "pending",
              lastVisit: p.lastVisit || "Not yet scheduled",
              nextAppointment: p.nextAppointment || "TBD",
              condition: p.condition || "Assessment pending",
              assessmentsCompleted: p.assessmentsCompleted || 0,
              totalAssessments: p.totalAssessments || 1,
              hearingAidStatus: p.hearingAidStatus || "Under evaluation",
              hearingAidModel: p.hearingAidModel || "TBD",
              hearingLoss: p.hearingLoss || "Assessment pending",
              parentContact: {
                mother: p.parentContact?.mother || "Contact information needed",
                phone: p.phone || p.parentContact?.phone || "Phone TBD",
                email: p.email || p.parentContact?.email || "Email TBD",
              },
              insurance: p.insurance || "TBD",
              alerts: {
                overdueFollowup: p.alerts?.overdueFollowup || false,
                daysSinceLastFit: p.alerts?.daysSinceLastFit || 0,
                complianceIssue: p.alerts?.complianceIssue || false,
              },
            };
          }
        });
      }
    }
  } catch (error) {
    console.warn("Error loading additional patients from localStorage:", error);
  }

  // Update all patients with real appointment data
  Object.keys(defaultPatients).forEach((patientId) => {
    const appointmentData = getPatientAppointments(patientId);
    defaultPatients[patientId] = {
      ...defaultPatients[patientId],
      nextAppointment: appointmentData.nextAppointment,
      lastVisit: appointmentData.lastVisit,
    };
  });

  return defaultPatients;
};

// Load real appointment data for a patient
const getPatientAppointments = (patientId: string) => {
  const savedAppointments = localStorage.getItem("appointments");
  if (!savedAppointments)
    return {
      nextAppointment: "No appointments scheduled",
      lastVisit: "Not yet scheduled",
    };

  try {
    const appointments = JSON.parse(savedAppointments);
    const patientAppointments = appointments.filter(
      (apt: any) => apt.patientId === patientId && apt.status !== "cancelled",
    );

    if (patientAppointments.length === 0) {
      return {
        nextAppointment: "No appointments scheduled",
        lastVisit: "Not yet scheduled",
      };
    }

    // Sort by date to find next and last appointments
    const sortedAppointments = patientAppointments.sort((a: any, b: any) => {
      const dateA = new Date(`${a.date}T${a.time}`);
      const dateB = new Date(`${b.date}T${b.time}`);
      return dateA.getTime() - dateB.getTime();
    });

    const now = new Date();

    // Find next upcoming appointment
    const upcomingAppointments = sortedAppointments.filter((apt: any) => {
      const aptDate = new Date(`${apt.date}T${apt.time}`);
      return aptDate > now;
    });

    // Find last completed appointment
    const pastAppointments = sortedAppointments.filter((apt: any) => {
      const aptDate = new Date(`${apt.date}T${apt.time}`);
      return aptDate <= now && apt.status === "completed";
    });

    const nextAppointment =
      upcomingAppointments.length > 0
        ? `${new Date(upcomingAppointments[0].date).toLocaleDateString()} at ${upcomingAppointments[0].time} - ${upcomingAppointments[0].type}`
        : "No upcoming appointments";

    const lastVisit =
      pastAppointments.length > 0
        ? new Date(
            pastAppointments[pastAppointments.length - 1].date,
          ).toLocaleDateString()
        : "Not yet scheduled";

    return { nextAppointment, lastVisit };
  } catch (e) {
    console.warn("Error loading patient appointments:", e);
    return {
      nextAppointment: "No appointments scheduled",
      lastVisit: "Not yet scheduled",
    };
  }
};

// Get a specific patient by ID
export const getPatient = (patientId: string): Patient => {
  const allPatients = getAllPatients();
  const basePatient = allPatients[patientId] || {
    id: patientId,
    name: "Unknown Patient",
    initials: "U.P.",
    age: "Age unknown",
    status: "unknown",
    lastVisit: "Not yet scheduled",
    nextAppointment: "No appointments scheduled",
  };

  // Load real appointment data and merge
  const appointmentData = getPatientAppointments(patientId);
  return {
    ...basePatient,
    nextAppointment: appointmentData.nextAppointment,
    lastVisit: appointmentData.lastVisit,
  };
};

// Save additional patients to localStorage
export const saveAdditionalPatients = (patients: Patient[]) => {
  try {
    const additionalPatients = patients.filter(
      (p) => !["EM", "LK", "MR", "JS", "AW", "CL"].includes(p.id),
    );
    localStorage.setItem(
      "additionalPatients",
      JSON.stringify(additionalPatients),
    );
  } catch (error) {
    console.warn("Error saving additional patients to localStorage:", error);
  }
};
