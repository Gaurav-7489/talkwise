import { z } from "zod";
import { idSchema, messageSchema } from "@/lib/validation";
import { checkDb, HttpError, json, readBody, type Db } from "./http";
const cursorSchema = z.object({
  at: z.iso.datetime({ offset: true }),
  id: idSchema,
});
export async function messageRoute(request: Request, db: Db, uid: string) {
  if (request.method === "POST") {
    const input = await readBody(request, messageSchema);
    const { data, error } = await db
      .from("messages")
      .insert({ ...input, sender_id: uid })
      .select()
      .single();
    if (error?.code === "23505") {
      const { data: previous } = await db
        .from("messages")
        .select("*")
        .eq("id", input.id)
        .eq("sender_id", uid)
        .eq("conversation_id", input.conversation_id)
        .eq("body", input.body)
        .maybeSingle();
      if (previous) return json({ message: previous });
    }
    checkDb(error);
    return json({ message: data }, 201);
  }
  if (request.method !== "GET")
    throw new HttpError(405, "Method not supported.");
  const search = new URL(request.url).searchParams;
  const conversation = idSchema.parse(search.get("conversation_id"));
  const { data: conv, error: convError } = await db
    .from("conversations")
    .select("id")
    .eq("id", conversation)
    .maybeSingle();
  checkDb(convError);
  if (!conv) throw new HttpError(404, "Conversation not found.");
  const after = search.get("after");
  const before = search.get("before");
  const cursor = after || before;
  let query = db
    .from("messages")
    .select("*")
    .eq("conversation_id", conversation);
  if (cursor) {
    let raw: unknown;
    try {
      raw = JSON.parse(Buffer.from(cursor, "base64url").toString());
    } catch {
      throw new HttpError(400, "Invalid message cursor.");
    }
    const value = cursorSchema.parse(raw);
    const op = after ? "gt" : "lt";
    query = query.or(
      `created_at.${op}.${value.at},and(created_at.eq.${value.at},id.${op}.${value.id})`,
    );
  }
  const { data, error } = await query
    .order("created_at", { ascending: Boolean(after) })
    .order("id", { ascending: Boolean(after) })
    .limit(51);
  checkDb(error);
  const rows = (data || []).slice(0, 50);
  const ordered = after ? rows : [...rows].reverse();
  const encode = (row: (typeof rows)[number] | undefined) =>
    row
      ? Buffer.from(
          JSON.stringify({ at: row.created_at, id: row.id }),
        ).toString("base64url")
      : null;
  return json({
    messages: ordered,
    has_more: (data?.length || 0) > 50,
    before: encode(ordered[0]),
    after: encode(ordered.at(-1)),
  });
}
