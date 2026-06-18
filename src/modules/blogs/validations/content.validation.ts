import { z } from "zod";

export const createContentSchema = z.object({
  title: z.string().min(1, "Blog Title is required"),
  slug: z.string().min(1, "URL Slug is required"),
  category: z.enum(["blog", "faq", "service", "page"]),
  status: z.enum(["draft", "published"]).default("draft"),
  body: z.string().min(1, "Post Body is required"),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  author: z.string().optional(),
});

export const updateContentSchema = createContentSchema.partial();
