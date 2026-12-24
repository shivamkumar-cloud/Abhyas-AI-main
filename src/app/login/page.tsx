"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/client/api";
import { useAuth } from "@/components/AuthProvider";
import { Alert, Button, Card } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const user = await api.login({ email, password });
      setUser(user);
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Sign in</h1>
      <p className="mt-1 text-ink-600">
        Access your saved interviews and personalized role preferences from any browser.
      </p>

      <Card className="mt-6">
        <form onSubmit={onSubmit} className="space-y-4">
          {error && <Alert tone="error" title="Sign in failed">{error}</Alert>}

          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-ink-800">
              Email
            </label>
            <input
              id="login-email"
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
            <label htmlFor="login-password" className="block text-sm font-medium text-ink-800">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-ink-300 bg-surface px-3 py-2 text-sm text-ink-900 focus:border-brand-600 focus:outline-none"
              placeholder="Your password"
            />
          </div>

          <Button type="submit" variant="primary" loading={submitting} className="w-full">
            Sign in
          </Button>
        </form>
      </Card>

      <p className="mt-4 text-center text-sm text-ink-600">
        New to Abhyas AI?{" "}
        <Link href="/signup" className="font-medium text-brand-700 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
