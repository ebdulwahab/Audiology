// Clinic Configuration - Replace with real clinic data
export const clinicConfig = {
  clinicName: "PediAudio Pro Clinic",
  address: "123 Medical Plaza, Healthcare District",
  phone: "(555) 123-4567",
  email: "info@pedaudioclinic.com",
  website: "www.pedaudioclinic.com",

  // Staff Configuration
  staff: {
    primaryAudiologist: {
      name: "Dr. Sarah Johnson",
      title: "Pediatric Audiologist",
      email: "dr.johnson@pedaudioclinic.com",
      phone: "(555) 123-4567",
    },
    alternateAudiologists: [
      {
        name: "Dr. Michael Rodriguez",
        title: "Senior Audiologist",
        email: "dr.rodriguez@pedaudioclinic.com",
        phone: "(555) 123-4568",
      },
      {
        name: "Dr. Emily Chen",
        title: "Pediatric Audiologist",
        email: "dr.chen@pedaudioclinic.com",
        phone: "(555) 123-4569",
      },
    ],
  },

  // Get all available clinicians
  getAllClinicians: () => {
    return [
      clinicConfig.staff.primaryAudiologist.name,
      ...clinicConfig.staff.alternateAudiologists.map((staff) => staff.name),
    ];
  },

  // Get default clinician for forms
  getDefaultClinician: () => {
    return clinicConfig.staff.primaryAudiologist.name;
  },

  // Get current user (would integrate with auth system)
  getCurrentUser: () => {
    // In a real app, this would come from authentication context
    return {
      name: clinicConfig.staff.primaryAudiologist.name,
      role: "Clinician",
      initials: "SJ",
    };
  },

  // Get clinic contact info for reports
  getContactInfo: () => {
    return `${clinicConfig.staff.primaryAudiologist.name}\n${clinicConfig.clinicName}\n${clinicConfig.phone}`;
  },
};

// Export individual pieces for backward compatibility
export const {
  getAllClinicians,
  getDefaultClinician,
  getCurrentUser,
  getContactInfo,
} = clinicConfig;
