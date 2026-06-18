import mongoose, { Schema, Document } from "mongoose";
import { SCHEMA_NAMES } from "../../../server/database/schema-names";

export interface ISettings {
  id: string; // "site-settings-singleton"
  siteName: string;
  logo: string;
  favicon: string;
  seoTitle: string;
  seoDescription: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  isConfigured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISettingsDocument extends ISettings, Document {}

const SettingsSchema = new Schema<ISettingsDocument>(
  {
    siteName: { type: String, required: true, default: "Enterprise Health Platform" },
    logo: { type: String, required: true, default: "/assets/logo.svg" },
    favicon: { type: String, required: true, default: "/favicon.ico" },
    seoTitle: { type: String, required: true, default: "World-Class Patient & Kidney Care Portal" },
    seoDescription: { type: String, required: true, default: "An advanced, enterprise-grade healthcare platform for patient administration." },
    contactEmail: { type: String, required: true, default: "support@enterprise.com" },
    contactPhone: { type: String, required: true, default: "+1 (555) 019-9000" },
    whatsappNumber: { type: String, required: true, default: "+15550199000" },
    smtpHost: { type: String, required: true, default: "smtp.mailtrap.io" },
    smtpPort: { type: Number, required: true, default: 2525 },
    smtpUser: { type: String, required: true, default: "enterprise-smtp" },
    isConfigured: { type: Boolean, required: true, default: true },
  },
  { timestamps: true }
);

export const Settings =
  mongoose.models[SCHEMA_NAMES.SETTINGS] || mongoose.model<ISettingsDocument>(SCHEMA_NAMES.SETTINGS, SettingsSchema);
export default Settings;
