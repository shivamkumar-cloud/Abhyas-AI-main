import { randomUUID } from "node:crypto";
import type Database from "better-sqlite3";
import type { UserDTO } from "@/shared/types";

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  target_role: string | null;
  created_at: string;
  updated_at: string;
}

const toUserDTO = (row: UserRow): UserDTO => ({
  id: row.id,
  name: row.name,
  email: row.email,
  targetRole: row.target_role,
  createdAt: row.created_at,
});

export function findUserByEmail(db: Database.Database, email: string): (UserRow & { dto: UserDTO }) | null {
  const row = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as UserRow | undefined;
  return row ? { ...row, dto: toUserDTO(row) } : null;
}

export function findUserById(db: Database.Database, id: string): UserDTO | null {
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
  return row ? toUserDTO(row) : null;
}

export function createUser(
  db: Database.Database,
  input: { id: string; name: string; email: string; passwordHash: string; targetRole: string | null },
  now: string,
): UserDTO {
  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, target_role, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(input.id, input.name, input.email, input.passwordHash, input.targetRole, now, now);

  return {
    id: input.id,
    name: input.name,
    email: input.email,
    targetRole: input.targetRole,
    createdAt: now,
  };
}

export function updateUserProfile(
  db: Database.Database,
  userId: string,
  input: { name: string; targetRole: string | null },
  now: string,
): UserDTO | null {
  const result = db
    .prepare("UPDATE users SET name = ?, target_role = ?, updated_at = ? WHERE id = ?")
    .run(input.name, input.targetRole, now, userId);
  if (result.changes === 0) return null;
  return findUserById(db, userId);
}

export function createAuthSession(
  db: Database.Database,
  userId: string,
  expiresAt: string,
  now: string,
): string {
  const token = randomUUID();
  db.prepare(
    `INSERT INTO auth_sessions (id, user_id, expires_at, created_at)
     VALUES (?, ?, ?, ?)`,
  ).run(token, userId, expiresAt, now);
  return token;
}

export function findUserBySessionToken(db: Database.Database, token: string, now: string): UserDTO | null {
  const row = db
    .prepare(
      `SELECT u.* FROM auth_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = ? AND s.expires_at > ?`,
    )
    .get(token, now) as UserRow | undefined;
  return row ? toUserDTO(row) : null;
}

export function deleteAuthSession(db: Database.Database, token: string): void {
  db.prepare("DELETE FROM auth_sessions WHERE id = ?").run(token);
}

/**
 * Transfers any anonymous sessions created before login/signup to the user's
 * account so no practice history is lost when signing in.
 */
export function claimAnonymousSessions(
  db: Database.Database,
  anonymousCandidateId: string,
  userId: string,
): number {
  if (!anonymousCandidateId || anonymousCandidateId === userId) return 0;
  const result = db
    .prepare("UPDATE interview_sessions SET candidate_id = ? WHERE candidate_id = ?")
    .run(userId, anonymousCandidateId);
  return result.changes;
}
