import Link from "next/link";
import type { ReactNode } from "react";

interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export const AuthShell = ({
  title,
  subtitle,
  children,
  footer,
}: AuthShellProps) => (
  <main className="flex min-h-dvh flex-col items-center justify-center bg-gradient-to-b from-slate-50 via-white to-teal-50/50 px-4 py-10">
    <div className="w-full max-w-md">
      <Link
        href="/"
        className="mb-6 flex items-center justify-center gap-2 text-slate-900"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-base font-bold text-white">
          D
        </span>
        <span className="text-lg font-semibold tracking-tight">
          Doctor Tracker
        </span>
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
        ) : null}
        <div className="mt-6">{children}</div>
      </div>

      {footer ? (
        <div className="mt-5 text-center text-sm text-slate-600">{footer}</div>
      ) : null}
    </div>
  </main>
);
