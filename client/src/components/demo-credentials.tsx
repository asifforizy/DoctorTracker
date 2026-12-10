"use client";

import { useState } from "react";

/** Seeded by `npm run seed` in the server package. */
export const DEMO_EMAIL = "admin@doctortracker.local";
export const DEMO_PASSWORD = "Admin@12345";

const CopyRow = ({ label, value }: { label: string; value: string }) => {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked; the value is visible to type by hand.
    }
  };

  return (
    <div className="flex items-center justify-between gap-3">
      <span className="w-16 shrink-0 text-[11px] font-medium uppercase tracking-[0.04em] text-slate-400">
        {label}
      </span>
      <code className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-slate-800">
        {value}
      </code>
      <button
        type="button"
        onClick={() => void onCopy()}
        className="shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
};

/**
 * Tester credentials shown under the sign-in form.
 *
 * This is a demo affordance: delete `<DemoCredentials />` from the login page
 * (or set `NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS=false`) before going public.
 */
export const DemoCredentials = ({
  onUse,
}: {
  onUse: (email: string, password: string) => void;
}) => (
  <div className="mt-6">
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3.5 text-left">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-[12px] font-semibold text-slate-700">
          Demo login for testing
        </p>
        <button
          type="button"
          onClick={() => onUse(DEMO_EMAIL, DEMO_PASSWORD)}
          className="rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-300 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          Use these
        </button>
      </div>

      <div className="flex flex-col gap-1">
        <CopyRow label="Email" value={DEMO_EMAIL} />
        <CopyRow label="Password" value={DEMO_PASSWORD} />
      </div>

      <p className="mt-2 text-left text-[11px] leading-4 text-slate-400">
        Full admin access. “Use these” fills the form above.
      </p>
    </div>
  </div>
);
