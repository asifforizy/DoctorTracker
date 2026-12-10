# Dashboard redesign — design notes

Scope: presentation only. No API endpoint, request shape, hook, auth rule or
route name changed. `lib/api.ts` and `lib/auth-context.tsx` are untouched.

## Colour tokens

Defined as Tailwind v4 `@theme` tokens in `src/app/globals.css`, so they are
used as ordinary utilities (`bg-surface`, `text-muted`, `border-line`, …).

| Token          | Value     | Used for                                      |
| -------------- | --------- | --------------------------------------------- |
| `app`          | `#f8fafc` | page background behind the cards              |
| `surface`      | `#ffffff` | cards, sidebar, top bar                       |
| `line`         | `#e5e7eb` | all 1px borders and dividers                  |
| `line-strong`  | `#d8dee7` | border colour on hover (inputs, rows)         |
| `row-hover`    | `#fafafa` | list-row hover background                     |
| `ink`          | `#0f172a` | primary text, page titles                     |
| `muted`        | `#64748b` | body text, meta lines                         |
| `faint`        | `#94a3b8` | labels, chevrons, timestamps                  |
| `accent`       | `#4f46e5` | active nav, links, primary button, chart line |
| `accent-hover` | `#4338ca` | primary button hover                          |
| `accent-soft`  | `#eef2ff` | active nav pill, soft badges, range toggle    |
| `ok` / `danger`| `#059669` / `#dc2626` | status dots, delete actions only |

The accent is the only saturated colour. It appears on: the active nav item,
the primary button, badge text, links and the first chart series. Charts use
accent tints plus slate; success/error colour is limited to small dots, the
delete affordance and inline alerts.

## Type scale

| Role          | Size / weight                          |
| ------------- | -------------------------------------- |
| Page title    | 22–24px / 600, tracking −0.01em        |
| Section title | 15px / 600 (chart card headings)       |
| Row title     | 15px / 600                             |
| Body          | 13–13.5px / 400                        |
| Meta          | 12.5–13px / 400, `muted`               |
| Label / eyebrow | 11px / 500 uppercase, `faint`        |
| KPI number    | 28px / 600, tracking −0.02em           |

## Spacing and shape

- Content column capped at `1200px`, page padding 16px → 24px → 32px.
- Cards: `12px` radius, 1px `line` border, **no shadow**. Hover only darkens
  the border (`line-strong`).
- Card padding 20px (24px on chart cards). Gaps between cards 16–20px.
- Inputs/buttons 36–40px tall, `8px` radius. Badges and avatars are pills.
- Transitions limited to `background`, `border` and `box-shadow`, 150ms.

## Shared components

| Component | File | Replaces |
| --- | --- | --- |
| `AppShell` | `components/kit/app-shell.tsx` | `components/admin-shell.tsx` (dark sidebar shell) |
| `SidebarNav` | `components/kit/sidebar-nav.tsx` | inline nav inside the old shell |
| `PageHeader` | `components/kit/page-header.tsx` | title/description/actions passed to `AdminShell` |
| `FilterBar` | `components/kit/filter-bar.tsx` | the 6-field filter grids on Doctors/Patients |
| `ListRow`, `RowAction` | `components/kit/list-row.tsx` | the `<table>` rows on Doctors/Patients |
| `Avatar` | `components/kit/avatar.tsx` | ad-hoc initial circles |
| `Badge` | `components/kit/badge.tsx` | `bg-teal-50` / `bg-sky-50` pills |
| `Pagination` | `components/kit/pagination.tsx` | prev/next-only footer |
| `EmptyState`, `SkeletonList` | `components/kit/empty-state.tsx` | `EmptyState`/`TableSkeleton` blocks |
| `ActionButton`, `AddButton` | `components/kit/button.tsx` | primary buttons in the shell pages |

`components/ui.tsx` is unchanged apart from its use by the new pages, so the
auth screens keep working exactly as before.

### ListRow click behaviour

The whole row is clickable through a single stretched `<Link>` (or a
`<button>` for rows that open a dialog), with the content and action buttons
layered above it. Two consequences:

- the markup stays valid — no `<button>` nested inside an `<a>`;
- the icon actions (`RowAction`) never trigger navigation, because the row
  link is a sibling overlay rather than an ancestor.

Row actions are revealed on hover/focus on desktop and always visible at
`max-sm`, since hover does not exist on touch.

## Layout changes per page

**App shell** — white sidebar separated by a 1px border, 64px brand row,
`MANAGE` eyebrow, 40px nav items with a `2px` accent indicator and an
`accent-soft` pill for the active item. Sidebar is 240px at `lg`, a 64px
icon-only rail from `md`, and a drawer below that. Sticky 64px top bar with
a breadcrumb-style page name and the user avatar; content is centred at
1200px.

**/dashboard** — three KPI cards (doctors, patients, avg patients/doctor),
then registrations area chart (2/3) beside patients-per-doctor bars (1/3),
then the condition donut full width, then gender/age, then specializations
and recent patients. Charts are `next/dynamic` imports, so the chart code is
not in the first bundle.

**/doctors** — page header with a primary "Add Doctor", a filter card and a
single bordered card containing list rows. Each row: avatar, name +
specialization badge, `hospital · phone · email`, a patient-count chip and
"Joined Mar 2024" on the right, delete action on hover, chevron. Rows link to
`/doctors/[id]`.

**/doctors/[id]** — new page. Header card with 56px avatar, name,
specialization badge, a four-column meta grid (hospital, phone, email,
joined) and a delete action, then a patients section with its own search,
"Add Patient" and list rows. Both the list and the add dialog call the
existing `doctorApi.patients` / `doctorApi.addPatient` endpoints.

**/patients** — same pattern: header with a primary "Add Patient", filter
card, list rows with avatar, name, condition badge, `age · phone · email`
and a doctor chip. Clicking a row opens the existing edit dialog; the
in-row edit and delete actions use the same handlers.

## Chart fixes made along the way

- `ColumnChart` used percentage heights inside a flex column, which collapsed
  every bar to nearly the same height (135/138/138/138px for 10/11/11/13).
  Bars are now sized in pixels against a fixed plot height.
- The Catmull-Rom spline in the area chart overshot above a peak and drew
  outside the plot; control points are now clamped to the plot bounds.
- Small counts forced a 0–4 axis with three quarters of the plot empty; the
  axis now stops at 2 when the peak is ≤ 2.

## Known leftovers (not introduced here)

- The floating dark "N" badge in the bottom-left of screenshots is the
  Next.js dev overlay, not app UI.
- The patients list endpoint has no search parameter, so the search box on a
  doctor's detail page filters the loaded page client-side.
