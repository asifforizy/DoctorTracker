"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeftIcon,
  BuildingIcon,
  MailIcon,
  PhoneIcon,
  PlusIcon,
  SearchIcon,
  StethoscopeIcon,
  TrashIcon,
  UsersIcon,
} from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { Badge } from "@/components/kit/badge";
import { ActionButton } from "@/components/kit/button";
import { EmptyState, SkeletonList } from "@/components/kit/empty-state";
import { ListRow, RowAction } from "@/components/kit/list-row";
import { PageHeader } from "@/components/kit/page-header";
import { Pagination } from "@/components/kit/pagination";
import { Modal } from "@/components/modal";
import { Alert, Field, SelectField } from "@/components/ui";
import {
  ApiError,
  doctorApi,
  type Doctor,
  type DoctorCondition,
  type Gender,
  type PaginationMeta,
  type Patient,
  type PatientInput,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

const CONDITIONS: Array<{ value: DoctorCondition; label: string }> = [
  { value: "general", label: "General" },
  { value: "cardiac", label: "Cardiac" },
  { value: "diabetes", label: "Diabetes" },
  { value: "respiratory", label: "Respiratory" },
  { value: "orthopedic", label: "Orthopedic" },
  { value: "neurological", label: "Neurological" },
  { value: "dermatology", label: "Dermatology" },
  { value: "other", label: "Other" },
];

const GENDERS: Array<{ value: Gender; label: string }> = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

const emptyPatient: PatientInput = {
  name: "",
  email: "",
  phone: "",
};

const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

const conditionLabel = (value?: string): string =>
  CONDITIONS.find((option) => option.value === value)?.label ?? "General";

function DoctorDetailPageInner() {
  const params = useParams<{ id: string }>();
  const doctorId = params.id;
  const router = useRouter();
  const { user, loading: authLoading, isAdmin } = useAuth();
  const ready = !authLoading && Boolean(user) && isAdmin;

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [doctorError, setDoctorError] = useState<string | null>(null);
  const [doctorLoading, setDoctorLoading] = useState(true);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [patientsLoading, setPatientsLoading] = useState(true);
  const [patientError, setPatientError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState<PatientInput>(emptyPatient);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingDoctor, setDeletingDoctor] = useState(false);

  useEffect(() => {
    if (!ready || !doctorId) {
      return;
    }

    let active = true;
    setDoctorLoading(true);
    setDoctorError(null);

    doctorApi
      .get(doctorId)
      .then((result) => {
        if (active) {
          setDoctor(result.doctor);
        }
      })
      .catch((caught) => {
        if (active) {
          setDoctorError(
            caught instanceof ApiError
              ? caught.message
              : "Could not load this doctor.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setDoctorLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [ready, doctorId]);

  const loadPatients = useCallback(
    async (pageNumber: number) => {
      if (!doctorId) {
        return;
      }

      setPatientsLoading(true);
      setPatientError(null);

      try {
        const result = await doctorApi.patients(doctorId, {
          page: pageNumber,
          limit,
        });

        setPatients(result.items);
        setMeta(result.meta);
      } catch (caught) {
        setPatientError(
          caught instanceof ApiError
            ? caught.message
            : "Could not load this doctor's patients.",
        );
      } finally {
        setPatientsLoading(false);
      }
    },
    [doctorId, limit],
  );

  useEffect(() => {
    if (!ready) {
      return;
    }

    void loadPatients(page);
  }, [ready, loadPatients, page]);

  /**
   * The API returns a page of patients without a search parameter, so the
   * box filters the page that is already loaded. It is labelled as scoped
   * to this doctor's list to avoid promising a global search.
   */
  const visiblePatients = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) {
      return patients;
    }

    return patients.filter((patient) =>
      [patient.name, patient.email, patient.phone, patient.condition]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term)),
    );
  }, [patients, search]);

  const onAddPatient = async () => {
    if (!doctorId) {
      return;
    }

    setFormError(null);
    setSaving(true);

    try {
      await doctorApi.addPatient(doctorId, form);
      setAddOpen(false);
      setForm(emptyPatient);
      setPage(1);
      setSearch("");
      await loadPatients(1);
    } catch (caught) {
      setFormError(
        caught instanceof ApiError
          ? caught.message
          : "Could not add the patient.",
      );
    } finally {
      setSaving(false);
    }
  };

  const onRemovePatient = async (patient: Patient) => {
    if (!doctorId) {
      return;
    }

    if (!window.confirm(`Remove ${patient.name} from ${doctor?.name}?`)) {
      return;
    }

    setPatientError(null);

    try {
      await doctorApi.removePatient(doctorId, patient.id);
      const nextPage = patients.length === 1 && page > 1 ? page - 1 : page;

      setPage(nextPage);
      await loadPatients(nextPage);
    } catch (caught) {
      setPatientError(
        caught instanceof ApiError
          ? caught.message
          : "Could not remove the patient.",
      );
    }
  };

  const onDeleteDoctor = async () => {
    if (!doctor) {
      return;
    }

    if (!window.confirm(`Delete ${doctor.name}? This cannot be undone.`)) {
      return;
    }

    setDeletingDoctor(true);

    try {
      await doctorApi.remove(doctor.id);
      router.replace("/doctors");
    } catch (caught) {
      setDoctorError(
        caught instanceof ApiError
          ? caught.message
          : "Could not delete the doctor.",
      );
    } finally {
      setDeletingDoctor(false);
    }
  };

  if (!ready) {
    return null;
  }

  return (
    <>
      <Link
        href="/doctors"
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-ink"
      >
        <ArrowLeftIcon className="h-3.5 w-3.5" />
        Back to doctors
      </Link>

      {doctorError ? (
        <div className="mb-4">
          <Alert tone="error">{doctorError}</Alert>
        </div>
      ) : null}

      {/* Header card */}
      {doctorLoading ? (
        <div className="rounded-xl border border-line bg-surface p-6">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 animate-pulse rounded-full bg-slate-100" />
            <div className="space-y-2">
              <div className="h-4 w-48 animate-pulse rounded bg-slate-100" />
              <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
        </div>
      ) : doctor ? (
        <div className="rounded-xl border border-line bg-surface">
          <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
            <div className="flex items-start gap-4">
              <Avatar name={doctor.name} size="lg" tone="accent" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-semibold tracking-[-0.01em] text-ink sm:text-[22px]">
                    {doctor.name}
                  </h1>
                  <Badge>{doctor.specialization}</Badge>
                </div>
                <p className="mt-1 text-[13px] text-muted">
                  {doctor.patientCount} patient
                  {doctor.patientCount === 1 ? "" : "s"} under care
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <ActionButton
                variant="danger"
                loading={deletingDoctor}
                icon={<TrashIcon className="h-4 w-4" />}
                onClick={() => void onDeleteDoctor()}
              >
                Delete
              </ActionButton>
            </div>
          </div>

          {/* Two-column meta grid */}
          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 border-t border-line px-5 py-5 sm:grid-cols-2 lg:grid-cols-4 sm:px-6">
            {[
              {
                label: "Hospital",
                value: doctor.hospital,
                icon: <BuildingIcon className="h-3.5 w-3.5" />,
              },
              {
                label: "Phone",
                value: doctor.phone,
                icon: <PhoneIcon className="h-3.5 w-3.5" />,
              },
              {
                label: "Email",
                value: doctor.email,
                icon: <MailIcon className="h-3.5 w-3.5" />,
              },
              {
                label: "Joined",
                value: formatDate(doctor.createdAt),
                icon: <StethoscopeIcon className="h-3.5 w-3.5" />,
              },
            ].map((item) => (
              <div key={item.label} className="min-w-0">
                <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.04em] text-faint">
                  {item.icon}
                  {item.label}
                </dt>
                <dd className="mt-1 truncate text-[13.5px] text-ink">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      {/* Patients section */}
      <div className="mt-7">
        <PageHeader
          title={
            <span className="flex items-baseline gap-2">
              Patients
              {meta ? (
                <span className="text-[13px] font-normal text-muted">
                  ({meta.total})
                </span>
              ) : null}
            </span>
          }
          description="Everyone under this doctor's care."
          action={
            <ActionButton
              icon={<PlusIcon className="h-4 w-4" />}
              onClick={() => setAddOpen(true)}
              disabled={!doctor}
            >
              Add Patient
            </ActionButton>
          }
        />

        <div className="mb-3">
          <div className="relative max-w-sm">
            <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search this doctor's patients…"
              className="h-9 w-full rounded-lg border border-line bg-surface pl-8 pr-2.5 text-[13px] text-ink outline-none transition-colors placeholder:text-slate-400 hover:border-line-strong focus:border-accent focus:ring-2 focus:ring-accent/10"
            />
          </div>
        </div>

        {patientError ? (
          <div className="mb-3">
            <Alert tone="error">{patientError}</Alert>
          </div>
        ) : null}

        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          {patientsLoading ? (
            <SkeletonList rows={5} />
          ) : visiblePatients.length === 0 ? (
            <EmptyState
              icon={<UsersIcon className="h-5 w-5" />}
              title={
                search
                  ? "No patients match your search"
                  : "No patients yet for this doctor"
              }
              description={
                search
                  ? "Try a different name, email or phone."
                  : "Add the first patient to start their record."
              }
              action={
                search ? undefined : (
                  <ActionButton
                    icon={<PlusIcon className="h-4 w-4" />}
                    onClick={() => setAddOpen(true)}
                  >
                    Add Patient
                  </ActionButton>
                )
              }
            />
          ) : (
            <>
              <ul className="divide-y divide-line">
                {visiblePatients.map((patient) => (
                  <ListRow
                    key={patient.id}
                    href={`/patients?patient=${patient.id}`}
                    label={`View ${patient.name}`}
                    leading={<Avatar name={patient.name} size="md" />}
                    title={patient.name}
                    badges={
                      <Badge variant="neutral">
                        {conditionLabel(patient.condition)}
                      </Badge>
                    }
                    meta={
                      <>
                        {patient.age !== undefined ? (
                          <>
                            <span className="whitespace-nowrap">
                              {patient.age} yrs
                            </span>
                            <span aria-hidden className="text-slate-300">
                              •
                            </span>
                          </>
                        ) : null}
                        <span className="whitespace-nowrap">
                          {patient.phone}
                        </span>
                        <span
                          aria-hidden
                          className="hidden text-slate-300 sm:inline"
                        >
                          •
                        </span>
                        <span className="hidden truncate sm:inline">
                          {patient.email}
                        </span>
                      </>
                    }
                    trailingText={`Added ${formatDate(patient.createdAt)}`}
                    actions={
                      <RowAction
                        label={`Remove ${patient.name}`}
                        tone="danger"
                        icon={<TrashIcon className="h-4 w-4" />}
                        onClick={() => void onRemovePatient(patient)}
                      />
                    }
                  />
                ))}
              </ul>

              {meta ? (
                <Pagination
                  page={meta.page}
                  totalPages={meta.totalPages}
                  total={meta.total}
                  limit={meta.limit}
                  onPageChange={setPage}
                  onLimitChange={(nextLimit) => {
                    setLimit(nextLimit);
                    setPage(1);
                  }}
                />
              ) : null}
            </>
          )}
        </div>
      </div>

      <Modal
        open={addOpen}
        title="Add patient"
        description={
          doctor ? `New record under ${doctor.name}.` : "Create a new record."
        }
        onClose={() => setAddOpen(false)}
        size="lg"
        footer={
          <>
            <ActionButton variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </ActionButton>
            <ActionButton loading={saving} onClick={onAddPatient}>
              Add patient
            </ActionButton>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {formError ? (
            <div className="sm:col-span-2">
              <Alert tone="error">{formError}</Alert>
            </div>
          ) : null}

          <Field
            label="Name"
            name="patient-name"
            value={form.name}
            onChange={(event) =>
              setForm((current) => ({ ...current, name: event.target.value }))
            }
            required
          />
          <Field
            label="Email"
            name="patient-email"
            type="email"
            value={form.email}
            onChange={(event) =>
              setForm((current) => ({ ...current, email: event.target.value }))
            }
            required
          />
          <Field
            label="Phone"
            name="patient-phone"
            value={form.phone}
            onChange={(event) =>
              setForm((current) => ({ ...current, phone: event.target.value }))
            }
            required
          />
          <Field
            label="Age"
            name="patient-age"
            type="number"
            min={0}
            max={120}
            value={form.age ?? ""}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                age:
                  event.target.value === ""
                    ? undefined
                    : Number(event.target.value),
              }))
            }
          />
          <SelectField
            label="Gender"
            name="patient-gender"
            placeholder="Not specified"
            value={form.gender ?? ""}
            options={GENDERS}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                gender: (event.target.value || undefined) as
                  | Gender
                  | undefined,
              }))
            }
          />
          <SelectField
            label="Condition"
            name="patient-condition"
            placeholder="General"
            value={form.condition ?? ""}
            options={CONDITIONS}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                condition: (event.target.value || undefined) as
                  | DoctorCondition
                  | undefined,
              }))
            }
          />
        </div>
      </Modal>
    </>
  );
}

/**
 * `useParams` reads runtime URL data, so the page streams inside a Suspense
 * boundary instead of blocking the whole route's prerender.
 */
export default function DoctorDetailPage() {
  return (
    <Suspense fallback={<SkeletonList rows={5} />}>
      <DoctorDetailPageInner />
    </Suspense>
  );
}
