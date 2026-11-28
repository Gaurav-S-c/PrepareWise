
import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  PORT: z.coerce.number().int().min(1).max(65535).default(4000),

  FRONTEND_URL: z.string().url(),

  SUPABASE_URL: z.string().url(),
  SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),

  FASTAPI_BASE_URL: z.string().url().default("http://127.0.0.1:8000")
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Invalid backend environment configuration:");
  console.error(z.treeifyError(result.error));
  process.exit(1);
}

export const env = Object.freeze(result.data);
