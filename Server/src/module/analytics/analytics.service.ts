import { Doctor } from "../doctor/doctor.model.js";
import { Patient } from "../patient/patient.model.js";
import type {
  AnalyticsOverview,
  ConditionSlice,
  DailyRegistration,
  DoctorLoad,
  GenderSlice,
  RecentPatient,
  SpecializationSlice,
} from "./analytics.interface.js";

const DEFAULT_DAYS = 14;
const DEFAULT_TOP = 6;
const CACHE_TTL_MS = 30_000;

/**
 * GMT keeps day buckets stable regardless of the server's local timezone.
 * The client only renders the labels, so one fixed zone avoids the same
 * registration landing in two different buckets.
 */
const DATE_FORMAT = "%Y-%m-%d";

interface CacheEntry {
  expiresAt: number;
  value: AnalyticsOverview;
}

const cache = new Map<string, CacheEntry>();

const dayKey = (date: Date): string => date.toISOString().slice(0, 10);

const startOfUtcDay = (daysAgo: number): Date => {
  const now = new Date();
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );

  start.setUTCDate(start.getUTCDate() - daysAgo);

  return start;
};

/** Fills the gaps between active days so the chart has no holes. */
const fillDailySeries = (
  days: number,
  doctors: Array<{ _id: string; count: number }>,
  patients: Array<{ _id: string; count: number }>,
): DailyRegistration[] => {
  const doctorMap = new Map(doctors.map((row) => [row._id, row.count]));
  const patientMap = new Map(patients.map((row) => [row._id, row.count]));

  return Array.from({ length: days }, (_, index) => {
    const date = dayKey(startOfUtcDay(days - 1 - index));

    return {
      date,
      doctors: doctorMap.get(date) ?? 0,
      patients: patientMap.get(date) ?? 0,
    };
  });
};

/**
 * Single round trip with `$facet`, so the dashboard never fans out into a
 * dozen queries. Each facet is index-backed (`patients.doctor`,
 * `patients.createdAt`, `doctors.createdAt`).
 */
const aggregateTotals = async (
  windowStart: Date,
  recentStart: Date,
): Promise<{
  doctorTotals: Array<{ total: number; active: number; recent: number }>;
  patientTotals: Array<{ total: number; recent: number }>;
  doctorDaily: Array<{ _id: string; count: number }>;
  patientDaily: Array<{ _id: string; count: number }>;
}> => {
  const [doctorFacet] = await Doctor.aggregate<{
    totals: Array<{ total: number; active: number; recent: number }>;
    daily: Array<{ _id: string; count: number }>;
  }>([
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              active: { $sum: { $cond: ["$isActive", 1, 0] } },
              recent: {
                $sum: {
                  $cond: [{ $gte: ["$createdAt", recentStart] }, 1, 0],
                },
              },
            },
          },
          { $project: { _id: 0 } },
        ],
        daily: [
          { $match: { createdAt: { $gte: windowStart } } },
          {
            $group: {
              _id: {
                $dateToString: { format: DATE_FORMAT, date: "$createdAt" },
              },
              count: { $sum: 1 },
            },
          },
        ],
      },
    },
  ]);

  const [patientFacet] = await Patient.aggregate<{
    totals: Array<{ total: number; recent: number }>;
    daily: Array<{ _id: string; count: number }>;
  }>([
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              recent: {
                $sum: {
                  $cond: [{ $gte: ["$createdAt", recentStart] }, 1, 0],
                },
              },
            },
          },
          { $project: { _id: 0 } },
        ],
        daily: [
          { $match: { createdAt: { $gte: windowStart } } },
          {
            $group: {
              _id: {
                $dateToString: { format: DATE_FORMAT, date: "$createdAt" },
              },
              count: { $sum: 1 },
            },
          },
        ],
      },
    },
  ]);

  return {
    doctorTotals: doctorFacet?.totals ?? [],
    patientTotals: patientFacet?.totals ?? [],
    doctorDaily: doctorFacet?.daily ?? [],
    patientDaily: patientFacet?.daily ?? [],
  };
};

/**
 * Busiest doctors: `$group` on `patients.doctor` is index-backed and `$limit`
 * runs before the doctor lookup, so the work stays proportional to `top`
 * instead of the whole register.
 */
const aggregateTopDoctors = async (top: number): Promise<DoctorLoad[]> => {
  const busiest = await Patient.aggregate<{ _id: unknown; count: number }>([
    { $group: { _id: "$doctor", count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: top },
  ]);

  const doctors = await Doctor.find({
    _id: { $in: busiest.map((row) => row._id) },
  })
    .select("name specialization hospital")
    .lean();

  const doctorById = new Map(
    doctors.map((doctor) => [String(doctor._id), doctor]),
  );

  return busiest
    .map((row) => {
      const doctor = doctorById.get(String(row._id));

      if (!doctor) {
        return null;
      }

      return {
        doctorId: String(doctor._id),
        name: doctor.name,
        specialization: doctor.specialization,
        hospital: doctor.hospital,
        patientCount: row.count,
      };
    })
    .filter((row): row is DoctorLoad => row !== null);
};

/** Doctors with no patients, capped early so idle registers stay cheap. */
const aggregateUnassignedDoctors = async (
  limit: number,
): Promise<DoctorLoad[]> => {
  const rows = await Doctor.aggregate<{
    _id: unknown;
    name: string;
    specialization: string;
    hospital: string;
  }>([
    {
      $lookup: {
        from: "patients",
        localField: "_id",
        foreignField: "doctor",
        as: "patientDocs",
        pipeline: [{ $limit: 1 }, { $project: { _id: 1 } }],
      },
    },
    { $match: { patientDocs: { $size: 0 } } },
    { $sort: { name: 1 } },
    { $limit: limit },
    { $project: { patientDocs: 0 } },
  ]);

  return rows.map((doctor) => ({
    doctorId: String(doctor._id),
    name: doctor.name,
    specialization: doctor.specialization,
    hospital: doctor.hospital,
    patientCount: 0,
  }));
};

const aggregatePatientSlices = async (): Promise<{
  conditions: ConditionSlice[];
  genders: GenderSlice[];
  ages: Array<{ band: string; count: number }>;
}> => {
  const [facets] = await Patient.aggregate<{
    conditions: Array<{ _id: string; count: number }>;
    genders: Array<{ _id: string; count: number }>;
    ages: Array<{ _id: string; count: number }>;
  }>([
    {
      $facet: {
        conditions: [
          { $group: { _id: "$condition", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ],
        genders: [{ $group: { _id: "$gender", count: { $sum: 1 } } }],
        ages: [
          {
            $bucket: {
              groupBy: "$age",
              boundaries: [0, 18, 30, 45, 60, 121],
              default: "unknown",
              output: { count: { $sum: 1 } },
            },
          },
        ],
      },
    },
  ]);

  const bands: Record<string, string> = {
    "0": "0–17",
    "18": "18–29",
    "30": "30–44",
    "45": "45–59",
    "60": "60+",
    unknown: "Not set",
  };

  const order = ["0–17", "18–29", "30–44", "45–59", "60+", "Not set"];

  return {
    conditions: (facets?.conditions ?? []).map((row) => ({
      condition: row._id ?? "general",
      count: row.count,
    })),
    genders: (facets?.genders ?? []).map((row) => ({
      gender: row._id ?? "unknown",
      count: row.count,
    })),
    ages: (facets?.ages ?? [])
      .map((row) => ({
        band: bands[String(row._id)] ?? "Not set",
        count: row.count,
      }))
      .sort((a, b) => order.indexOf(a.band) - order.indexOf(b.band)),
  };
};

const aggregateSpecializations = async (): Promise<SpecializationSlice[]> => {
  // Two cheap index-backed reads instead of a `$lookup`: group patients by
  // doctor on `patients.doctor`, then fold those counts into each specialty.
  const [doctors, perDoctor] = await Promise.all([
    Doctor.aggregate<{ _id: string; doctors: number }>([
      { $group: { _id: "$specialization", doctors: { $sum: 1 } } },
    ]),
    Patient.aggregate<{ _id: unknown; count: number }>([
      { $group: { _id: "$doctor", count: { $sum: 1 } } },
    ]),
  ]);

  const doctorIds = perDoctor.map((row) => row._id);
  const specializations = await Doctor.find({ _id: { $in: doctorIds } })
    .select("specialization")
    .lean();

  const specialtyById = new Map(
    specializations.map((doctor) => [String(doctor._id), doctor.specialization]),
  );

  const patientsBySpecialization = new Map<string, number>();

  for (const row of perDoctor) {
    const specialization = specialtyById.get(String(row._id));

    if (!specialization) {
      continue;
    }

    patientsBySpecialization.set(
      specialization,
      (patientsBySpecialization.get(specialization) ?? 0) + row.count,
    );
  }

  return doctors
    .map((row) => ({
      specialization: row._id,
      doctors: row.doctors,
      patients: patientsBySpecialization.get(row._id) ?? 0,
    }))
    .sort(
      (a, b) =>
        b.doctors - a.doctors ||
        a.specialization.localeCompare(b.specialization),
    );
};

const loadRecentPatients = async (): Promise<RecentPatient[]> => {
  const patients = await Patient.find()
    .select("name condition doctor createdAt")
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  const doctors = await Doctor.find({
    _id: { $in: patients.map((patient) => patient.doctor) },
  })
    .select("name")
    .lean();

  const nameById = new Map(doctors.map((doctor) => [String(doctor._id), doctor.name]));

  return patients.map((patient) => {
    const doctorName = nameById.get(String(patient.doctor));

    return {
      id: String(patient._id),
      name: patient.name,
      ...(patient.condition ? { condition: patient.condition } : {}),
      ...(doctorName ? { doctorName } : {}),
      createdAt: (patient.createdAt ?? new Date()).toISOString(),
    };
  });
};

export const getAnalyticsOverview = async (
  days: number = DEFAULT_DAYS,
  top: number = DEFAULT_TOP,
): Promise<AnalyticsOverview> => {
  const cacheKey = `${days}:${top}`;
  const cached = cache.get(cacheKey);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const windowStart = startOfUtcDay(days - 1);
  const recentStart = startOfUtcDay(29);

  const [totals, topDoctors, unassignedDoctors, slices, specializations, recentPatients] =
    await Promise.all([
      aggregateTotals(windowStart, recentStart),
      aggregateTopDoctors(top),
      aggregateUnassignedDoctors(5),
      aggregatePatientSlices(),
      aggregateSpecializations(),
      loadRecentPatients(),
    ]);

  const totalDoctors = totals.doctorTotals[0]?.total ?? 0;
  const totalPatients = totals.patientTotals[0]?.total ?? 0;
  const activeDoctors = totals.doctorTotals[0]?.active ?? 0;

  const overview: AnalyticsOverview = {
    totals: {
      doctors: totalDoctors,
      patients: totalPatients,
      activeDoctors,
      specializations: new Set(
        specializations.map((row) => row.specialization).filter(Boolean),
      ).size,
      averagePatientsPerDoctor:
        totalDoctors === 0
          ? 0
          : Math.round((totalPatients / totalDoctors) * 10) / 10,
      doctorsLast30Days: totals.doctorTotals[0]?.recent ?? 0,
      patientsLast30Days: totals.patientTotals[0]?.recent ?? 0,
    },
    dailyRegistrations: fillDailySeries(
      days,
      totals.doctorDaily,
      totals.patientDaily,
    ),
    topDoctors,
    unassignedDoctors,
    conditionBreakdown: slices.conditions,
    genderBreakdown: slices.genders,
    specializationBreakdown: specializations,
    recentPatients,
    ageDistribution: slices.ages,
    generatedAt: new Date().toISOString(),
  };

  cache.set(cacheKey, {
    value: overview,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });

  return overview;
};

/** Test helper: drops the in-process cache between runs. */
export const clearAnalyticsCache = (): void => {
  cache.clear();
};
