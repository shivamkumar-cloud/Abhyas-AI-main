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
      <nav
        aria-label="Main"
        className="mx-auto flex min-h-14 max-w-5xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 sm:px-6"
      >
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold text-ink-900">
          <LogoMark className="h-8 w-8" />
          <span className="whitespace-nowrap">
            Abhyas <span className="text-saffron">AI</span>
          </span>
        </Link>

        <div className="flex flex-wrap items-center justify-end gap-1.5 text-sm">
          <Link
            href="/"
            className="hidden whitespace-nowrap rounded-md px-2.5 py-1.5 text-ink-600 hover:bg-ink-100 hover:text-ink-900 sm:inline-flex"
          >
            My interviews
          </Link>
          <Link
            href="/setup"
            className="whitespace-nowrap rounded-md bg-brand-600 px-3 py-1.5 font-medium text-white hover:bg-brand-700"
          >
            New interview
          </Link>

          {!loading &&
            (user ? (
              <div className="flex items-center gap-1.5 border-l border-ink-200 pl-2">
                <span className="hidden max-w-[10rem] truncate text-ink-700 sm:inline" title={user.email}>
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={signingOut}
                  className="whitespace-nowrap rounded-md px-2.5 py-1.5 text-ink-600 hover:bg-ink-100 hover:text-ink-900 disabled:opacity-50"
                >
                  {signingOut ? "Signing out…" : "Sign out"}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1 border-l border-ink-200 pl-2">
                <Link
                  href="/login"
                  className="whitespace-nowrap rounded-md px-2.5 py-1.5 text-ink-700 hover:bg-ink-100 hover:text-ink-900"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="hidden whitespace-nowrap rounded-md border border-ink-300 px-2.5 py-1.5 font-medium text-ink-800 hover:bg-ink-50 sm:inline-flex"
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
