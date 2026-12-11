"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCredentials, getSessionSecret, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "./config";
import { safeNextPath } from "./redirect";
import { createToken, safeEqual } from "./token";

export type LoginState = { error?: string; username?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(String(formData.get("next") ?? ""));

  if (!username || !password) return { error: "Enter your username and password.", username };

  const expected = getCredentials();
  // Check both fields every time so a wrong username and a wrong password take the same time.
  const [userOk, passOk] = await Promise.all([
    safeEqual(username.toLowerCase(), expected.username.toLowerCase()),
    safeEqual(password, expected.password),
  ]);
  if (!userOk || !passOk) {
    await new Promise((r) => setTimeout(r, 400)); // slow down guessing
    return { error: "Incorrect username or password.", username };
  }

  const token = await createToken(expected.username, getSessionSecret(), SESSION_MAX_AGE_SECONDS);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  redirect(next);
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login?signedOut=1");
}
