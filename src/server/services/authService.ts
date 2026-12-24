import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import type Database from "better-sqlite3";
import { getDb } from "@/server/db/client";
import { conflict, notFound, unauthorized } from "@/server/http/errors";
import * as authRepo from "@/server/repositories/authRepository";
import type { LoginInput, SignupInput, UpdateProfileInput } from "@/shared/schemas";
import type { UserDTO } from "@/shared/types";

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hashHex] = stored.split(":");
  if (!salt || !hashHex) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(hashHex, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export interface AuthResult {
  user: UserDTO;
  sessionToken: string;
}

export function signup(
  input: SignupInput,
  anonymousCandidateId?: string | null,
  db: Database.Database = getDb(),
): AuthResult {
  const email = normalizeEmail(input.email);
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

  return db.transaction(() => {
    const existing = authRepo.findUserByEmail(db, email);
    if (existing) {
      throw conflict("An account with this email already exists.", "email_taken");
    }

    const user = authRepo.createUser(
      db,
      {
        id: randomUUID(),
        name: input.name.trim(),
        email,
        passwordHash: hashPassword(input.password),
        targetRole: input.targetRole ?? null,
      },
      now,
    );

    if (anonymousCandidateId) {
      authRepo.claimAnonymousSessions(db, anonymousCandidateId, user.id);
    }

    const sessionToken = authRepo.createAuthSession(db, user.id, expiresAt, now);
    return { user, sessionToken };
  })();
}

export function login(
  input: LoginInput,
  anonymousCandidateId?: string | null,
  db: Database.Database = getDb(),
): AuthResult {
  const email = normalizeEmail(input.email);
  const found = authRepo.findUserByEmail(db, email);
  if (!found || !verifyPassword(input.password, found.password_hash)) {
    throw unauthorized("Invalid email or password.", "invalid_credentials");
  }

  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

  return db.transaction(() => {
    if (anonymousCandidateId) {
      authRepo.claimAnonymousSessions(db, anonymousCandidateId, found.dto.id);
    }
    const sessionToken = authRepo.createAuthSession(db, found.dto.id, expiresAt, now);
    return { user: found.dto, sessionToken };
  })();
}

export function getUserBySessionToken(
  token: string | null | undefined,
  db: Database.Database = getDb(),
): UserDTO | null {
  if (!token) return null;
  return authRepo.findUserBySessionToken(db, token, new Date().toISOString());
}

export function logout(token: string | null | undefined, db: Database.Database = getDb()): void {
  if (!token) return;
  authRepo.deleteAuthSession(db, token);
}

export function updateProfile(
  userId: string,
  input: UpdateProfileInput,
  db: Database.Database = getDb(),
): UserDTO {
  const updated = authRepo.updateUserProfile(
    db,
    userId,
    { name: input.name.trim(), targetRole: input.targetRole ?? null },
    new Date().toISOString(),
  );
  if (!updated) throw notFound("Account");
  return updated;
}
