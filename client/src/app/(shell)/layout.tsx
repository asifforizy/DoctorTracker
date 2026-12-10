import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/kit/app-shell";
import { Spinner } from "@/components/ui";

/* The shell reads the session and the current path on the client. */
export const instant = false;

/**
 * Chrome for every signed-in management page. Auth pages sit outside this
 * group so they keep their own centred layout.
 */
export default function ShellLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-app">
          <Spinner className="h-6 w-6 text-accent" />
        </div>
      }
    >
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
