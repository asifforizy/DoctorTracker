"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { googleClientId, loadGoogleIdentity } from "@/lib/google";

interface GoogleSignInButtonProps {
  /** Called with the Google ID token to exchange for a session. */
  onCredential: (idToken: string) => void | Promise<void>;
  onError?: (message: string) => void;
  disabled?: boolean;
  /** Google text variant for the rendered button. */
  text?: "signin_with" | "signup_with" | "continue_with";
}

export const GoogleSignInButton = ({
  onCredential,
  onError,
  disabled = false,
  text = "continue_with",
}: GoogleSignInButtonProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">(
    "loading",
  );

  const clientId = googleClientId();

  // Keep the latest handler in a ref so the GIS callback never goes stale.
  const credentialHandler = useRef(onCredential);
  credentialHandler.current = onCredential;

  const errorHandler = useRef(onError);
  errorHandler.current = onError;

  const handleCredential = useCallback(
    (response: GoogleCredentialResponse) => {
      if (!response.credential) {
        errorHandler.current?.("Google did not return a sign-in token");
        return;
      }

      void credentialHandler.current(response.credential);
    },
    [],
  );

  useEffect(() => {
    if (!clientId) {
      setStatus("unavailable");
      return;
    }

    let active = true;

    loadGoogleIdentity()
      .then(() => {
        if (!active) {
          return;
        }

        const googleId = window.google?.accounts.id;

        if (!googleId || !containerRef.current) {
          setStatus("unavailable");
          return;
        }

        googleId.initialize({
          client_id: clientId,
          callback: handleCredential,
          cancel_on_tap_outside: true,
        });

        // renderButton needs a pixel width; match the container.
        const width = containerRef.current.clientWidth || 320;

        containerRef.current.replaceChildren();

        googleId.renderButton(containerRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text,
          shape: "rectangular",
          logo_alignment: "left",
          width: Math.min(Math.max(width, 240), 400),
        });

        setStatus("ready");
      })
      .catch(() => {
        if (active) {
          setStatus("unavailable");
          errorHandler.current?.("Could not load Google sign-in");
        }
      });

    return () => {
      active = false;
    };
  }, [clientId, handleCredential, text]);

  if (status === "unavailable") {
    return (
      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-center text-xs text-amber-800">
        Google sign-in is not configured. Set{" "}
        <code className="font-mono">NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> in the
        client environment to enable it.
      </p>
    );
  }

  return (
    <div className="flex min-h-11 w-full flex-col items-center">
      {status === "loading" ? (
        <div className="flex h-11 w-full items-center justify-center rounded-lg border border-slate-200 text-xs text-slate-500">
          Loading Google sign-in…
        </div>
      ) : null}

      <div
        ref={containerRef}
        aria-hidden={disabled}
        className={
          disabled
            ? "pointer-events-none flex w-full justify-center opacity-60"
            : "flex w-full justify-center"
        }
      />
    </div>
  );
};
