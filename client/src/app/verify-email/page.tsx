"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { AuthShell } from "@/components/auth-shell";
import { Alert, Button } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

const CODE_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 60;

export default function VerifyEmailPage() {
  const { verifyEmail, resendVerification, user } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    const fromQuery = new URLSearchParams(window.location.search).get("email");

    if (fromQuery) {
      setEmail(fromQuery);
    }

    inputsRef.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }

    const timer = window.setTimeout(() => setCooldown((n) => n - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const code = digits.join("");

  const setDigit = (index: number, value: string) => {
    setDigits((current) => {
      const next = [...current];
      next[index] = value;
      return next;
    });
  };

  const onChange = (index: number, event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value.replace(/\D/g, "");

    if (!raw) {
      setDigit(index, "");
      return;
    }

    // Allows pasting or typing fast into one box.
    if (raw.length > 1) {
      const chars = raw.slice(0, CODE_LENGTH - index).split("");
      setDigits((current) => {
        const next = [...current];
        chars.forEach((char, offset) => {
          next[index + offset] = char;
        });
        return next;
      });

      const focusIndex = Math.min(index + chars.length, CODE_LENGTH - 1);
      inputsRef.current[focusIndex]?.focus();
      return;
    }

    setDigit(index, raw);

    if (index < CODE_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const onKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      event.preventDefault();
      setDigit(index - 1, "");
      inputsRef.current[index - 1]?.focus();
    }

    if (event.key === "ArrowLeft" && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }

    if (event.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, CODE_LENGTH);

    if (!pasted) {
      return;
    }

    event.preventDefault();
    const next = Array(CODE_LENGTH).fill("");
    pasted.split("").forEach((char, index) => {
      next[index] = char;
    });
    setDigits(next);

    const focusIndex = Math.min(pasted.length, CODE_LENGTH - 1);
    inputsRef.current[focusIndex]?.focus();
  };

  const submit = useCallback(
    async (otp: string) => {
      if (!email) {
        setError("Enter the email address you signed up with");
        return;
      }

      setError(null);
      setNotice(null);
      setSubmitting(true);

      try {
        await verifyEmail(email, otp);
        router.push("/login?verified=1");
      } catch (caught) {
        setError(
          caught instanceof ApiError
            ? caught.message
            : "We could not verify that code. Please try again.",
        );
        setDigits(Array(CODE_LENGTH).fill(""));
        inputsRef.current[0]?.focus();
      } finally {
        setSubmitting(false);
      }
    },
    [email, verifyEmail, router],
  );

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (code.length !== CODE_LENGTH) {
      setError(`Enter the ${CODE_LENGTH}-digit code from your email`);
      return;
    }

    void submit(code);
  };

  const onResend = async () => {
    if (!email) {
      setError("Enter the email address you signed up with");
      return;
    }

    setError(null);
    setResending(true);

    try {
      await resendVerification(email);
      setNotice(
        "If an unverified account exists for this email, a new code has been sent.",
      );
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "We could not send a new code right now.",
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      title="Verify your email"
      subtitle="Enter the 6-digit code we emailed you to activate your account."
      footer={
        <>
          Wrong address?{" "}
          <Link
            href="/login"
            className="font-semibold text-teal-700 hover:text-teal-800"
          >
            Back to sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
        {error ? <Alert tone="error">{error}</Alert> : null}
        {notice ? <Alert tone="success">{notice}</Alert> : null}

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="verify-email"
            className="text-sm font-medium text-slate-700"
          >
            Email
          </label>
          <input
            id="verify-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            required
          />
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium text-slate-700">
            Verification code
          </legend>
          <div className="flex gap-2">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(element) => {
                  inputsRef.current[index] = element;
                }}
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={1}
                value={digit}
                onChange={(event) => onChange(index, event)}
                onKeyDown={(event) => onKeyDown(index, event)}
                onPaste={onPaste}
                aria-label={`Digit ${index + 1} of ${CODE_LENGTH}`}
                className="h-12 w-full rounded-lg border border-slate-300 bg-white text-center text-lg font-semibold text-slate-900 shadow-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
              />
            ))}
          </div>
        </fieldset>

        <Button
          type="submit"
          loading={submitting}
          disabled={code.length !== CODE_LENGTH}
        >
          Verify email
        </Button>

        <div className="text-center text-sm text-slate-600">
          Didn&apos;t get the code?{" "}
          <button
            type="button"
            onClick={onResend}
            disabled={resending || cooldown > 0}
            className="font-semibold text-teal-700 hover:text-teal-800 disabled:cursor-not-allowed disabled:text-slate-400"
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
          </button>
        </div>

        {user ? (
          <Alert tone="info">
            You are signed in, but your email still needs verification.
          </Alert>
        ) : null}
      </form>
    </AuthShell>
  );
}
