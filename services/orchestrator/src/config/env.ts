import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const EnvSchema = z.object({
  PORT: z.string().default("3001"),
  VISION_SERVICE_URL: z.string().default("http://localhost:8000"),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default("gpt-4o"),
  ANTHROPIC_API_KEY: z.string().optional(),
  ANTHROPIC_MODEL: z.string().default("claude-3-5-sonnet-20240620"),
  GOOGLE_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default("gemini-1.5-pro"),
  DEFAULT_MODEL: z.enum(["openai", "anthropic", "gemini"]).default("gemini"),
  LANGSMITH_API_KEY: z.string().optional(),
  LANGSMITH_TRACING: z.string().default("false"),
  LANGSMITH_PROJECT: z.string().default("multimodal-pdf-research"),
});

const _env = EnvSchema.safeParse(process.env);

if (!_env.success) {
  console.error("❌ Invalid environment variables:", _env.error.format());
  process.exit(1);
}

export const env = _env.data;
