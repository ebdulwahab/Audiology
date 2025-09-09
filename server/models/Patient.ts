// server/models/Patient.ts
import mongoose, { Schema, InferSchemaType } from "mongoose";

const PatientSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },

    // optional; auto-generated if missing
    initials: { type: String, default: "" },

    // basic demographics
    age: { type: String, default: "" },                 // free-text as used by UI
    dateOfBirth: { type: String, default: "" },         // keep as string for backward-compat
    gender: { type: String, default: "" },

    // contact
    phone: { type: String, default: "" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    address: { type: String, default: "" },             // can hold "123 St, City, ON A1A1A1"

    // hearing-related fields used on the profile page
    hearingAidStatus: { type: String, default: "" },
    hearingAidModel: { type: String, default: "" },
    hearingLoss: { type: String, default: "" },

    // parent/guardian contact shown on profile
    parentContact: {
      mother: { type: String, default: "" },
      father: { type: String, default: "" },
      phone: { type: String, default: "" },
      email: { type: String, default: "" },
    },

    // insurance section on profile
    insurance: { type: String, default: "" },

    // small alert flags used by profile (optional)
    alerts: {
      overdueFollowup: { type: Boolean, default: false },
      daysSinceLastFit: { type: Number, default: 0 },
      complianceIssue: { type: Boolean, default: false },
    },

    // status + visit info
    status: {
      type: String,
      enum: ["active", "pending", "inactive"],
      default: "active",
    },
    lastVisit: { type: String, default: "" },
    nextAppointment: { type: String, default: "" },

    // diagnosis/problem
    condition: { type: String, default: "" },

    // progress counts
    assessmentsCompleted: { type: Number, default: 0 },
    totalAssessments: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Auto-generate initials if not provided
PatientSchema.pre("save", function (next) {
  // @ts-ignore - "this" is the doc
  if (!this.initials && this.name) {
    // @ts-ignore
    const init = String(this.name)
      .trim()
      .split(/\s+/)
      .map((n) => n[0])
      .filter(Boolean)
      .join("")
      .toUpperCase();
    // @ts-ignore
    this.initials = init || "";
  }
  next();
});

export type PatientDoc = InferSchemaType<typeof PatientSchema>;

export default mongoose.models.Patient ||
  mongoose.model<PatientDoc>("Patient", PatientSchema);
