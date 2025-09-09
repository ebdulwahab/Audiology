// server/models/FormResponse.ts
import mongoose, { Schema, model } from "mongoose";

export interface IFormResponse {
  patientId: string;                  // keep string or ObjectId later if needed
  formType: "ABR" | "LITTLEEARS" | "PEACH" | "UWO_PEDAMP";
  answers: any;
  score?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const FormResponseSchema = new Schema<IFormResponse>(
  {
    patientId: { type: String, required: true },
    formType: {
      type: String,
      enum: ["ABR", "LITTLEEARS", "PEACH", "UWO_PEDAMP"],
      required: true,
    },
    answers: { type: Schema.Types.Mixed, required: true },
    score: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default model<IFormResponse>("FormResponse", FormResponseSchema);
