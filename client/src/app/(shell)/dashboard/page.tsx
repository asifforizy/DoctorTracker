"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  CalendarIcon,
  ChevronRightIcon,
  GridIcon,
  StethoscopeIcon,
  UsersIcon,
} from "@/components/icons";
import { EmptyState, SkeletonList } from "@/components/kit/empty-state";
import { PageHeader } from "@/components/kit/page-header";
import { StatCard } from "@/components/stat-card";
import { Alert, Spinner, cn } from "@/components/ui";
import { analyticsApi, ApiError, type AnalyticsOverview } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

/* Charts stay out of the first bundle and out of server rendering. */
const chartLoading = () => (
  <div className="h-56 animate-pulse rounded-lg bg-slate-50" />
);

const ChartCard = dynamic(
  () => import("@/components/charts").then((module) => module.ChartCard),
  { loading: chartLoading },
);
const RegistrationAreaChart = dynamic(
  () =>
    import("@/components/charts").then(
      (module) => module.RegistrationAreaChart,
    ),
  { loading: chartLoading },
);
const DonutChart = dynamic(
  () => import("@/components/charts").then((module) => module.DonutChart),
  { loading: chartLoading },
);
const LoadBarChart = dynamic(
  () => import("@/components/charts").then((module) => module.LoadBarChart),
  { loading: chartLoading },
);
const ColumnChart = dynamic(
  () => import("@/components/charts").then((module) => module.ColumnChart),
  { loading: chartLoading },
);

const RANGES = [
  { value: 7, label: "7d" },
  { value: 14, label: "14d" },
  { value: 30, label: "30d" },
] as const;

const conditionLabel = (value?: string): string => {
  if (!value) {
    return "General";
  }

  return value.charAt(0).toUpperCase() + value.slice(1);
};

const shortDate = (iso: string): string => {
  const date = new Date(`${iso}T00:00:00Z`);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
};

const relativeDate = (iso: string): string => {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86_400_000);

  if (days <= 0) {
    return "Today";
  }

  if (days === 1) {
    return "Yesterday";
  }

  if (days < 30) {
    return `${days} days ago`;
  }

  const months = Math.floor(days / 30);

  return months <= 1 ? "1 month ago" : `${months} months ago`;
};

export default function DashboardPage() {
  const { user, loading, isAdmin } = useAuth();
  const router = useRouter();

  const [range, setRange] = useState<number>(14);
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const ready = !loading && Boolean(user) && isAdmin;
  const requestId = useRef(0);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  const load = useCallback(async () => {
    if (!ready) {
      return;
    }

    const current = ++requestId.current;
    setRefreshing(true);
    setError(null);

    try {
      const result = await analyticsApi.overview({ days: range, top: 6 });

      if (current === requestId.current) {
        setData(result);
      }
    } catch (caught) {
      if (current !== requestId.current) {
        return;
      }

      setError(
        caught instanceof ApiError
          ? caught.message
          : "Could not load analytics. Please try again.",
      );
    } finally {
      if (current === requestId.current) {
        setRefreshing(false);
      }
    }
  }, [ready, range]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner className="h-6 w-6 text-accent" />
      </div>
    );
  }

  // Non-admin users get a quiet placeholder instead of the analytics view.
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-line bg-surface p-6 text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-50 text-muted ring-1 ring-inset ring-line">
          <UsersIcon className="h-5 w-5" />
        </span>
        <h1 className="mt-4 text-lg font-semibold text-ink">
          Hello, {user.name}
        </h1>
        <p className="mt-1 text-[13px] leading-5 text-muted">
          There is nothing to show here yet. An administrator can give you
          access once your account is set up.
        </p>
        <p className="mt-3 text-[12.5px] text-faint">{user.email}</p>
      </div>
    );
  }

  const totals = data?.totals;
  const series =
    data?.dailyRegistrations.map((point) => ({
      label: shortDate(point.date),
      doctors: point.doctors,
      patients: point.patients,
    })) ?? [];

  const conditionSlices =
    data?.conditionBreakdown.map((row) => ({
      label: conditionLabel(row.condition),
      value: row.count,
    })) ?? [];

  const genderSlices =
    data?.genderBreakdown.map((row) => ({
      label: conditionLabel(row.gender),
      value: row.count,
    })) ?? [];

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="A live picture of the practice: doctors, patients and registration trends."
        action={
          <div className="flex items-center gap-2">
            <div
              className="flex items-center rounded-lg border border-line bg-surface p-0.5"
              role="group"
              aria-label="Date range"
            >
              {RANGES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setRange(option.value)}
                  aria-pressed={range === option.value}
                  className={cn(
                    "h-8 rounded-md px-2.5 text-[12px] font-semibold transition-colors duration-150",
                    range === option.value
                      ? "bg-accent-soft text-accent"
                      : "text-muted hover:bg-slate-50 hover:text-ink",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void load()}
              disabled={refreshing}
              className="h-9 rounded-lg border border-line bg-surface px-3 text-[12.5px] font-medium text-ink transition-colors duration-150 hover:bg-slate-50 disabled:opacity-60"
            >
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
          </div>
        }
      />

      {error ? (
        <div className="mb-5">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Total doctors"
          value={totals?.doctors ?? 0}
          hint={`${totals?.activeDoctors ?? 0} active · ${
            totals?.specializations ?? 0
          } specializations`}
          icon={<StethoscopeIcon className="h-3.5 w-3.5" />}
          loading={!data}
        />
        <StatCard
          label="Total patients"
          value={totals?.patients ?? 0}
          hint={`${totals?.patientsLast30Days ?? 0} registered in the last 30 days`}
          icon={<UsersIcon className="h-3.5 w-3.5" />}
          loading={!data}
        />
        <StatCard
          label="Avg patients / doctor"
          value={totals?.averagePatientsPerDoctor ?? 0}
          hint={`${totals?.doctorsLast30Days ?? 0} doctors added in the last 30 days`}
          icon={<GridIcon className="h-3.5 w-3.5" />}
          loading={!data}
        />
      </div>

      {/* Trend + load */}
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <ChartCard
          title="Registrations over time"
          description={`Daily sign-ups across the last ${range} days`}
          className="lg:col-span-2"
        >
          {data ? (
            <RegistrationAreaChart data={series} />
          ) : (
            <div className="h-56 animate-pulse rounded-lg bg-slate-50" />
          )}
        </ChartCard>

        <ChartCard title="Busiest doctors" description="Patients per doctor">
          {data ? (
            <LoadBarChart
              data={data.topDoctors.map((doctor) => ({
                label: doctor.name,
                sublabel: doctor.specialization,
                value: doctor.patientCount,
              }))}
            />
          ) : (
            <div className="h-56 animate-pulse rounded-lg bg-slate-50" />
          )}
        </ChartCard>
      </div>

      {/* Condition donut, full width */}
      <div className="mt-5">
        <ChartCard
          title="Patients by condition"
          description="Share of the register"
        >
          {data ? (
            conditionSlices.length > 0 ? (
              <DonutChart
                data={conditionSlices}
                centerLabel="Patients"
                centerValue={totals?.patients ?? 0}
                layout="wide"
              />
            ) : (
              <p className="py-10 text-center text-[13px] text-muted">
                No patients registered yet.
              </p>
            )
          ) : (
            <div className="h-40 animate-pulse rounded-lg bg-slate-50" />
          )}
        </ChartCard>
      </div>

      {/* Gender + age */}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <ChartCard title="Patients by gender" description="Register split">
          {data ? (
            genderSlices.length > 0 ? (
              <DonutChart
                data={genderSlices}
                centerLabel="Patients"
                centerValue={totals?.patients ?? 0}
              />
            ) : (
              <p className="py-8 text-center text-[13px] text-muted">
                No patients registered yet.
              </p>
            )
          ) : (
            <div className="h-40 animate-pulse rounded-lg bg-slate-50" />
          )}
        </ChartCard>

        <ChartCard title="Age distribution" description="Patients per age band">
          {data ? (
            data.ageDistribution.length > 0 ? (
              <ColumnChart
                data={data.ageDistribution.map((row) => ({
                  label: row.band,
                  value: row.count,
                }))}
              />
            ) : (
              <p className="py-8 text-center text-[13px] text-muted">
                No ages recorded yet.
              </p>
            )
          ) : (
            <div className="h-44 animate-pulse rounded-lg bg-slate-50" />
          )}
        </ChartCard>
      </div>

      {/* Specializations + recent activity */}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <ChartCard
          title="Specializations"
          description="Doctors and patients per specialty"
          action={
            <Link
              href="/doctors"
              className="flex items-center gap-0.5 text-[12px] font-semibold text-accent hover:text-accent-hover"
            >
              Manage <ChevronRightIcon className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {data ? (
            data.specializationBreakdown.length > 0 ? (
              <ul className="divide-y divide-line">
                {data.specializationBreakdown.map((row) => (
                  <li
                    key={row.specialization}
                    className="flex items-center justify-between gap-3 py-2.5 text-[13px]"
                  >
                    <span className="truncate text-ink">
                      {row.specialization}
                    </span>
                    <span className="flex shrink-0 items-center gap-4 text-[12px]">
                      <span className="text-muted">
                        {row.doctors} doctor{row.doctors === 1 ? "" : "s"}
                      </span>
                      <span className="w-20 text-right font-medium text-ink">
                        {row.patients} patient{row.patients === 1 ? "" : "s"}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-8 text-center text-[13px] text-muted">
                No doctors yet.
              </p>
            )
          ) : (
            <SkeletonList rows={4} />
          )}
        </ChartCard>

        <ChartCard
          title="Recent patients"
          description="The newest records"
          action={
            <Link
              href="/patients"
              className="flex items-center gap-0.5 text-[12px] font-semibold text-accent hover:text-accent-hover"
            >
              View all <ChevronRightIcon className="h-3.5 w-3.5" />
            </Link>
          }
        >
          {data ? (
            data.recentPatients.length > 0 ? (
              <ul className="divide-y divide-line">
                {data.recentPatients.map((patient) => (
                  <li
                    key={patient.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-ink">
                        {patient.name}
                      </p>
                      <p className="truncate text-[12px] text-muted">
                        {patient.doctorName ?? "Unassigned"} ·{" "}
                        {conditionLabel(patient.condition)}
                      </p>
                    </div>
                    <span className="shrink-0 text-[12px] text-faint">
                      {relativeDate(patient.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={<CalendarIcon className="h-4 w-4" />}
                title="No patients yet"
                description="Records appear here as soon as they are added."
              />
            )
          ) : (
            <SkeletonList rows={4} />
          )}
        </ChartCard>
      </div>

      {data?.unassignedDoctors.length ? (
        <div className="mt-5">
          <ChartCard
            title="Doctors without patients"
            description="These doctors have no patients assigned yet"
          >
            <ul className="flex flex-wrap gap-2">
              {data.unassignedDoctors.map((doctor) => (
                <li
                  key={doctor.doctorId}
                  className="rounded-full bg-slate-50 px-2.5 py-1 text-[12px] text-muted ring-1 ring-inset ring-line"
                >
                  {doctor.name} · {doctor.specialization}
                </li>
              ))}
            </ul>
          </ChartCard>
        </div>
      ) : null}
    </>
  );
}
