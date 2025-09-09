// server/models/Alert.ts
import mongoose, { Schema, Document } from "mongoose";

export interface IAlert extends Document {
  patientId: mongoose.Types.ObjectId | string;
  patientName: string;
  type: "routine" | "intervention" | "assessment" | "compliance" | "custom";
  priority: "low" | "medium" | "high" | "urgent";
  message: string;
  dueDate: string;        // yyyy-mm-dd
  createdDate: string;    // yyyy-mm-dd
  createdBy: string;
  status: "active" | "completed" | "dismissed";
  notes?: string;
}

const AlertSchema = new Schema<IAlert>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: "Patient", required: true },
    patientName: { type: String, required: true },
    type: {
      type: String,
      enum: ["routine", "intervention", "assessment", "compliance", "custom"],
      default: "routine",
      required: true,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
      required: true,
    },
    message: { type: String, required: true },
    dueDate: { type: String, required: true },     // store as simple date string
    createdDate: { type: String, required: true }, // yyyy-mm-dd
    createdBy: { type: String, default: "System" },
    status: {
      type: String,
      enum: ["active", "completed", "dismissed"],
      default: "active",
    },
    notes: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model<IAlert>("Alert", AlertSchema);
