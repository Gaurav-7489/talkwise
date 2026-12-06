import { profileSchema } from "@/lib/validation";
import type { Helper, Profile } from "@/lib/types";
import { checkDb, HttpError, json, readBody, type Db } from "./http";
export async function avatarUrl(db: Db, path: string | null) {
  if (!path) return null;
  const { data } = await db.storage.from("avatars").createSignedUrl(path, 3600);
  return data?.signedUrl || null;
}
export async function ownProfile(db: Db, uid: string) {
  const [
    { data: profile, error },
    { data: skills, error: skillsError },
    { data: topics, error: topicsError },
  ] = await Promise.all([
    db.from("profiles").select("*").eq("id", uid).single(),
    db.from("user_skills").select("topic_id").eq("profile_id", uid),
    db.from("topics").select("*").order("name"),
  ]);
  checkDb(error);
  checkDb(skillsError);
  checkDb(topicsError);
  return json({
    profile,
    skills: skills?.map((s) => s.topic_id) || [],
    topics,
    avatar_url: await avatarUrl(db, profile?.avatar_path || null),
  });
}
export async function saveProfile(request: Request, db: Db) {
  const input = await readBody(request, profileSchema);
  const { data, error } = await db.rpc("save_profile", { p_data: input });
  checkDb(error);
  return json({ profile: data });
}
export async function uploadAvatar(request: Request, db: Db, uid: string) {
  if (Number(request.headers.get("content-length") || 0) > 3300000)
    throw new HttpError(413, "Choose a photo smaller than 3 MB.");
  const form = await request.formData();
  const file = form.get("file");
  if (
    !(file instanceof File) ||
    file.size > 3145728 ||
    file.size === 0 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw new HttpError(
      400,
      "Choose a JPG, PNG, or WebP photo smaller than 3 MB.",
    );
  const bytes = new Uint8Array(await file.arrayBuffer());
  const valid =
    (file.type === "image/jpeg" &&
      bytes[0] === 255 &&
      bytes[1] === 216 &&
      bytes[2] === 255) ||
    (file.type === "image/png" &&
      bytes[0] === 137 &&
      bytes[1] === 80 &&
      bytes[2] === 78 &&
      bytes[3] === 71) ||
    (file.type === "image/webp" &&
      String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP");
  if (!valid)
    throw new HttpError(400, "This file does not contain a supported image.");
  const ext =
    file.type === "image/jpeg"
      ? "jpg"
      : file.type === "image/png"
        ? "png"
        : "webp";
  const path = `${uid}/${crypto.randomUUID()}.${ext}`;
  const { error } = await db.storage
    .from("avatars")
    .upload(path, bytes, { contentType: file.type, upsert: false });
  checkDb(error);
  return json({ path, url: await avatarUrl(db, path) });
}
export async function listHelpers(request: Request, db: Db, uid: string) {
  const params = new URL(request.url).searchParams;
  const topic = params.get("topic");
  const search = (params.get("q") || "")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .trim()
    .slice(0, 80);
  const page = Math.min(100, Math.max(0, Number(params.get("page")) || 0));
  let query = db
    .from("profiles")
    .select("*", { count: "exact" })
    .eq("onboarding_completed", true)
    .in("role_preference", ["helper", "both"])
    .neq("id", uid)
    .order("full_name");
  if (params.get("available") !== "false") query = query.eq("available", true);
  if (topic) {
    const { data: skills, error } = await db
      .from("user_skills")
      .select("profile_id")
      .eq("topic_id", topic);
    checkDb(error);
    if (!skills?.length) return json({ helpers: [], count: 0 });
    query = query.in(
      "id",
      skills.map((s) => s.profile_id),
    );
  }
  if (search) {
    const { data: topicMatches, error: topicError } = await db
      .from("topics")
      .select("id")
      .ilike("name", `%${search}%`);
    checkDb(topicError);
    const { data: skillMatches, error: skillError } = topicMatches?.length
      ? await db
          .from("user_skills")
          .select("profile_id")
          .in(
            "topic_id",
            topicMatches.map((t) => t.id),
          )
      : { data: [], error: null };
    checkDb(skillError);
    const ids = Array.from(
      new Set(skillMatches?.map((s) => s.profile_id) || []),
    );
    query = query.or(
      `full_name.ilike.%${search}%,bio.ilike.%${search}%${ids.length ? `,id.in.(${ids.join(",")})` : ""}`,
    );
  }
  const { data, error, count } = await query.range(page * 24, page * 24 + 23);
  checkDb(error);
  const profiles = data || [];
  const { data: skills, error: skillError } = profiles.length
    ? await db
        .from("user_skills")
        .select("*")
        .in(
          "profile_id",
          profiles.map((p) => p.id),
        )
    : { data: [], error: null };
  checkDb(skillError);
  const helpers: Helper[] = await Promise.all(
    profiles.map(async (p) => ({
      ...p,
      skills:
        skills?.filter((s) => s.profile_id === p.id).map((s) => s.topic_id) ||
        [],
      avatar_url: await avatarUrl(db, p.avatar_path),
    })),
  );
  return json({ helpers, count });
}
export async function getHelper(db: Db, id: string) {
  const { data: profile, error } = await db
    .from("profiles")
    .select("*")
    .eq("id", id)
    .in("role_preference", ["helper", "both"])
    .eq("onboarding_completed", true)
    .maybeSingle();
  checkDb(error);
  if (!profile) throw new HttpError(404, "This helper is unavailable.");
  const { data: skills, error: skillError } = await db
    .from("user_skills")
    .select("topic_id")
    .eq("profile_id", id);
  checkDb(skillError);
  return json({
    helper: {
      ...profile,
      skills: skills?.map((s) => s.topic_id) || [],
      avatar_url: await avatarUrl(db, profile.avatar_path),
    },
  });
}
export async function peerNames(
  db: Db,
  ids: string[],
): Promise<Record<string, Pick<Profile, "id" | "full_name" | "avatar_path">>> {
  if (!ids.length) return {};
  const { data, error } = await db
    .from("profiles")
    .select("id,full_name,avatar_path")
    .in("id", Array.from(new Set(ids)));
  checkDb(error);
  return Object.fromEntries((data || []).map((p) => [p.id, p]));
}
