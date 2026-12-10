import { model, Schema, type HydratedDocument, type Model } from "mongoose";
import type { IDoctor } from "./doctor.interface.js";

const doctorSchema = new Schema<IDoctor>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    specialization: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      index: true,
    },
    hospital: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: "doctors",
    toJSON: {
      transform: (_doc, ret) => {
        Reflect.deleteProperty(ret, "__v");
        return ret;
      },
    },
  },
);

// Supports the free-text search box and the date-wise filter.
doctorSchema.index({ name: "text", email: "text", hospital: "text" });
doctorSchema.index({ createdAt: -1 });
// Filter dropdown + list sorting without a collection scan.
doctorSchema.index({ specialization: 1, createdAt: -1 });
// Dashboard "active doctors" facet.
doctorSchema.index({ isActive: 1, createdAt: -1 });

export type DoctorDocument = HydratedDocument<IDoctor>;

export const Doctor: Model<IDoctor> = model<IDoctor>("Doctor", doctorSchema);
