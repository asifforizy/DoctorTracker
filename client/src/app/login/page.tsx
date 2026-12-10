"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth-shell";
import { DemoCredentials } from "@/components/demo-credentials";
import { GoogleSignInButton } from "@/components/google-sign-in";
import { Alert, Button, Field, PasswordField, cn } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { isGoogleConfigured } from "@/lib/google";
import { useAuth } from "@/lib/auth-context";

/* Set NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS=false to hide the tester panel. */
const SHOW_DEMO = process.env.NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS !== "false";

/* Without a client id the button would never render, so drop the divider too. */
const SHOW_GOOGLE = isGoogleConfigured();

export default function LoginPage() {
  const { login, loginWithGoogle, user, loading } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("verified") === "1") {
      setNotice("Email verified. Sign in with your new account.");
    }
  }, []);

  useEffect(() => {
    if (!loading && user) {
      router.replace("/dashboard");
    }
  }, [loading, user, router]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(email, password);
      router.replace("/dashboard");
    } catch (caught) {
      if (caught instanceof ApiError) {
        if (caught.code === "EMAIL_NOT_VERIFIED") {
          router.push(`/verify-email?email=${encodeURIComponent(email)}`);
          return;
        }

        setError(caught.message);
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const onGoogleCredential = useCallback(
    async (idToken: string) => {
      setError(null);
      setNotice(null);
      setGoogleBusy(true);

      try {
        const signedIn = await loginWithGoogle(idToken);

        if (!signedIn.isEmailVerified) {
          router.push(`/verify-email?email=${encodeURIComponent(signedIn.email)}`);
          return;
        }

        router.replace("/dashboard");
      } catch (caught) {
        setError(
          caught instanceof ApiError
            ? caught.message
            : "Google sign-in failed. Please try again.",
        );
      } finally {
        setGoogleBusy(false);
      }
    },
    [loginWithGoogle, router],
  );

  const busy = submitting || googleBusy;

  return (
    <AuthShell
      title="Sign in"
      subtitle="Welcome back. Enter your email and password."
      footer={
        <>
          <p>
            New here?{" "}
            <Link
              href="/register"
              className="font-semibold text-teal-700 hover:text-teal-800"
            >
              Create an account
            </Link>
          </p>

          {SHOW_DEMO ? (
            <DemoCredentials
              onUse={(demoEmail, demoPassword) => {
                setEmail(demoEmail);
                setPassword(demoPassword);
                setError(null);
              }}
            />
          ) : null}
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {notice ? <Alert tone="success">{notice}</Alert> : null}
        {error ? <Alert tone="error">{error}</Alert> : null}

        <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <Field
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <PasswordField
            label="Password"
            name="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-teal-700 hover:text-teal-800"
            >
              Forgot password?
            </Link>
          </div>

          <Button
            type="submit"
            loading={submitting}
            disabled={googleBusy}
            className={cn(googleBusy && "opacity-70")}
          >
            Sign in
          </Button>
        </form>

        {SHOW_GOOGLE ? (
          <>
            <div className="flex items-center gap-3">
              <span className="h-px flex-1 bg-slate-200" />
              <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                or
              </span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <GoogleSignInButton
              onCredential={onGoogleCredential}
              onError={setError}
              disabled={busy}
            />
          </>
        ) : null}
      </div>
    </AuthShell>
  );
}
