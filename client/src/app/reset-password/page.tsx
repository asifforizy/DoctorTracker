"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AuthShell } from "@/components/auth-shell";
import { Alert, Button, Field } from "@/components/ui";
import { ApiError, authApi } from "@/lib/api";

export default function ResetPasswordPage() {
  const router = useRouter();

  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fromQuery = new URLSearchParams(window.location.search).get("token");
    setToken(fromQuery ?? "");
  }, []);

  const passwordMismatch =
    confirmPassword.length > 0 && confirmPassword !== password
      ? "Passwords do not match"
      : undefined;

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token) {
      setError("This reset link is invalid. Request a new one.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      await authApi.resetPassword({ token, password });
      setDone(true);
      window.setTimeout(() => router.replace("/login"), 2500);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "We could not reset your password. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Set a new password for your account."
      footer={
        <>
          <Link
            href="/login"
            className="font-semibold text-teal-700 hover:text-teal-800"
          >
            Back to sign in
          </Link>
        </>
      }
    >
      {done ? (
        <div className="flex flex-col gap-4">
          <Alert tone="success">
            Password updated. Taking you to the sign-in page…
          </Alert>
          <Link
            href="/login"
            className="inline-flex w-full items-center justify-center rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
          >
            Sign in now
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          {error ? <Alert tone="error">{error}</Alert> : null}
          {!token ? (
            <Alert tone="error">
              This page needs a reset link from your email. Request a new one
              from the{" "}
              <Link href="/forgot-password" className="font-semibold underline">
                forgot password
              </Link>{" "}
              page.
            </Alert>
          ) : null}

          <Field
            label="New password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            hint="At least 8 characters, with a letter and a number."
            required
          />

          <Field
            label="Confirm new password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            error={passwordMismatch}
            required
          />

          <Button type="submit" loading={submitting} disabled={!token}>
            Reset password
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
