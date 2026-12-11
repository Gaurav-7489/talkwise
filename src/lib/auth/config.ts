/**
 * Login settings for TalkWise.
 *
 * There is one account. To change its username or password, either:
 *   1. set environment variables (recommended, e.g. in Vercel → Settings →
 *      Environment Variables, then redeploy):
 *        TALKWISE_USERNAME, TALKWISE_PASSWORD and optionally TALKWISE_AUTH_SECRET
 *   2. or edit the defaults below.
 *
 * Environment variables win over the defaults. This file is only read on the
 * server, so the password is never sent to the browser.
 */
export const DEFAULT_USERNAME = "demo";
export const DEFAULT_PASSWORD = "TalkWise@2026";

/** How long a sign-in lasts before the user must log in again. */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export const SESSION_COOKIE = "tw_session";

export function getCredentials() {
  return {
    username: (process.env.TALKWISE_USERNAME || DEFAULT_USERNAME).trim(),
    password: process.env.TALKWISE_PASSWORD || DEFAULT_PASSWORD,
  };
}

/**
 * Key used to sign the session cookie. If TALKWISE_AUTH_SECRET is not set it is
 * derived from the credentials, so changing the password signs everyone out.
 */
export function getSessionSecret() {
  const { username, password } = getCredentials();
  return process.env.TALKWISE_AUTH_SECRET || `talkwise:${username}:${password}`;
}
