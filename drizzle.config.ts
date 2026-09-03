import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local" });

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    // Direct connection, not the pooler — see .env.local for why.
    url: process.env.DIRECT_URL!,
  },
  // Supabase owns the `auth` schema (and others); drizzle-kit should only
  // ever touch `public`.
  schemaFilter: ["public"],
});
