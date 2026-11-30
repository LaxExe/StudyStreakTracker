"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ArrowRight, Check } from "lucide-react";

function LoginForm() {
  const searchParams = useSearchParams();
  const initialMode =
    searchParams.get("mode") === "signup" ? "signup" : "signin";

  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { user, loading, isFirebaseLive, signIn, signUp, signInWithGoogle } =
    useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.replace("/dashboard");
    }
  }, [user, loading, router]);

  const rules = {
    hasLength: password.length >= 8,
    hasNumber: /\d/.test(password),
    hasLetter: /[a-zA-Z]/.test(password),
    hasMatch: password.length > 0 && password === confirmPassword,
  };

  const strengthScore =
    (rules.hasLength ? 1 : 0) +
    (rules.hasNumber && rules.hasLetter ? 1 : 0) +
    (rules.hasMatch ? 1 : 0);

  const isSignupValid =
    username.trim().length >= 2 &&
    email.trim().length > 0 &&
    rules.hasLength &&
    rules.hasNumber &&
    rules.hasLetter &&
    rules.hasMatch;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "signup") {
        await signUp(email.trim(), password, username.trim());
      } else {
        await signIn(email.trim(), password);
      }
      router.replace("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Authentication failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center py-10 animate-scaleIn">
      <div className="w-full max-w-sm bg-white border border-[#d8dee4] rounded-[6px] shadow-subtle overflow-hidden">
        {/* Segmented Mode Header */}
        <div className="p-1.5 bg-[#f6f8fa] border-b border-[#d8dee4] grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => {
              setMode("signin");
              setError(null);
            }}
            className={`py-1.5 text-xs font-medium rounded-[4px] transition-all cursor-pointer ${
              mode === "signin"
                ? "bg-white text-[#171717] border border-[#d8dee4] shadow-2xs"
                : "text-[#525252] hover:text-[#171717] border border-transparent"
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            className={`py-1.5 text-xs font-medium rounded-[4px] transition-all cursor-pointer ${
              mode === "signup"
                ? "bg-white text-[#171717] border border-[#d8dee4] shadow-2xs"
                : "text-[#525252] hover:text-[#171717] border border-transparent"
            }`}
          >
            Create account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          {mode === "signup" && (
            <div>
              <label className="block text-[11px] font-medium text-[#171717] mb-1">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="laxexe"
                required
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#fafafa] border border-[#d8dee4] rounded-[6px] focus:outline-none focus:bg-white focus:border-[#171717] transition-colors"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-medium text-[#171717] mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              required
              className="w-full px-2.5 py-1.5 text-xs bg-[#fafafa] border border-[#d8dee4] rounded-[6px] focus:outline-none focus:bg-white focus:border-[#171717] transition-colors"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#171717] mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full px-2.5 py-1.5 text-xs bg-[#fafafa] border border-[#d8dee4] rounded-[6px] focus:outline-none focus:bg-white focus:border-[#171717] transition-colors"
            />
          </div>

          {mode === "signup" && (
            <>
              <div className="grid grid-cols-3 gap-1">
                <div
                  className={`h-1 rounded-[2px] transition-colors ${
                    strengthScore >= 1
                      ? strengthScore === 1
                        ? "bg-[#d97706]"
                        : "bg-[#2da44e]"
                      : "bg-[#ebebeb]"
                  }`}
                />
                <div
                  className={`h-1 rounded-[2px] transition-colors ${
                    strengthScore >= 2 ? "bg-[#2da44e]" : "bg-[#ebebeb]"
                  }`}
                />
                <div
                  className={`h-1 rounded-[2px] transition-colors ${
                    strengthScore >= 3 ? "bg-[#2da44e]" : "bg-[#ebebeb]"
                  }`}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#171717] mb-1">
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full px-2.5 py-1.5 text-xs bg-[#fafafa] border border-[#d8dee4] rounded-[6px] focus:outline-none focus:bg-white focus:border-[#171717] transition-colors"
                />
              </div>

              <div className="pt-1.5 space-y-1 border-t border-[#ebebeb]">
                <div className="flex items-center gap-1.5 text-[10px] font-mono">
                  <span
                    className={`w-3.5 h-3.5 rounded-[3px] flex items-center justify-center ${
                      rules.hasLength
                        ? "bg-[#dafbe1] text-[#1f883d]"
                        : "bg-[#f6f8fa] text-[#a8a8a8]"
                    }`}
                  >
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                  <span
                    className={
                      rules.hasLength ? "text-[#171717]" : "text-[#a8a8a8]"
                    }
                  >
                    8+ characters
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-[10px] font-mono">
                  <span
                    className={`w-3.5 h-3.5 rounded-[3px] flex items-center justify-center ${
                      rules.hasNumber && rules.hasLetter
                        ? "bg-[#dafbe1] text-[#1f883d]"
                        : "bg-[#f6f8fa] text-[#a8a8a8]"
                    }`}
                  >
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                  <span
                    className={
                      rules.hasNumber && rules.hasLetter
                        ? "text-[#171717]"
                        : "text-[#a8a8a8]"
                    }
                  >
                    Letters and numbers
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-[10px] font-mono">
                  <span
                    className={`w-3.5 h-3.5 rounded-[3px] flex items-center justify-center ${
                      rules.hasMatch
                        ? "bg-[#dafbe1] text-[#1f883d]"
                        : "bg-[#f6f8fa] text-[#a8a8a8]"
                    }`}
                  >
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                  <span
                    className={
                      rules.hasMatch ? "text-[#171717]" : "text-[#a8a8a8]"
                    }
                  >
                    Passwords match
                  </span>
                </div>
              </div>
            </>
          )}

          {error && (
            <div className="p-2 rounded-[4px] bg-[#ffebe9] border border-[#ff8182]/40 text-[11px] text-[#cf222e] font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || (mode === "signup" && !isSignupValid)}
            className="w-full flex items-center justify-center gap-2 py-2 text-xs font-medium text-white bg-[#2da44e] hover:bg-[#1f883d] border border-[#1b7f37] rounded-[6px] transition-all shadow-2xs active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <span>
              {submitting
                ? "Please wait..."
                : mode === "signup"
                ? "Create account"
                : "Sign in"}
            </span>
            {!submitting && <ArrowRight className="w-3.5 h-3.5" />}
          </button>

          {isFirebaseLive && (
            <>
              <div className="relative py-1 flex items-center">
                <div className="flex-1 border-t border-[#ebebeb]" />
                <span className="px-2 text-[10px] font-mono text-[#737373]">
                  or
                </span>
                <div className="flex-1 border-t border-[#ebebeb]" />
              </div>

              <button
                type="button"
                onClick={handleGoogle}
                disabled={submitting}
                className="w-full py-2 text-xs font-medium text-[#171717] bg-[#f6f8fa] hover:bg-[#eef1f4] border border-[#d8dee4] rounded-[6px] transition-all active:scale-95 cursor-pointer"
              >
                Continue with Google
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center text-xs font-mono text-[#737373]">
          Loading...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
