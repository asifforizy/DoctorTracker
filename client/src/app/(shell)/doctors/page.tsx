"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StethoscopeIcon, TrashIcon } from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { Badge } from "@/components/kit/badge";
import { AddButton, ActionButton } from "@/components/kit/button";
import { EmptyState, SkeletonList } from "@/components/kit/empty-state";
import {
  FilterBar,
  FilterField,
  FilterInput,
  FilterSelect,
} from "@/components/kit/filter-bar";
import { ListRow, RowAction } from "@/components/kit/list-row";
import { PageHeader } from "@/components/kit/page-header";
import { Pagination } from "@/components/kit/pagination";
import { Modal } from "@/components/modal";
import { Alert, Field } from "@/components/ui";
import {
  ApiError,
  doctorApi,
  type Doctor,
  type DoctorInput,
  type PaginationMeta,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

const SORTS = [
  { value: "", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A–Z" },
];

const emptyForm: DoctorInput = {
  name: "",
  specialization: "",
  hospital: "",
  phone: "",
  email: "",
};

const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

/** "Joined Mar 2024" — short form for the row's far right. */
const joinedLabel = (iso: string): string =>
  `Joined ${new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    year: "numeric",
  })}`;

export default function DoctorsPage() {
  const { user, loading: authLoading, isAdmin } = useAuth();
  const ready = !authLoading && Boolean(user) && isAdmin;

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [specializations, setSpecializations] = useState<string[]>([]);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<DoctorInput>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const requestId = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [search]);

  const loadDoctors = useCallback(async () => {
    if (!ready) {
      return;
    }

    const current = ++requestId.current;
    setLoading(true);
    setError(null);

    try {
      const result = await doctorApi.list({
        search: debouncedSearch,
        specialization,
        from,
        to,
        sort,
        page,
        limit,
      });

      // Ignore responses that arrived after a newer request.
      if (current !== requestId.current) {
        return;
      }

      setDoctors(result.items);
      setMeta(result.meta);
    } catch (caught) {
      if (current !== requestId.current) {
        return;
      }

      setError(
        caught instanceof ApiError
          ? caught.message
          : "Could not load doctors. Please try again.",
      );
    } finally {
      if (current === requestId.current) {
        setLoading(false);
      }
    }
  }, [ready, debouncedSearch, specialization, from, to, sort, page, limit]);

  useEffect(() => {
    void loadDoctors();
  }, [loadDoctors]);

  useEffect(() => {
    if (!ready) {
      return;
    }

    doctorApi
      .specializations()
      .then((result) => setSpecializations(result.specializations))
      .catch(() => setSpecializations([]));
  }, [ready]);

  const onCreate = async () => {
    setFormError(null);
    setSaving(true);

    try {
      await doctorApi.create(form);
      setCreateOpen(false);
      setForm(emptyForm);
      setPage(1);
      await loadDoctors();
    } catch (caught) {
      setFormError(
        caught instanceof ApiError
          ? caught.message
          : "Could not create the doctor.",
      );
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (doctor: Doctor) => {
    if (
      !window.confirm(
        `Delete ${doctor.name}? Their patients stay in the register but lose their doctor.`,
      )
    ) {
      return;
    }

    setError(null);

    try {
      await doctorApi.remove(doctor.id);
      const nextPage = doctors.length === 1 && page > 1 ? page - 1 : page;

      setPage(nextPage);
      await loadDoctors();
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Could not delete the doctor.",
      );
    }
  };

  const hasActiveFilters = Boolean(
    search || specialization || from || to || sort,
  );

  const clearFilters = () => {
    setSearch("");
    setSpecialization("");
    setFrom("");
    setTo("");
    setSort("");
    setPage(1);
  };

  const specializationOptions = useMemo(
    () => specializations.map((value) => ({ value, label: value })),
    [specializations],
  );

  return (
    <>
      <PageHeader
        title="Doctors"
        description="Manage doctors and view their patients."
        action={
          <AddButton label="Add Doctor" onClick={() => setCreateOpen(true)} />
        }
      />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name, hospital, email…"
        onClear={clearFilters}
        hasActiveFilters={hasActiveFilters}
      >
        <FilterField label="Specialization" className="md:w-40">
          <FilterSelect
            name="filter-specialization"
            placeholder="All"
            value={specialization}
            options={specializationOptions}
            onChange={(value) => {
              setSpecialization(value);
              setPage(1);
            }}
          />
        </FilterField>

        <FilterField label="Added from" className="md:w-36">
          <FilterInput
            name="filter-from"
            type="date"
            value={from}
            onChange={(value) => {
              setFrom(value);
              setPage(1);
            }}
          />
        </FilterField>

        <FilterField label="Added to" className="md:w-36">
          <FilterInput
            name="filter-to"
            type="date"
            value={to}
            onChange={(value) => {
              setTo(value);
              setPage(1);
            }}
          />
        </FilterField>

        <FilterField label="Sort" className="md:w-36">
          <FilterSelect
            name="filter-sort"
            value={sort}
            options={SORTS}
            onChange={(value) => {
              setSort(value);
              setPage(1);
            }}
          />
        </FilterField>
      </FilterBar>

      {error ? (
        <div className="mt-4">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}

      <div className="mt-4 overflow-hidden rounded-xl border border-line bg-surface">
        {loading ? (
          <SkeletonList rows={6} />
        ) : doctors.length === 0 ? (
          <EmptyState
            icon={<StethoscopeIcon className="h-5 w-5" />}
            title="No doctors found"
            description={
              hasActiveFilters
                ? "No doctor matches these filters. Try a different search or clear them."
                : "Add your first doctor to start keeping records."
            }
            action={
              hasActiveFilters ? (
                <ActionButton variant="secondary" onClick={clearFilters}>
                  Clear filters
                </ActionButton>
              ) : (
                <AddButton
                  label="Add your first doctor"
                  onClick={() => setCreateOpen(true)}
                />
              )
            }
          />
        ) : (
          <>
            <ul className="divide-y divide-line">
              {doctors.map((doctor) => (
                <ListRow
                  key={doctor.id}
                  href={`/doctors/${doctor.id}`}
                  label={`View ${doctor.name}`}
                  leading={<Avatar name={doctor.name} size="md" />}
                  title={doctor.name}
                  badges={<Badge>{doctor.specialization}</Badge>}
                  meta={
                    <>
                      <span className="truncate">{doctor.hospital}</span>
                      <span aria-hidden className="text-slate-300">
                        •
                      </span>
                      <span className="whitespace-nowrap">{doctor.phone}</span>
                      <span aria-hidden className="hidden text-slate-300 sm:inline">
                        •
                      </span>
                      <span className="hidden truncate sm:inline">
                        {doctor.email}
                      </span>
                    </>
                  }
                  trailingText={
                    <span className="flex items-center gap-2">
                      <span className="rounded-md bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-muted ring-1 ring-inset ring-line">
                        {doctor.patientCount} patient
                        {doctor.patientCount === 1 ? "" : "s"}
                      </span>
                      {joinedLabel(doctor.createdAt)}
                    </span>
                  }
                  actions={
                    <RowAction
                      label={`Delete ${doctor.name}`}
                      tone="danger"
                      icon={<TrashIcon className="h-4 w-4" />}
                      onClick={() => void onDelete(doctor)}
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

      <Modal
        open={createOpen}
        title="Add doctor"
        description="Create a doctor record in the register."
        onClose={() => setCreateOpen(false)}
        size="lg"
        footer={
          <>
            <ActionButton
              variant="secondary"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </ActionButton>
            <ActionButton loading={saving} onClick={onCreate}>
              Create doctor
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
            name="doctor-name"
            value={form.name}
            onChange={(event) =>
              setForm((current) => ({ ...current, name: event.target.value }))
            }
            required
          />
          <Field
            label="Specialization"
            name="doctor-specialization"
            value={form.specialization}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                specialization: event.target.value,
              }))
            }
            required
          />
          <Field
            label="Hospital"
            name="doctor-hospital"
            value={form.hospital}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                hospital: event.target.value,
              }))
            }
            required
          />
          <Field
            label="Phone"
            name="doctor-phone"
            value={form.phone}
            onChange={(event) =>
              setForm((current) => ({ ...current, phone: event.target.value }))
            }
            required
          />
          <div className="sm:col-span-2">
            <Field
              label="Email"
              name="doctor-email"
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm((current) => ({ ...current, email: event.target.value }))
              }
              required
            />
          </div>
        </div>
      </Modal>
    </>
  );
}
