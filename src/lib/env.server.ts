import "server-only";
import { z } from "zod";

const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20, "SUPABASE_SERVICE_ROLE_KEY is missing"),
});

const livekitSchema = z.object({
  NEXT_PUBLIC_LIVEKIT_URL: z.string().regex(/^wss?:\/\//),
  LIVEKIT_API_KEY: z.string().min(3),
  LIVEKIT_API_SECRET: z.string().min(10),
});

export function getServiceRoleKey(): string {
  const parsed = serverSchema.safeParse({ SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY });
  if (!parsed.success) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured on the server.");
  }
  return parsed.data.SUPABASE_SERVICE_ROLE_KEY;
}

export type LivekitConfig = { url: string; apiKey: string; apiSecret: string };

/** Returns null when LiveKit is not (fully) configured; calling is then disabled. */
export function getLivekitConfig(): LivekitConfig | null {
  const parsed = livekitSchema.safeParse({
    NEXT_PUBLIC_LIVEKIT_URL: process.env.NEXT_PUBLIC_LIVEKIT_URL,
    LIVEKIT_API_KEY: process.env.LIVEKIT_API_KEY,
    LIVEKIT_API_SECRET: process.env.LIVEKIT_API_SECRET,
  });
  if (!parsed.success) return null;
  return {
    url: parsed.data.NEXT_PUBLIC_LIVEKIT_URL,
    apiKey: parsed.data.LIVEKIT_API_KEY,
    apiSecret: parsed.data.LIVEKIT_API_SECRET,
  };
}
