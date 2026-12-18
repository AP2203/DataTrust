"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, Mail, Lock, ArrowRight, Loader2 } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const isLogin = mode === "login";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password.length < 8 && !isLogin) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (!isLogin && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!isLogin && !acceptedTerms) {
      setError("Please accept the Terms and Conditions.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/auth/${isLogin ? "login" : "register"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), password }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Something went wrong. Please try again."
        );
      }

      if (isLogin) {
        localStorage.setItem("datatrust_token", data.access_token);
        router.push("/dashboard");
      } else {
        setSuccess("Account created successfully. You can now log in.");
        setPassword("");
        setConfirmPassword("");
        setAcceptedTerms(false);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-white via-[#F0F9FF] to-[#E0F2FE] px-5 py-12">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-9 flex items-center justify-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0284C7] to-[#082F49] text-white shadow-lg">
            <ShieldCheck size={27} />
          </span>
          <span className="text-2xl font-extrabold tracking-tight text-[#082F49]">
            DataTrust<span className="text-[#0284C7]">.</span>
          </span>
        </Link>

        <div className="rounded-3xl border border-sky-100 bg-white p-8 shadow-xl shadow-sky-900/5 sm:p-10">
          <div className="mb-8">
            <p className="mb-2 text-sm font-bold uppercase tracking-widest text-[#0284C7]">
              {isLogin ? "Welcome back" : "Get started"}
            </p>
            <h1 className="text-3xl font-extrabold text-[#082F49]">
              {isLogin ? "Sign in to DataTrust" : "Create your account"}
            </h1>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              {isLogin
                ? "Access your workspace and manage your data quality."
                : "Start building confidence in every dataset."}
            </p>
          </div>

          {error && (
            <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {success && (
            <p role="status" className="mb-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {success}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-semibold text-[#082F49]">
                Email address
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 transition focus-within:border-[#0284C7] focus-within:ring-4 focus-within:ring-sky-100">
                <Mail size={18} className="text-slate-400" />
                <input
                  id="email"
		  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-transparent py-3.5 text-sm text-slate-800 outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-semibold text-[#082F49]">
                Password
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 transition focus-within:border-[#0284C7] focus-within:ring-4 focus-within:ring-sky-100">
                <Lock size={18} className="text-slate-400" />
                <input
                  id="password"
                  type="password"
                  required
                  minLength={isLogin ? undefined : 8}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isLogin ? "Enter your password" : "At least 8 characters"}
                  className="w-full bg-transparent py-3.5 text-sm text-slate-800 outline-none"
                />
              </div>
            </div>

            {!isLogin && (
              <>
                <div>
                  <label htmlFor="confirmPassword" className="mb-2 block text-sm font-semibold text-[#082F49]">
                    Confirm password
                  </label>
                  <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 focus-within:border-[#0284C7] focus-within:ring-4 focus-within:ring-sky-100">
                    <Lock size={18} className="text-slate-400" />
                    <input
                      id="confirmPassword"
                      type="password"
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className="w-full bg-transparent py-3.5 text-sm text-slate-800 outline-none"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-3 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    required
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#0284C7]"
                  />
                  <span>
                    I agree to the <Link href="/terms" className="font-semibold text-[#0284C7] hover:underline">Terms and Conditions</Link> and <Link href="/privacy" className="font-semibold text-[#0284C7] hover:underline">Privacy Policy</Link>.
                  </span>
                </label>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#082F49] py-4 font-semibold text-white shadow-lg shadow-sky-900/15 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <><Loader2 size={19} className="animate-spin" /> Please wait...</>
              ) : (
                <>{isLogin ? "Sign in" : "Create account"} <ArrowRight size={18} /></>
              )}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-slate-500">
            {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
            <Link
              href={isLogin ? "/register" : "/login"}
              className="font-bold text-[#0284C7] hover:text-[#082F49]"
            >
              {isLogin ? "Create account" : "Sign in"}
            </Link>
          </p>
        </div>

        <div className="mt-6 text-center">
          <Link href="/" className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#0284C7] shadow-sm transition hover:bg-sky-50">
            ← Back to Home
          </Link>
        </div>

        <p className="mt-7 text-center text-xs text-slate-400">
          © 2026 DataTrust. Built for trustworthy data.
        </p>
      </div>
    </main>
  );
}
