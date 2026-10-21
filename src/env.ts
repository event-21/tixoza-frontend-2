import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  client: {
    /** Backend root including `/api/`, e.g. https://tixoza.com/api/ */
    NEXT_PUBLIC_API_BASE_URL: z.url().default("https://tixoza.com/api/"),
    /** "1" serves every API call from the local mock dataset (src/lib/api/mock) instead of the backend */
    NEXT_PUBLIC_API_MOCK: z
      .enum(["0", "1", "true", "false"])
      .default("0")
      .transform((v) => v === "1" || v === "true"),
  },
  runtimeEnv: {
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
    NEXT_PUBLIC_API_MOCK: process.env.NEXT_PUBLIC_API_MOCK,
  },
});
