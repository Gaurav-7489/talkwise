import "server-only";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/types";
export type Db = SupabaseClient<Database>;
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function readBody<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<T> {
  if (Number(request.headers.get("content-length") || 0) > 32768)
    throw new HttpError(413, "This request is too large.");
  const text = await request.text();
  if (text.length > 32768)
    throw new HttpError(413, "This request is too large.");
  let data: unknown;
  try {
    data = JSON.parse(text || "{}");
  } catch {
    throw new HttpError(400, "Please submit a valid form.");
  }
  const result = schema.safeParse(data);
  if (!result.success)
    throw new HttpError(
      400,
      result.error.issues[0]?.message || "Check your form.",
    );
  return result.data;
}
export function checkDb(error: { code?: string; message: string } | null) {
  if (!error) return;
  if (error.code === "P0001") throw new HttpError(400, error.message);
  if (error.code === "42501")
    throw new HttpError(403, "You do not have access to this action.");
  if (error.code === "23505")
    throw new HttpError(409, "This action has already been recorded.");
  console.error(
    "TalkWise database operation failed",
    error.code,
    error.message,
  );
  throw new HttpError(500, "We couldn’t save this change. Please try again.");
}
export function json(value: unknown, status = 200) {
  return Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
