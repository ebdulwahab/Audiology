// server/models/Appointment.ts
import mongoose, { Schema, Document } from "mongoose";

export interface IAppointment extends Document {
  patientId: mongoose.Types.ObjectId | string;
  patientName: string;
  patientAge?: string;
  date: string;        // yyyy-mm-dd
  time: string;        // "09:00"
  type: string;
  clinician: string;
  duration: number;    // minutes
  status: "scheduled" | "confirmed" | "in-progress" | "completed" | "cancelled";
  notes?: string;
  priority: "routine" | "urgent" | "follow-up";
  reminderSent?: boolean;
}

const AppointmentSchema = new Schema<IAppointment>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: "Patient", required: true },
    patientName: { type: String, required: true },
    patientAge: { type: String },
    date: { type: String, required: true }, // keep simple string for easy filtering
    time: { type: String, required: true },
    type: { type: String, required: true },
    clinician: { type: String, default: "Dr. Sarah Johnson" },
    duration: { type: Number, default: 60 },
    status: {
      type: String,
      enum: ["scheduled", "confirmed", "in-progress", "completed", "cancelled"],
      default: "scheduled",
    },
    notes: { type: String },
    priority: {
      type: String,
      enum: ["routine", "urgent", "follow-up"],
      default: "routine",
    },
    reminderSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model<IAppointment>("Appointment", AppointmentSchema);
