import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  server: {
    SITE_URL: z.string().url(),

    DATABASE_URL: z.string().url(),
    DATABASE_URL_UNPOOLED: z.string().url(),

    EMAIL_SERVICE_API_KEY: z.string(),
    SENDER_EMAIL: z.string().email(),

    SANITY_API_TOKEN: z.string().optional(),

    FOXPOST_API_URL: z.string().url(),
    FOXPOST_API_USERNAME: z.string(),
    FOXPOST_API_PASSWORD: z.string(),
    FOXPOST_API_KEY: z.string(),

    GOOGLE_CLOUD_API_KEY: z.string(),

    STRIPE_SECRET_KEY: z.string(),
    STRIPE_WEBHOOK_SECRET: z.string(),
    SZAMLAZZ_AGENT_KEY: z.string(),

    CSP_MODE: z.enum(["enforce", "report-only"]).default("report-only"),

    // vercel system envs
    VERCEL_ENV: z
      .enum(["preview", "production", "development", "stage"])
      .optional(),
    VERCEL_GIT_PULL_REQUEST_ID: z.string().optional(),
  },
  client: {
    NEXT_PUBLIC_SANITY_PROJECT_ID: z.string(),
    NEXT_PUBLIC_SANITY_DATASET: z.string(),
    NEXT_PUBLIC_SANITY_API_VERSION: z.string().optional(),
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string(),
  },
  runtimeEnv: {
    SITE_URL: process.env.SITE_URL,

    DATABASE_URL: process.env.DATABASE_URL,
    DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED,

    EMAIL_SERVICE_API_KEY: process.env.EMAIL_SERVICE_API_KEY,
    SENDER_EMAIL: process.env.SENDER_EMAIL,

    NEXT_PUBLIC_SANITY_PROJECT_ID: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
    NEXT_PUBLIC_SANITY_DATASET: process.env.NEXT_PUBLIC_SANITY_DATASET,
    NEXT_PUBLIC_SANITY_API_VERSION: process.env.NEXT_PUBLIC_SANITY_API_VERSION,
    SANITY_API_TOKEN: process.env.SANITY_API_TOKEN,

    FOXPOST_API_URL: process.env.FOXPOST_API_URL || "https://foxpost.hu/",
    FOXPOST_API_USERNAME:
      process.env.FOXPOST_API_USERNAME || "missing-sandbox-api-username",
    FOXPOST_API_PASSWORD:
      process.env.FOXPOST_API_PASSWORD || "missing-sandbox-api-password",
    FOXPOST_API_KEY: process.env.FOXPOST_API_KEY || "missing-sandbox-api-key",

    GOOGLE_CLOUD_API_KEY: process.env.GOOGLE_CLOUD_API_KEY,

    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "",
    STRIPE_SECRET_KEY:
      process.env.STRIPE_SECRET_KEY || "missing-stripe-secret-key",
    STRIPE_WEBHOOK_SECRET:
      process.env.STRIPE_WEBHOOK_SECRET || "missing-stripe-webhook-secret",
    SZAMLAZZ_AGENT_KEY:
      process.env.SZAMLAZZ_AGENT_KEY || "missing-szamlazz-agent-key",

    CSP_MODE: process.env.CSP_MODE,
    VERCEL_ENV: process.env.VERCEL_ENV,
    VERCEL_GIT_PULL_REQUEST_ID: process.env.VERCEL_GIT_PULL_REQUEST_ID,
  },
  skipValidation: Boolean(process.env.CI),
});
