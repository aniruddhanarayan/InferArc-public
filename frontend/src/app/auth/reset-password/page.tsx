"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: "error" | "success" } | null>(null);

  const handleReset = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (password.length < 6) {
        setMessage({ text: "Password must be at least 6 characters.", type: "error" });
        return;
      }
      if (password !== confirmPassword) {
        setMessage({ text: "Passwords do not match.", type: "error" });
        return;
      }
      setLoading(true);
      setMessage(null);
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setMessage({ text: error.message, type: "error" });
        setLoading(false);
      } else {
        setMessage({ text: "Password updated successfully. Redirecting...", type: "success" });
        setTimeout(() => router.push("/dashboard"), 2000);
      }
    },
    [password, confirmPassword, router]
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0a0f1e] px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2.5 mb-6">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="2" className="text-slate-900 dark:text-white" />
              <circle cx="16" cy="10" r="3" fill="currentColor" className="text-slate-900 dark:text-white" />
              <circle cx="10" cy="20" r="3" fill="currentColor" className="text-slate-900 dark:text-white" />
              <circle cx="22" cy="20" r="3" fill="currentColor" className="text-slate-900 dark:text-white" />
              <line x1="16" y1="13" x2="10" y2="17" stroke="currentColor" strokeWidth="1.5" className="text-slate-900 dark:text-white" />
              <line x1="16" y1="13" x2="22" y2="17" stroke="currentColor" strokeWidth="1.5" className="text-slate-900 dark:text-white" />
              <line x1="10" y1="20" x2="22" y2="20" stroke="currentColor" strokeWidth="1.5" className="text-slate-900 dark:text-white" />
            </svg>
            <span className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Inferarc
            </span>
          </Link>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
            Set a new password
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Enter your new password below.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6">
          {message && (
            <div
              className={`mb-4 p-3 rounded-md border text-sm ${
                message.type === "error"
                  ? "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300"
                  : "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
              }`}
            >
              {message.text}
            </div>
          )}

          <form onSubmit={handleReset} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                New Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className="w-full h-10 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300 dark:focus:ring-slate-600 transition-shadow"
                required
                minLength={6}
                autoComplete="new-password"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Confirm Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full h-10 px-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300 dark:focus:ring-slate-600 transition-shadow"
                required
                minLength={6}
                autoComplete="new-password"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 rounded-md text-sm font-medium bg-sky-600 dark:bg-sky-500 text-white dark:text-white hover:bg-sky-700 dark:hover:bg-sky-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-slate-400 border-t-white dark:border-slate-600 dark:border-t-slate-900 rounded-full animate-spin" />
                  Updating...
                </span>
              ) : (
                "Update Password"
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
