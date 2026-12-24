"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "./AuthProvider";
import { LogoMark } from "./Logo";

export function SiteHeader() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="no-print border-b border-ink-200 bg-surface">
      <nav aria-label="Main" className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold text-ink-900">
          <LogoMark className="h-8 w-8" />
          <span>
            Abhyas <span className="text-saffron">AI</span>
          </span>
        </Link>

        <div className="flex flex-wrap items-center justify-end gap-1 text-sm">
          <Link href="/" className="rounded-md px-2.5 py-2 text-ink-600 hover:bg-ink-100 hover:text-ink-900">
            My interviews
          </Link>
          <Link
            href="/setup"
            className="rounded-md bg-brand-600 px-3 py-2 font-medium text-white hover:bg-brand-700"
          >
            New interview
          </Link>

          {!loading &&
            (user ? (
              <div className="ml-1 flex items-center gap-2 border-l border-ink-200 pl-2">
                <span className="hidden text-ink-700 sm:inline" title={user.email}>
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={signingOut}
                  className="rounded-md px-2.5 py-2 text-ink-600 hover:bg-ink-100 hover:text-ink-900 disabled:opacity-50"
                >
                  {signingOut ? "Signing out…" : "Sign out"}
                </button>
              </div>
            ) : (
              <div className="ml-1 flex items-center gap-1 border-l border-ink-200 pl-2">
                <Link
                  href="/login"
                  className="rounded-md px-2.5 py-2 text-ink-700 hover:bg-ink-100 hover:text-ink-900"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="hidden rounded-md border border-ink-300 px-2.5 py-1.5 font-medium text-ink-800 hover:bg-ink-50 sm:inline-flex"
                >
                  Sign up
                </Link>
              </div>
            ))}
        </div>
      </nav>
    </header>
  );
}
