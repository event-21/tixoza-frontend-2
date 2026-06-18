import mongoose, { Schema, Document } from "mongoose";
import { SCHEMA_NAMES } from "../../../server/database/schema-names";

export interface IContent {
  slug: string;
  title: string;
  body: string; // Dynamic JSON structure stringified
  metaTitle?: string;
  metaDescription?: string;
  category: string; // "page" | "blog" | "service" | "faq"
  status: string; // "draft" | "published"
  author?: string;
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  deletedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface IContentDocument extends IContent, Document {}

const ContentSchema = new Schema<IContentDocument>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    metaTitle: { type: String },
    metaDescription: { type: String },
    category: { type: String, required: true, index: true },
    status: { type: String, required: true, default: "draft" },
    author: { type: String },
    createdBy: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.USER, default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.USER, default: null },
    deletedBy: { type: Schema.Types.ObjectId, ref: SCHEMA_NAMES.USER, default: null },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Indexes
ContentSchema.index({ createdAt: -1 });
ContentSchema.index({ deletedAt: 1 });
ContentSchema.index({ category: 1, createdAt: -1 });
ContentSchema.index({ status: 1, createdAt: -1 });

export const Content =
  mongoose.models[SCHEMA_NAMES.CONTENT] || mongoose.model<IContentDocument>(SCHEMA_NAMES.CONTENT, ContentSchema);
export default Content;
