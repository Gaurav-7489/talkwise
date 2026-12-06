import "server-only";
import { AccessToken, RoomServiceClient } from "livekit-server-sdk";
import { HttpError, json, checkDb, type Db } from "./http";
export async function mediaToken(db: Db, uid: string, sessionId: string) {
  const { data: session, error } = await db
    .from("sessions")
    .select("*")
    .eq("id", sessionId)
    .eq("status", "active")
    .maybeSingle();
  checkDb(error);
  if (!session)
    throw new HttpError(404, "This learning session is no longer active.");
  if (session.mode === "text")
    throw new HttpError(400, "This is a text learning session.");
  const url = process.env.LIVEKIT_URL,
    key = process.env.LIVEKIT_API_KEY,
    secret = process.env.LIVEKIT_API_SECRET;
  if (!url || !key || !secret)
    throw new HttpError(
      503,
      "Voice and video haven’t been enabled by the project owner yet. You can use text chat in this room.",
    );
  const { data: profile, error: profileError } = await db
    .from("profiles")
    .select("full_name")
    .eq("id", uid)
    .single();
  checkDb(profileError);
  const token = new AccessToken(key, secret, {
    identity: uid,
    name: profile?.full_name || "Participant",
    ttl: "2m",
  });
  token.addGrant({
    roomJoin: true,
    room: `talkwise-${sessionId}`,
    canPublish: true,
    canSubscribe: true,
    canPublishData: false,
  });
  return json({
    token: await token.toJwt(),
    server_url: url,
    mode: session.mode,
  });
}
export async function closeMediaRoom(id: string) {
  const url = process.env.LIVEKIT_URL,
    key = process.env.LIVEKIT_API_KEY,
    secret = process.env.LIVEKIT_API_SECRET;
  if (!url || !key || !secret) return;
  try {
    await new RoomServiceClient(
      url.replace(/^ws/, "http"),
      key,
      secret,
    ).deleteRoom(`talkwise-${id}`);
  } catch (error) {
    console.error(
      "LiveKit room cleanup",
      error instanceof Error ? error.message : "failed",
    );
  }
}
