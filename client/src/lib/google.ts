const SCRIPT_ID = "google-identity-services";
// `hl=en` pins the rendered button text to English regardless of browser locale.
const SCRIPT_SRC = "https://accounts.google.com/gsi/client?hl=en";

let loader: Promise<void> | null = null;

/**
 * Loads Google Identity Services once and resolves when `google.accounts.id`
 * is available. Safe to call from several components at the same time.
 */
export const loadGoogleIdentity = (): Promise<void> => {
  if (typeof window === "undefined") {
    return Promise.reject(
      new Error("Google sign-in can only be loaded in the browser"),
    );
  }

  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }

  if (loader) {
    return loader;
  }

  loader = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(
      SCRIPT_ID,
    ) as HTMLScriptElement | null;

    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("Could not load Google sign-in")),
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Google sign-in"));
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    // Allow a retry on the next render instead of caching the failure.
    loader = null;
    throw error;
  });

  return loader;
};

export const googleClientId = (): string | undefined =>
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
