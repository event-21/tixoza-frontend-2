import { z } from "zod";

export const createRoleSchema = z.object({
  name: z.string().min(1, "Role Name is required"),
  description: z.string().optional(),
  permissions: z.array(
    z.object({
      module: z.string(),
      action: z.string(),
    })
  ).optional(),
});

export const updateRoleSchema = createRoleSchema.partial();
