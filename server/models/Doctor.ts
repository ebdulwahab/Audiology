// server/models/Doctor.ts
import mongoose, { Schema, Document } from "mongoose";

export interface IDoctor extends Document {
  name: string;
  email: string;
  role: string;           // e.g., "Pediatric Audiologist"
  phone?: string;
  avatarEmoji?: string;   // optional nice touch, e.g., "🩺"
  active: boolean;
}

const DoctorSchema = new Schema<IDoctor>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    role: { type: String, default: "Pediatric Audiologist" },
    phone: { type: String },
    avatarEmoji: { type: String, default: "🩺" },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model<IDoctor>("Doctor", DoctorSchema);
