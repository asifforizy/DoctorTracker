"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import { cn } from "@/components/ui";

/* ------------------------------------------------------------------ *
 * Shared helpers
 * ------------------------------------------------------------------ */

/** Rounds an axis maximum up to a friendly value (1, 2, 5 × 10ⁿ). */
const niceMax = (value: number): number => {
  /* Small counts keep a tight axis, otherwise a single registration a day
     leaves three quarters of the plot empty. */
  if (value <= 2) {
    return 2;
  }

  if (value <= 4) {
    return 4;
  }

  const power = 10 ** Math.floor(Math.log10(value));
  const scaled = value / power;
  const step = scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10;

  return Math.ceil(step * power);
};

/**
 * Catmull-Rom to cubic Bezier: a smooth line through every point.
 *
 * Control points are clamped to [minY, maxY] because the raw spline can
 * overshoot above a peak, drawing the line outside the plot area.
 */
const smoothPath = (
  points: Array<[number, number]>,
  minY = -Infinity,
  maxY = Infinity,
): string => {
  if (points.length === 0) {
    return "";
  }

  if (points.length < 3) {
    return points
      .map(([x, y], index) => `${index === 0 ? "M" : "L"}${x},${y}`)
      .join(" ");
  }

  let path = `M${points[0][0]},${points[0][1]}`;

  for (let index = 0; index < points.length - 1; index++) {
    const [x0, y0] = points[index === 0 ? 0 : index - 1];
    const [x1, y1] = points[index];
    const [x2, y2] = points[index + 1];
    const [x3, y3] = points[index + 2] ?? points[index + 1];

    const clampY = (value: number): number =>
      Math.min(maxY, Math.max(minY, value));

    const c1x = x1 + (x2 - x0) / 6;
    const c1y = clampY(y1 + (y2 - y0) / 6);
    const c2x = x2 - (x3 - x1) / 6;
    const c2y = clampY(y2 - (y3 - y1) / 6);

    path += ` C${c1x},${c1y} ${c2x},${c2y} ${x2},${y2}`;
  }

  return path;
};

export const ChartCard = ({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) => (
  <section
    className={cn(
      "rounded-xl border border-line bg-surface p-5 sm:p-6",
      className,
    )}
  >
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
          {title}
        </h2>
        {description ? (
          <p className="mt-0.5 text-[12.5px] text-muted">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
    <div className="mt-5">{children}</div>
  </section>
);

/* ------------------------------------------------------------------ *
 * Dual-series area chart — registrations over time
 * ------------------------------------------------------------------ */

export interface SeriesPoint {
  label: string;
  doctors: number;
  patients: number;
}

const WIDTH = 640;
const HEIGHT = 220;
const PAD = { top: 12, right: 12, bottom: 26, left: 32 };

export const RegistrationAreaChart = ({
  data,
}: {
  data: SeriesPoint[];
}) => {
  const [hover, setHover] = useState<number | null>(null);
  const gradientId = useId();

  const { max, points, labels } = useMemo(() => {
    const peak = Math.max(
      1,
      ...data.flatMap((point) => [point.doctors, point.patients]),
    );
    const axisMax = niceMax(peak);
    const innerW = WIDTH - PAD.left - PAD.right;
    const innerH = HEIGHT - PAD.top - PAD.bottom;
    const step = data.length > 1 ? innerW / (data.length - 1) : 0;

    const toPoint = (value: number, index: number): [number, number] => [
      PAD.left + step * index,
      PAD.top + innerH - (value / axisMax) * innerH,
    ];

    return {
      max: axisMax,
      points: {
        doctors: data.map((point, index) => toPoint(point.doctors, index)),
        patients: data.map((point, index) => toPoint(point.patients, index)),
      },
      labels: data.map((point, index) => ({
        x: PAD.left + step * index,
        text: point.label,
      })),
    };
  }, [data]);

  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  // Keep at most 6 x-axis labels readable at any width.
  const labelEvery = Math.max(1, Math.ceil(labels.length / 6));

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-56 w-full"
        role="img"
        aria-label="Doctors and patients registered per day"
      >
        <defs>
          <linearGradient id={`${gradientId}-patients`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#4f46e5" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${gradientId}-doctors`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#94a3b8" stopOpacity="0" />
          </linearGradient>
        </defs>

        {ticks.map((tick) => {
          const y = PAD.top + innerH - tick * innerH;

          return (
            <g key={tick}>
              <line
                x1={PAD.left}
                x2={WIDTH - PAD.right}
                y1={y}
                y2={y}
                stroke="#f1f5f9"
                strokeWidth={1}
                strokeDasharray={tick === 0 ? undefined : "3 4"}
              />
              <text
                x={PAD.left - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-400 text-[9px]"
              >
                {Math.round(max * tick)}
              </text>
            </g>
          );
        })}

        {points.patients.length > 1 ? (
          <>
            <path
              d={`${smoothPath(points.patients, PAD.top, HEIGHT - PAD.bottom)} L${points.patients.at(-1)?.[0]},${
                HEIGHT - PAD.bottom
              } L${points.patients[0][0]},${HEIGHT - PAD.bottom} Z`}
              fill={`url(#${gradientId}-patients)`}
            />
            <path
              d={smoothPath(points.patients, PAD.top, HEIGHT - PAD.bottom)}
              fill="none"
              stroke="#4f46e5"
              strokeWidth={2.25}
              strokeLinecap="round"
            />
            <path
              d={smoothPath(points.doctors, PAD.top, HEIGHT - PAD.bottom)}
              fill="none"
              stroke="#94a3b8"
              strokeWidth={1.75}
              strokeDasharray="5 4"
              strokeLinecap="round"
            />
          </>
        ) : null}

        {labels.map((label, index) =>
          index % labelEvery === 0 || index === labels.length - 1 ? (
            <text
              key={label.x}
              x={label.x}
              y={HEIGHT - 8}
              textAnchor="middle"
              className="fill-slate-400 text-[9px]"
            >
              {label.text}
            </text>
          ) : null,
        )}

        {hover !== null && points.patients[hover] ? (
          <g>
            <line
              x1={points.patients[hover][0]}
              x2={points.patients[hover][0]}
              y1={PAD.top}
              y2={HEIGHT - PAD.bottom}
              stroke="#94a3b8"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
            <circle
              cx={points.patients[hover][0]}
              cy={points.patients[hover][1]}
              r={4}
              fill="#4f46e5"
              stroke="#fff"
              strokeWidth={2}
            />
            <circle
              cx={points.doctors[hover][0]}
              cy={points.doctors[hover][1]}
              r={3.5}
              fill="#94a3b8"
              stroke="#fff"
              strokeWidth={2}
            />
          </g>
        ) : null}

        {/* Invisible hit areas keep the tooltip honest at any width. */}
        {data.map((point, index) => {
          const neighbours = points.patients[index];
          const halfStep =
            data.length > 1
              ? (WIDTH - PAD.left - PAD.right) / (data.length - 1) / 2
              : 9999;

          return (
            <rect
              key={point.label}
              x={neighbours[0] - halfStep}
              y={PAD.top}
              width={halfStep * 2}
              height={innerH}
              fill="transparent"
              onMouseEnter={() => setHover(index)}
              onMouseLeave={() => setHover(null)}
            />
          );
        })}
      </svg>

      {hover !== null && data[hover] ? (
        <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12px] shadow-sm">
          <p className="font-semibold text-slate-900">{data[hover].label}</p>
          <p className="font-medium text-accent">
            {data[hover].patients} patient{data[hover].patients === 1 ? "" : "s"}
          </p>
          <p className="text-muted">
            {data[hover].doctors} doctor{data[hover].doctors === 1 ? "" : "s"}
          </p>
        </div>
      ) : null}

      <div className="mt-2 flex items-center justify-center gap-5 text-[12px] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-accent" />
          Patients
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-slate-400" />
          Doctors
        </span>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ *
 * Donut chart — share of a single field
 * ------------------------------------------------------------------ */

/* Alternating accent / slate keeps adjacent slices distinguishable while
   staying inside one restrained palette. */
const DONUT_COLORS = [
  "#4f46e5",
  "#94a3b8",
  "#818cf8",
  "#cbd5e1",
  "#6366f1",
  "#64748b",
  "#a5b4fc",
  "#e2e8f0",
];

export interface DonutSlice {
  label: string;
  value: number;
}

export const DonutChart = ({
  data,
  centerLabel,
  centerValue,
  layout = "stacked",
}: {
  data: DonutSlice[];
  centerLabel: string;
  centerValue: string | number;
  /** "wide" puts the ring beside a 2-column legend, for full-width cards. */
  layout?: "stacked" | "wide";
}) => {
  const [active, setActive] = useState<number | null>(null);

  const total = data.reduce((sum, slice) => sum + slice.value, 0);
  const radius = 62;
  const stroke = 22;
  const circumference = 2 * Math.PI * radius;
  const size = (radius + stroke) * 2;

  let offset = 0;

  const arcs = data.map((slice, index) => {
    const fraction = total === 0 ? 0 : slice.value / total;
    const length = fraction * circumference;
    const arc = {
      ...slice,
      color: DONUT_COLORS[index % DONUT_COLORS.length],
      dashArray: `${length} ${circumference - length}`,
      dashOffset: -offset,
      percent: Math.round(fraction * 100),
    };

    offset += length;

    return arc;
  });

  const wide = layout === "wide";

  return (
    /* Stacked by default: these cards sit in a 3-up grid, so a
       viewport-based row layout would squeeze the legend. */
    <div
      className={cn(
        "flex w-full items-center gap-4",
        wide ? "flex-col lg:flex-row lg:gap-10" : "flex-col",
      )}
    >
      <div className="relative shrink-0">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className={wide ? "h-44 w-44" : "h-40 w-40"}
          role="img"
          aria-label="Patients by category"
        >
          <g transform={`translate(${size / 2},${size / 2}) rotate(-90)`}>
            <circle
              r={radius}
              fill="none"
              stroke="#f8fafc"
              strokeWidth={stroke}
            />
            {arcs.map((arc, index) => (
              <circle
                key={arc.label}
                r={radius}
                fill="none"
                stroke={arc.color}
                strokeWidth={active === index ? stroke + 4 : stroke}
                strokeDasharray={arc.dashArray}
                strokeDashoffset={arc.dashOffset}
                strokeLinecap="butt"
                className="transition-[stroke-width] duration-150"
                onMouseEnter={() => setActive(index)}
                onMouseLeave={() => setActive(null)}
              />
            ))}
          </g>
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-semibold text-slate-900">
            {active !== null ? arcs[active].percent + "%" : centerValue}
          </span>
          <span className="text-[10px] uppercase tracking-wide text-slate-500">
            {active !== null ? arcs[active].label : centerLabel}
          </span>
        </div>
      </div>

      <ul
        className={cn(
          "w-full",
          wide ? "grid grid-cols-1 gap-1 sm:grid-cols-2 lg:gap-x-8" : "flex flex-col gap-1",
        )}
      >
        {arcs.map((arc, index) => (
          <li
            key={arc.label}
            onMouseEnter={() => setActive(index)}
            onMouseLeave={() => setActive(null)}
            className={cn(
              "flex items-center justify-between gap-2 rounded-md px-1.5 py-1 transition-colors",
              active === index ? "bg-slate-50" : null,
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: arc.color }}
              />
              <span className="truncate capitalize text-muted">
                {arc.label}
              </span>
            </span>
            <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-slate-900">
              {arc.value}
              <span className="ml-1 font-normal text-slate-500">
                {arc.percent}%
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

/* ------------------------------------------------------------------ *
 * Horizontal bar chart — patients per doctor
 * ------------------------------------------------------------------ */

export const LoadBarChart = ({
  data,
}: {
  data: Array<{ label: string; sublabel?: string; value: number }>;
}) => {
  const max = Math.max(1, ...data.map((row) => row.value));

  if (data.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-slate-500">
        No doctors registered yet.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {data.map((row) => (
        <li key={row.label} className="group">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-medium text-slate-800">
              {row.label}
              {row.sublabel ? (
                <span className="ml-1.5 text-xs font-normal text-slate-500">
                  {row.sublabel}
                </span>
              ) : null}
            </span>
            <span className="shrink-0 text-xs font-semibold text-slate-900">
              {row.value}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-accent/80 transition-[width] duration-500"
              style={{ width: `${Math.max(4, (row.value / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
};

/* ------------------------------------------------------------------ *
 * Vertical bar chart — age distribution
 * ------------------------------------------------------------------ */

export const ColumnChart = ({
  data,
}: {
  data: Array<{ label: string; value: number }>;
}) => {
  const max = Math.max(1, ...data.map((row) => row.value));
  /* Fixed plot height so each bar's height is resolved in pixels. A
     percentage height inside a flex column collapses to the content. */
  const plotHeight = 116;

  return (
    <div
      className="flex items-end gap-2 pt-1"
      style={{ height: plotHeight + 34 }}
      role="img"
      aria-label="Patients by age band"
    >
      {data.map((row) => (
        <div
          key={row.label}
          className="flex h-full flex-1 flex-col items-center justify-end gap-1"
        >
          <span className="text-[10px] font-semibold text-muted">
            {row.value}
          </span>
          <div
            className="w-full rounded-t-md bg-accent/75 transition-[height] duration-500"
            style={{
              height: Math.max(3, Math.round((row.value / max) * plotHeight)),
            }}
            title={`${row.label}: ${row.value}`}
          />
          <span className="whitespace-nowrap text-[10px] text-faint">
            {row.label}
          </span>
        </div>
      ))}
    </div>
  );
};
