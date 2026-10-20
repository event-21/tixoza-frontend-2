import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  client: {
    /** Backend root including `/api/`, e.g. https://tixoza.com/api/ */
    NEXT_PUBLIC_API_BASE_URL: z.url().default("https://tixoza.com/api/"),
  },
  runtimeEnv: {
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
  },
});
