import { model, Schema, type HydratedDocument, type Model } from "mongoose";
import type { IPatient } from "./patient.interface.js";

const patientSchema = new Schema<IPatient>(
  {
    doctor: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },
    age: {
      type: Number,
      min: 0,
      max: 120,
    },
    gender: {
      type: String,
      enum: ["male", "female", "other"],
    },
    condition: {
      type: String,
      enum: [
        "general",
        "cardiac",
        "diabetes",
        "respiratory",
        "orthopedic",
        "neurological",
        "dermatology",
        "other",
      ],
      default: "general",
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  {
    timestamps: true,
    collection: "patients",
    toJSON: {
      transform: (_doc, ret) => {
        Reflect.deleteProperty(ret, "__v");
        return ret;
      },
    },
  },
);

// One patient record per doctor per email.
patientSchema.index({ doctor: 1, email: 1 }, { unique: true });
// Supports the free-text search box on the patients page.
patientSchema.index({ name: "text", email: "text", phone: "text" });
patientSchema.index({ createdAt: -1 });
// Doctor patient list sorted by newest first.
patientSchema.index({ doctor: 1, createdAt: -1 });
// Condition filter combined with the date range / sort on the patients page.
patientSchema.index({ condition: 1, createdAt: -1 });
patientSchema.index({ gender: 1, createdAt: -1 });

export type PatientDocument = HydratedDocument<IPatient>;

export const Patient: Model<IPatient> = model<IPatient>(
  "Patient",
  patientSchema,
);
