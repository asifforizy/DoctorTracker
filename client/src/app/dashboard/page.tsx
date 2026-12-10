"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert, Button, Spinner } from "@/components/ui";
import { useAuth } from "@/lib/auth-context";

const StatCard = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
      {label}
    </p>
    <p className="mt-1.5 text-2xl font-semibold text-slate-900">{value}</p>
  </div>
);

export default function DashboardPage() {
  const { user, loading, isAdmin, logout } = useAuth();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <main className="flex min-h-dvh items-center justify-center">
        <Spinner className="h-6 w-6 text-teal-700" />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-dvh items-center justify-center">
        <Spinner className="h-6 w-6 text-teal-700" />
      </main>
    );
  }

  const onSignOut = async () => {
    setSigningOut(true);

    try {
      await logout();
      router.replace("/login");
    } finally {
      setSigningOut(false);
    }
  };

  const initials = user.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="min-h-dvh bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-sm font-bold text-white">
              D
            </span>
            <span className="text-base font-semibold tracking-tight text-slate-900">
              Doctor Tracker
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight text-slate-900">
                {user.name}
              </p>
              <p className="text-xs leading-tight text-slate-500">{user.email}</p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-100 text-sm font-semibold text-teal-800">
              {initials || "U"}
            </span>
            <Button
              variant="secondary"
              fullWidth={false}
              loading={signingOut}
              onClick={onSignOut}
            >
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        {isAdmin ? (
          <>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Admin dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Signed in as an administrator. You can manage the practice from
              here.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <StatCard label="Appointments today" value="—" />
              <StatCard label="Registered doctors" value="—" />
              <StatCard label="Pending requests" value="—" />
            </div>

            <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-900">
                Your account
              </h2>
              <dl className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
                <div className="flex justify-between gap-4 border-b border-slate-100 py-1.5 sm:border-0">
                  <dt className="text-slate-500">Name</dt>
                  <dd className="font-medium text-slate-900">{user.name}</dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-slate-100 py-1.5 sm:border-0">
                  <dt className="text-slate-500">Email</dt>
                  <dd className="font-medium text-slate-900">{user.email}</dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-slate-100 py-1.5 sm:border-0">
                  <dt className="text-slate-500">Role</dt>
                  <dd className="font-medium capitalize text-slate-900">
                    {user.role}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1.5">
                  <dt className="text-slate-500">Email verified</dt>
                  <dd className="font-medium text-slate-900">
                    {user.isEmailVerified ? "Yes" : "No"}
                  </dd>
                </div>
              </dl>
            </section>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Hello, {user.name}
            </h1>

            <div className="mt-6">
              <Alert tone="info">
                There is nothing to show here yet. An administrator can give you
                access to appointments once your account is set up.
              </Alert>
            </div>

            <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-900">
                Your account
              </h2>
              <dl className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
                <div className="flex justify-between gap-4 border-b border-slate-100 py-1.5 sm:border-0">
                  <dt className="text-slate-500">Email</dt>
                  <dd className="font-medium text-slate-900">{user.email}</dd>
                </div>
                <div className="flex justify-between gap-4 py-1.5">
                  <dt className="text-slate-500">Role</dt>
                  <dd className="font-medium capitalize text-slate-900">
                    {user.role}
                  </dd>
                </div>
              </dl>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
