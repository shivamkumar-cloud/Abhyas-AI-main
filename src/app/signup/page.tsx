"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/client/api";
import { useAuth } from "@/components/AuthProvider";
import { Alert, Button, Card } from "@/components/ui";
import type { RoleDTO } from "@/shared/types";

export default function SignupPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [targetRole, setTargetRole] = useState<string>("");
  const [roles, setRoles] = useState<RoleDTO[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void api
      .getCatalog()
      .then((catalog) => setRoles(catalog.roles))
      .catch(() => {});
  }, []);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const user = await api.signup({
        name,
        email,
        password,
        targetRole: targetRole || null,
      });
      setUser(user);
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account.");
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Create an account</h1>
      <p className="mt-1 text-ink-600">
        Save your mock interviews, transcripts, and evaluation reports to your personal profile.
      </p>

      <Card className="mt-6">
        <form onSubmit={onSubmit} className="space-y-4">
          {error && <Alert tone="error" title="Could not sign up">{error}</Alert>}

          <div>
            <label htmlFor="signup-name" className="block text-sm font-medium text-ink-800">
              Full name
            </label>
            <input
              id="signup-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-ink-300 bg-surface px-3 py-2 text-sm text-ink-900 focus:border-brand-600 focus:outline-none"
              placeholder="Aarav Sharma"
            />
          </div>

          <div>
            <label htmlFor="signup-email" className="block text-sm font-medium text-ink-800">
              Email
            </label>
            <input
              id="signup-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-ink-300 bg-surface px-3 py-2 text-sm text-ink-900 focus:border-brand-600 focus:outline-none"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label htmlFor="signup-password" className="block text-sm font-medium text-ink-800">
              Password
            </label>
            <input
              id="signup-password"
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-ink-300 bg-surface px-3 py-2 text-sm text-ink-900 focus:border-brand-600 focus:outline-none"
              placeholder="At least 8 characters"
            />
          </div>

          {roles.length > 0 && (
            <div>
              <label htmlFor="signup-role" className="block text-sm font-medium text-ink-800">
                Target role <span className="font-normal text-ink-500">(optional — personalizes setup)</span>
              </label>
              <select
                id="signup-role"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-ink-300 bg-surface px-3 py-2 text-sm text-ink-900 focus:border-brand-600 focus:outline-none"
              >
                <option value="">Choose later</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <Button type="submit" variant="primary" loading={submitting} className="w-full">
            Create account
          </Button>
        </form>
      </Card>

      <p className="mt-4 text-center text-sm text-ink-600">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-brand-700 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
