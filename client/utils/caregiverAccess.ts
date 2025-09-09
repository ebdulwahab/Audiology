// Caregiver Access Rights and Permissions System
// Defines what caregivers/parents can and cannot do in the application

export interface CaregiverRights {
  // What caregivers CAN do
  canView: {
    childProgress: boolean; // View child's progress reports
    appointmentSchedule: boolean; // See upcoming appointments
    familyFriendlyReports: boolean; // Access family-oriented progress reports
    generalInformation: boolean; // Basic child information
    milestones: boolean; // Developmental milestones
    hearingAidStatus: boolean; // Basic hearing aid information
  };

  canComplete: {
    parentQuestionnaires: boolean; // Complete assessment forms
    homeObservations: boolean; // Report observations from home
    complianceReports: boolean; // Report hearing aid usage
    concerns: boolean; // Submit concerns or questions
  };

  canRequest: {
    appointmentReschedule: boolean; // Request appointment changes
    resources: boolean; // Access educational materials
    support: boolean; // Contact support team
  };

  // What caregivers CANNOT do (clinician-only functions)
  cannotAccess: {
    medicalRecords: boolean; // Detailed medical history
    clinicalNotes: boolean; // Professional clinical notes
    testResults: boolean; // Raw audiological test data
    treatmentPlans: boolean; // Professional treatment planning
    otherPatients: boolean; // Any other family's information
    systemConfiguration: boolean; // Admin/system settings
    billingInformation: boolean; // Financial/insurance details
  };
}

// Default caregiver permissions
export const defaultCaregiverRights: CaregiverRights = {
  canView: {
    childProgress: true,
    appointmentSchedule: true,
    familyFriendlyReports: true,
    generalInformation: true,
    milestones: true,
    hearingAidStatus: true,
  },
  canComplete: {
    parentQuestionnaires: true,
    homeObservations: true,
    complianceReports: true,
    concerns: true,
  },
  canRequest: {
    appointmentReschedule: true,
    resources: true,
    support: true,
  },
  cannotAccess: {
    medicalRecords: true,
    clinicalNotes: true,
    testResults: true,
    treatmentPlans: true,
    otherPatients: true,
    systemConfiguration: true,
    billingInformation: true,
  },
};

// Features specifically designed for caregivers
export const caregiverFeatures = {
  // Daily tasks for parents
  dailyTasks: [
    "Check hearing aid functionality",
    "Report any concerns or changes",
    "Complete pending questionnaires",
    "Practice home activities",
    "Monitor child's communication",
  ],

  // Weekly tasks
  weeklyTasks: [
    "Review progress updates",
    "Clean and maintain hearing aids",
    "Practice new listening exercises",
    "Document any observations",
  ],

  // Educational resources they can access
  resources: [
    "Hearing aid care guides",
    "Home activity suggestions",
    "Communication tips",
    "Troubleshooting guides",
    "FAQ section",
    "Milestone tracking",
  ],

  // Forms they can complete
  availableForms: [
    "LittlEARS Auditory Questionnaire",
    "PEACH Communication Assessment",
    "Home Observation Reports",
    "Hearing Aid Compliance Reports",
    "Concerns and Questions Form",
  ],

  // Notifications they should receive
  notifications: [
    "Upcoming appointments",
    "Form completion reminders",
    "Progress updates",
    "Hearing aid maintenance reminders",
    "New resources available",
  ],
};

// Function to check if caregiver has access to specific feature
export const checkCaregiverAccess = (
  feature: string,
  rights: CaregiverRights = defaultCaregiverRights,
): boolean => {
  // This would integrate with authentication system
  // For now, return based on default permissions

  const accessMap: Record<string, boolean> = {
    // Allowed features
    "view-progress": rights.canView.childProgress,
    "view-appointments": rights.canView.appointmentSchedule,
    "complete-forms": rights.canComplete.parentQuestionnaires,
    "view-milestones": rights.canView.milestones,
    "submit-concerns": rights.canComplete.concerns,
    "access-resources": rights.canRequest.resources,

    // Restricted features
    "clinical-notes": false,
    "medical-records": false,
    "other-patients": false,
    "system-admin": false,
    billing: false,
  };

  return accessMap[feature] || false;
};

// Get tasks appropriate for caregiver role
export const getCaregiverTasks = (
  urgency: "high" | "medium" | "low" = "medium",
) => {
  const tasks = {
    high: [
      "Complete overdue assessment form",
      "Report hearing aid malfunction",
      "Confirm upcoming appointment",
    ],
    medium: [
      "Review weekly progress report",
      "Complete monthly questionnaire",
      "Update contact information",
    ],
    low: [
      "Explore new home activities",
      "Read latest educational resources",
      "Plan practice sessions",
    ],
  };

  return tasks[urgency];
};
