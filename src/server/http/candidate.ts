import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { getUserBySessionToken } from "@/server/services/authService";
import type { UserDTO } from "@/shared/types";

/**
 * Candidate identity: authenticated user when signed in, or an anonymous
 * httpOnly cookie for guests so they can still try an interview seamlessly.
 * When a guest signs up or logs in, any anonymous sessions are claimed by
 * their account.
 */

const ANON_COOKIE = "abhyas_candidate";
const AUTH_COOKIE = "abhyas_session";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;
const THIRTY_DAYS_SECONDS = 60 * 60 * 24 * 30;
const uuidSchema = z.uuid();

export async function getAnonymousCandidateId(): Promise<string | null> {
  const value = (await cookies()).get(ANON_COOKIE)?.value;
  return uuidSchema.safeParse(value).success ? (value as string) : null;
}

export async function getAuthSessionToken(): Promise<string | null> {
  const value = (await cookies()).get(AUTH_COOKIE)?.value;
  return uuidSchema.safeParse(value).success ? (value as string) : null;
}

export async function getAuthenticatedUser(): Promise<UserDTO | null> {
  const token = await getAuthSessionToken();
  return getUserBySessionToken(token);
}

export async function setAuthCookie(token: string): Promise<void> {
  (await cookies()).set(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS_SECONDS,
  });
}

export async function clearAuthCookie(): Promise<void> {
  (await cookies()).delete(AUTH_COOKIE);
}

/** The current candidate id (authenticated user id or anonymous cookie), or null. */
export async function getCandidateId(): Promise<string | null> {
  const user = await getAuthenticatedUser();
  if (user) return user.id;
  return getAnonymousCandidateId();
}

/** Returns the candidate id, issuing an anonymous cookie on first guest use. */
export async function ensureCandidateId(): Promise<string> {
  const existing = await getCandidateId();
  if (existing) return existing;

  const id = randomUUID();
  (await cookies()).set(ANON_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ONE_YEAR_SECONDS,
  });
  return id;
}
