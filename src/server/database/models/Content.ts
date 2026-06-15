import mongoose, { Schema, Document } from "mongoose";

export interface IContent {
  slug: string;
  title: string;
  body: string; // Dynamic JSON structure stringified
  metaTitle?: string;
  metaDescription?: string;
  category: string; // "page" | "blog" | "service" | "faq"
  status: string; // "draft" | "published"
  author?: string;
  createdAt: Date;
  updatedAt: Date;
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
  },
  { timestamps: true }
);

export const Content =
  mongoose.models.Content || mongoose.model<IContentDocument>("Content", ContentSchema);
export default Content;
