import { cookies } from "next/headers";
import { getCredentials, getSessionSecret, SESSION_COOKIE } from "./config";
import { verifyToken } from "./token";

/** The signed-in username, or null. Server components and actions only. */
export async function getSessionUser(): Promise<string | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const user = await verifyToken(token, getSessionSecret());
  // A token for a username that is no longer configured is not valid.
  return user && user === getCredentials().username ? user : null;
}
