import { NextResponse } from "next/server";
import { AccessToken } from "livekit-server-sdk";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getLivekitConfig } from "@/lib/env.server";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ callId: z.uuid() });

function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * Issues a short-lived LiveKit token for an accepted call. The caller must be one
 * of the two call participants, both must be active members, and the call's
 * session must be active. Membership is checked with the member's own Supabase
 * session, so Row Level Security applies to every lookup.
 */
export async function POST(request: Request) {
  const config = getLivekitConfig();
  if (!config) return fail(503, "livekit_not_configured");

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(400, "invalid_input");

  const supabase = await createSupabaseServerClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return fail(401, "not_authenticated");

  const { data: me } = await supabase
    .from("profiles")
    .select("id, username, display_name, account_status")
    .eq("id", userId)
    .maybeSingle();
  if (!me || me.account_status !== "active") return fail(403, "account_suspended");

  const { data: call } = await supabase
    .from("calls")
    .select("id, status, call_type, caller_id, callee_id, session:sessions(id, status, room_id)")
    .eq("id", parsed.data.callId)
    .maybeSingle();
  if (!call || (call.caller_id !== userId && call.callee_id !== userId)) return fail(404, "call_not_found");
  if (call.status !== "accepted") return fail(409, "call_not_active");
  const session = Array.isArray(call.session) ? call.session[0] : call.session;
  if (!session || session.status !== "active") return fail(409, "session_not_active");

  const token = new AccessToken(config.apiKey, config.apiSecret, {
    identity: userId,
    name: me.display_name,
    ttl: "2h",
    metadata: JSON.stringify({ username: me.username }),
  });
  token.addGrant({
    room: session.room_id,
    roomJoin: true,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
    // Recording is not offered.
    recorder: false,
  });

  return NextResponse.json(
    { token: await token.toJwt(), url: config.url, room: session.room_id, callType: call.call_type },
    { headers: { "Cache-Control": "no-store" } },
  );
}
