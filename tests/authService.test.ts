import { beforeEach, describe, expect, it } from "vitest";
import { getUserBySessionToken, login, logout, signup, updateProfile } from "@/server/services/authService";
import { listSessions } from "@/server/services/sessionService";
import { CANDIDATE, newSession, resetState } from "./helpers";

beforeEach(() => {
  resetState();
});

describe("authService", () => {
  it("signs up a user, hashes password, and resolves session token", () => {
    const { user, sessionToken } = signup({
      name: "Aarav Sharma",
      email: "Aarav@Example.com",
      password: "password123",
      targetRole: "fullstack",
    });

    expect(user.email).toBe("aarav@example.com");
    expect(user.targetRole).toBe("fullstack");
    expect(getUserBySessionToken(sessionToken)?.id).toBe(user.id);
  });

  it("rejects duplicate emails", () => {
    signup({ name: "Aarav", email: "aarav@example.com", password: "password123" });

    expect(() =>
      signup({ name: "Another", email: "AARAV@example.com", password: "password123" }),
    ).toThrow(/already exists/i);
  });

  it("logs in with valid credentials and rejects wrong passwords", () => {
    signup({ name: "Aarav", email: "aarav@example.com", password: "password123" });

    expect(() => login({ email: "aarav@example.com", password: "wrong" })).toThrow(/invalid/i);

    const { user, sessionToken } = login({ email: "aarav@example.com", password: "password123" });
    expect(user.name).toBe("Aarav");
    expect(getUserBySessionToken(sessionToken)?.id).toBe(user.id);

    logout(sessionToken);
    expect(getUserBySessionToken(sessionToken)).toBeNull();
  });

  it("claims anonymous interview sessions on signup", async () => {
    const created = await newSession();

    const { user } = signup({ name: "Priya", email: "priya@example.com", password: "password123" }, CANDIDATE);
    const sessions = listSessions(user.id);
    expect(sessions).toHaveLength(1);
    expect(sessions[0]?.id).toBe(created.id);
  });

  it("updates user name and target role", () => {
    const { user } = signup({ name: "Priya", email: "priya@example.com", password: "password123" });
    const updated = updateProfile(user.id, { name: "Priya Patel", targetRole: "backend" });
    expect(updated.name).toBe("Priya Patel");
    expect(updated.targetRole).toBe("backend");
  });
});
