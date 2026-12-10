"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  PencilIcon,
  PlusIcon,
  TrashIcon,
  UsersIcon,
} from "@/components/icons";
import { Avatar } from "@/components/kit/avatar";
import { Badge } from "@/components/kit/badge";
import { ActionButton } from "@/components/kit/button";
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
import { Alert, Field, SelectField } from "@/components/ui";
import {
  ApiError,
  doctorApi,
  patientApi,
  type Doctor,
  type DoctorCondition,
  type Gender,
  type PaginationMeta,
  type Patient,
  type PatientInput,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

const CONDITION_OPTIONS: Array<{ value: DoctorCondition; label: string }> = [
  { value: "general", label: "General" },
  { value: "cardiac", label: "Cardiac" },
  { value: "diabetes", label: "Diabetes" },
  { value: "respiratory", label: "Respiratory" },
  { value: "orthopedic", label: "Orthopedic" },
  { value: "neurological", label: "Neurological" },
  { value: "dermatology", label: "Dermatology" },
  { value: "other", label: "Other" },
];

const GENDER_OPTIONS: Array<{ value: Gender; label: string }> = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

const SORT_OPTIONS = [
  { value: "", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A–Z" },
];

const conditionLabel = (value?: string): string =>
  CONDITION_OPTIONS.find((option) => option.value === value)?.label ??
  "General";

const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

const PatientsPageInner = () => {
  const { user, loading: authLoading, isAdmin } = useAuth();
  const ready = !authLoading && Boolean(user) && isAdmin;
  const searchParams = useSearchParams();
  const deepLinkId = searchParams.get("patient");

  const [patients, setPatients] = useState<Patient[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [condition, setCondition] = useState("");
  const [gender, setGender] = useState("");
  const [doctorFilter, setDoctorFilter] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [doctors, setDoctors] = useState<Doctor[]>([]);

  const [addOpen, setAddOpen] = useState(false);
  const [addDoctor, setAddDoctor] = useState("");
  const [addForm, setAddForm] = useState<PatientInput>({
    name: "",
    email: "",
    phone: "",
  });
  const [addError, setAddError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const [editing, setEditing] = useState<Patient | null>(null);
  const [editForm, setEditForm] = useState<PatientInput>({
    name: "",
    email: "",
    phone: "",
  });
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const requestId = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [search]);

  const loadPatients = useCallback(async () => {
    if (!ready) {
      return;
    }

    const current = ++requestId.current;
    setLoading(true);
    setError(null);

    try {
      const result = await patientApi.list({
        search: debouncedSearch,
        condition,
        gender,
        doctor: doctorFilter,
        from,
        to,
        sort,
        page,
        limit,
      });

      if (current !== requestId.current) {
        return;
      }

      setPatients(result.items);
      setMeta(result.meta);
    } catch (caught) {
      if (current !== requestId.current) {
        return;
      }

      setError(
        caught instanceof ApiError
          ? caught.message
          : "Could not load patients. Please try again.",
      );
    } finally {
      if (current === requestId.current) {
        setLoading(false);
      }
    }
  }, [
    ready,
    debouncedSearch,
    condition,
    gender,
    doctorFilter,
    from,
    to,
    sort,
    page,
    limit,
  ]);

  useEffect(() => {
    void loadPatients();
  }, [loadPatients]);

  useEffect(() => {
    if (!ready) {
      return;
    }

    doctorApi
      .list({ page: 1, limit: 50 })
      .then((result) => setDoctors(result.items))
      .catch(() => setDoctors([]));
  }, [ready]);

  const openEdit = useCallback((patient: Patient) => {
    setEditing(patient);
    setEditError(null);
    setEditForm({
      name: patient.name,
      email: patient.email,
      phone: patient.phone,
      age: patient.age,
      gender: patient.gender,
      condition: patient.condition,
      notes: patient.notes,
    });
  }, []);

  /**
   * Deep link from a doctor's page (`/patients?patient=<id>`). The record may
   * not be on the current page, so it is fetched by id and opened in the same
   * edit dialog the row actions use.
   */
  useEffect(() => {
    if (!ready || !deepLinkId) {
      return;
    }

    let active = true;

    patientApi
      .get(deepLinkId)
      .then((result) => {
        if (active) {
          openEdit(result.patient);
        }
      })
      .catch(() => {
        // A stale link simply does not open a dialog.
      });

    return () => {
      active = false;
    };
  }, [ready, deepLinkId, openEdit]);

  /**
   * A patient is always created through a doctor's endpoint, so the dialog
   * asks which doctor first (`POST /doctors/:id/patients`).
   */
  const onAddPatient = async () => {
    setAddError(null);

    if (!addDoctor) {
      setAddError("Choose the doctor this patient belongs to.");
      return;
    }

    setAdding(true);

    try {
      await doctorApi.addPatient(addDoctor, addForm);
      setAddOpen(false);
      setAddForm({ name: "", email: "", phone: "" });
      setAddDoctor("");
      setPage(1);
      await loadPatients();
    } catch (caught) {
      setAddError(
        caught instanceof ApiError
          ? caught.message
          : "Could not add the patient.",
      );
    } finally {
      setAdding(false);
    }
  };

  const onSaveEdit = async () => {
    if (!editing) {
      return;
    }

    setEditError(null);
    setSavingEdit(true);

    try {
      await patientApi.update(editing.id, editForm);
      setEditing(null);
      await loadPatients();
    } catch (caught) {
      setEditError(
        caught instanceof ApiError
          ? caught.message
          : "Could not update the patient.",
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const onDelete = async (patient: Patient) => {
    if (!window.confirm(`Delete ${patient.name}? This cannot be undone.`)) {
      return;
    }

    setError(null);

    try {
      await patientApi.remove(patient.id);
      const nextPage = patients.length === 1 && page > 1 ? page - 1 : page;

      setPage(nextPage);
      await loadPatients();
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Could not delete the patient.",
      );
    }
  };

  const hasActiveFilters = Boolean(
    search || condition || gender || doctorFilter || from || to || sort,
  );

  const clearFilters = () => {
    setSearch("");
    setCondition("");
    setGender("");
    setDoctorFilter("");
    setFrom("");
    setTo("");
    setSort("");
    setPage(1);
  };

  const doctorOptions = doctors.map((doctor) => ({
    value: doctor.id,
    label: `${doctor.name} — ${doctor.specialization}`,
  }));

  return (
    <>
      <PageHeader
        title="Patients"
        description="Every patient across the practice."
        action={
          <ActionButton
            icon={<PlusIcon className="h-4 w-4" />}
            onClick={() => setAddOpen(true)}
          >
            Add Patient
          </ActionButton>
        }
      />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name, condition, email…"
        onClear={clearFilters}
        hasActiveFilters={hasActiveFilters}
      >
        <FilterField label="Condition" className="md:w-36">
          <FilterSelect
            name="filter-condition"
            placeholder="All"
            value={condition}
            options={CONDITION_OPTIONS}
            onChange={(value) => {
              setCondition(value);
              setPage(1);
            }}
          />
        </FilterField>

        <FilterField label="Doctor" className="md:w-48">
          <FilterSelect
            name="filter-doctor"
            placeholder="All"
            value={doctorFilter}
            options={doctorOptions}
            onChange={(value) => {
              setDoctorFilter(value);
              setPage(1);
            }}
          />
        </FilterField>

        <FilterField label="Gender" className="md:w-32">
          <FilterSelect
            name="filter-gender"
            placeholder="Any"
            value={gender}
            options={GENDER_OPTIONS}
            onChange={(value) => {
              setGender(value);
              setPage(1);
            }}
          />
        </FilterField>

        <FilterField label="From" className="md:w-36">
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

        <FilterField label="To" className="md:w-36">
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
            options={SORT_OPTIONS}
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
        ) : patients.length === 0 ? (
          <EmptyState
            icon={<UsersIcon className="h-5 w-5" />}
            title="No patients found"
            description={
              hasActiveFilters
                ? "No patient matches these filters. Try a different search or clear them."
                : "Patients are added from a doctor's page."
            }
            action={
              hasActiveFilters ? (
                <ActionButton variant="secondary" onClick={clearFilters}>
                  Clear filters
                </ActionButton>
              ) : undefined
            }
          />
        ) : (
          <>
            <ul className="divide-y divide-line">
              {patients.map((patient) => (
                <ListRow
                  key={patient.id}
                  onActivate={() => openEdit(patient)}
                  label={`Edit ${patient.name}`}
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
                      <span className="whitespace-nowrap">{patient.phone}</span>
                      <span
                        aria-hidden
                        className="hidden text-slate-300 sm:inline"
                      >
                        •
                      </span>
                      <span className="hidden truncate sm:inline">
                        {patient.email}
                      </span>
                      <span className="rounded-md bg-slate-50 px-1.5 py-0.5 text-[11px] text-muted ring-1 ring-inset ring-line">
                        {patient.doctorName ?? "Unassigned"}
                      </span>
                    </>
                  }
                  trailingText={`Added ${formatDate(patient.createdAt)}`}
                  actions={
                    <>
                      <RowAction
                        label={`Edit ${patient.name}`}
                        icon={<PencilIcon className="h-4 w-4" />}
                        onClick={() => openEdit(patient)}
                      />
                      <RowAction
                        label={`Delete ${patient.name}`}
                        tone="danger"
                        icon={<TrashIcon className="h-4 w-4" />}
                        onClick={() => void onDelete(patient)}
                      />
                    </>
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
        open={editing !== null}
        title={editing ? `Edit ${editing.name}` : "Edit patient"}
        description={
          editing?.doctorName
            ? `Currently with ${editing.doctorName}`
            : undefined
        }
        onClose={() => setEditing(null)}
        size="lg"
        footer={
          <>
            <ActionButton variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </ActionButton>
            <ActionButton loading={savingEdit} onClick={onSaveEdit}>
              Save changes
            </ActionButton>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {editError ? (
            <div className="sm:col-span-2">
              <Alert tone="error">{editError}</Alert>
            </div>
          ) : null}

          <Field
            label="Name"
            name="edit-name"
            value={editForm.name}
            onChange={(event) =>
              setEditForm((current) => ({
                ...current,
                name: event.target.value,
              }))
            }
            required
          />
          <Field
            label="Email"
            name="edit-email"
            type="email"
            value={editForm.email}
            onChange={(event) =>
              setEditForm((current) => ({
                ...current,
                email: event.target.value,
              }))
            }
            required
          />
          <Field
            label="Phone"
            name="edit-phone"
            value={editForm.phone}
            onChange={(event) =>
              setEditForm((current) => ({
                ...current,
                phone: event.target.value,
              }))
            }
            required
          />
          <Field
            label="Age"
            name="edit-age"
            type="number"
            min={0}
            max={120}
            value={editForm.age ?? ""}
            onChange={(event) =>
              setEditForm((current) => ({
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
            name="edit-gender"
            placeholder="Not specified"
            value={editForm.gender ?? ""}
            options={GENDER_OPTIONS}
            onChange={(event) =>
              setEditForm((current) => ({
                ...current,
                gender: (event.target.value || undefined) as
                  | Gender
                  | undefined,
              }))
            }
          />
          <SelectField
            label="Condition"
            name="edit-condition"
            placeholder="General"
            value={editForm.condition ?? ""}
            options={CONDITION_OPTIONS}
            onChange={(event) =>
              setEditForm((current) => ({
                ...current,
                condition: (event.target.value || undefined) as
                  | DoctorCondition
                  | undefined,
              }))
            }
          />
          <div className="sm:col-span-2">
            <Field
              label="Notes"
              name="edit-notes"
              value={editForm.notes ?? ""}
              onChange={(event) =>
                setEditForm((current) => ({
                  ...current,
                  notes: event.target.value,
                }))
              }
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={addOpen}
        title="Add patient"
        description="Patients are registered under a doctor."
        onClose={() => setAddOpen(false)}
        size="lg"
        footer={
          <>
            <ActionButton variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </ActionButton>
            <ActionButton loading={adding} onClick={onAddPatient}>
              Add patient
            </ActionButton>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {addError ? (
            <div className="sm:col-span-2">
              <Alert tone="error">{addError}</Alert>
            </div>
          ) : null}

          <div className="sm:col-span-2">
            <SelectField
              label="Doctor"
              name="add-doctor"
              placeholder="Select a doctor"
              value={addDoctor}
              options={doctorOptions}
              onChange={(event) => setAddDoctor(event.target.value)}
              required
            />
          </div>

          <Field
            label="Name"
            name="add-name"
            value={addForm.name}
            onChange={(event) =>
              setAddForm((current) => ({
                ...current,
                name: event.target.value,
              }))
            }
            required
          />
          <Field
            label="Email"
            name="add-email"
            type="email"
            value={addForm.email}
            onChange={(event) =>
              setAddForm((current) => ({
                ...current,
                email: event.target.value,
              }))
            }
            required
          />
          <Field
            label="Phone"
            name="add-phone"
            value={addForm.phone}
            onChange={(event) =>
              setAddForm((current) => ({
                ...current,
                phone: event.target.value,
              }))
            }
            required
          />
          <Field
            label="Age"
            name="add-age"
            type="number"
            min={0}
            max={120}
            value={addForm.age ?? ""}
            onChange={(event) =>
              setAddForm((current) => ({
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
            name="add-gender"
            placeholder="Not specified"
            value={addForm.gender ?? ""}
            options={GENDER_OPTIONS}
            onChange={(event) =>
              setAddForm((current) => ({
                ...current,
                gender: (event.target.value || undefined) as
                  | Gender
                  | undefined,
              }))
            }
          />
          <SelectField
            label="Condition"
            name="add-condition"
            placeholder="General"
            value={addForm.condition ?? ""}
            options={CONDITION_OPTIONS}
            onChange={(event) =>
              setAddForm((current) => ({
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
};

export default function PatientsPage() {
  return (
    <Suspense fallback={<SkeletonList rows={6} />}>
      <PatientsPageInner />
    </Suspense>
  );
}
