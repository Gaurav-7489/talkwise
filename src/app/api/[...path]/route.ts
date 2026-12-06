import { ZodError } from "zod";
import { serverDb } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/supabase/config";
import { idSchema } from "@/lib/validation";
import { authRoute } from "@/lib/server/auth-routes";
import {
  getHelper,
  listHelpers,
  ownProfile,
  saveProfile,
  uploadAvatar,
} from "@/lib/server/profile-routes";
import { learningRoute } from "@/lib/server/learning-routes";
import { messageRoute } from "@/lib/server/message-routes";
import { mediaToken } from "@/lib/server/media";
import { HttpError, json, checkDb } from "@/lib/server/http";
export const runtime = "nodejs";
async function handle(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  try {
    if (!hasSupabase())
      throw new HttpError(
        503,
        "TalkWise sign-in is being configured. Please try again once setup is complete.",
      );
    const origin = request.headers.get("origin");
    if (
      request.method !== "GET" &&
      origin &&
      origin !== new URL(request.url).origin
    )
      throw new HttpError(403, "Please submit this action from TalkWise.");
    const { path } = await context.params;
    const key = path.join("/");
    if (path[0] === "auth" && path.length === 2 && request.method === "POST")
      return await authRoute(request, path[1]);
    const db = await serverDb();
    if (key === "topics" && request.method === "GET") {
      const { data, error } = await db.from("topics").select("*").order("name");
      checkDb(error);
      return json({ topics: data || [] });
    }
    const {
      data: { user },
      error: authError,
    } = await db.auth.getUser();
    if (authError || !user)
      throw new HttpError(401, "Please sign in to continue.");
    if (key === "profile" && request.method === "GET")
      return await ownProfile(db, user.id);
    if (key === "profile" && request.method === "POST")
      return await saveProfile(request, db);
    if (key === "avatar" && request.method === "POST")
      return await uploadAvatar(request, db, user.id);
    const { data: profile, error: profileError } = await db
      .from("profiles")
      .select("onboarding_completed")
      .eq("id", user.id)
      .single();
    checkDb(profileError);
    if (!profile?.onboarding_completed)
      throw new HttpError(403, "Complete your profile to start learning.");
    if (key === "helpers" && request.method === "GET")
      return await listHelpers(request, db, user.id);
    if (path[0] === "helpers" && path.length === 2 && request.method === "GET")
      return await getHelper(db, idSchema.parse(path[1]));
    if (key === "messages") return await messageRoute(request, db, user.id);
    if (path[0] === "media" && path.length === 2 && request.method === "POST")
      return await mediaToken(db, user.id, idSchema.parse(path[1]));
    return await learningRoute(request, path, db, user.id);
  } catch (error) {
    if (error instanceof HttpError)
      return json({ error: error.message }, error.status);
    if (error instanceof ZodError)
      return json(
        { error: error.issues[0]?.message || "Check the submitted details." },
        400,
      );
    console.error(
      "TalkWise API",
      error instanceof Error ? error.message : "Unexpected failure",
    );
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}
export { handle as GET, handle as POST, handle as DELETE };
