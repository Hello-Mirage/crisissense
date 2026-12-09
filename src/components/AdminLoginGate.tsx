"use client";

import { useState, type FormEvent } from "react";
import { LOCALE_STRINGS } from "@/lib/constants";

interface AdminLoginGateProps {
  onLogin: (operatorName: string, passcode: string) => Promise<void>;
  isAuthenticating: boolean;
  authError: string | null;
}

export function AdminLoginGate({
  onLogin,
  isAuthenticating,
  authError,
}: AdminLoginGateProps) {
  const [operatorName, setOperatorName] = useState("Control Room Admin");
  const [passcode, setPasscode] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!operatorName.trim() || !passcode) return;
    await onLogin(operatorName.trim(), passcode);
  };

  return (
    <div className="krisis-shell">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <section
          aria-labelledby="login-heading"
          className="border-2 border-[var(--ink)] bg-[var(--sheet)] p-6"
        >
          <div className="mb-4 border-b-2 border-[var(--ink)] pb-3">
            <h1 id="login-heading" className="krisis-brand">
              Krisis
            </h1>
            <p className="mt-1 text-sm text-[var(--mut)]">
              Control Room Admin Access — Emergency Triage Command Center
            </p>
          </div>

          {authError && (
            <div role="alert" className="krisis-error-banner mb-4">
              {authError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block text-sm font-bold">
              Operator Name / Callsign
              <input
                type="text"
                required
                value={operatorName}
                onChange={(e) => setOperatorName(e.target.value)}
                className="mt-1 w-full rounded border border-[var(--ink)] bg-[var(--bg)] px-3 py-2.5 text-sm font-normal"
              />
            </label>

            <label className="block text-sm font-bold">
              Admin Access Passcode
              <input
                type="password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter control-room passcode"
                className="mt-1 w-full rounded border border-[var(--ink)] bg-[var(--bg)] px-3 py-2.5 text-sm font-normal"
              />
            </label>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={
                  isAuthenticating || !operatorName.trim() || !passcode
                }
                className="krisis-btn krisis-btn-go flex-1 justify-center"
              >
                {isAuthenticating ? "Verifying..." : "Sign in"}
              </button>

              <button
                type="button"
                onClick={() => setPasscode("krisis-ops-2026")}
                className="krisis-btn"
              >
                Fill demo key
              </button>
            </div>
          </form>

          <p className="mt-4 text-xs text-[var(--mut)]">
            Demo passcode when <code>ADMIN_PASSCODE</code> is unset:{" "}
            <code>krisis-ops-2026</code>
          </p>
        </section>
      </main>

      <footer className="krisis-note" role="note">
        {LOCALE_STRINGS.en.disclaimer}
      </footer>
    </div>
  );
}
