export interface DailyRegistration {
  /** ISO date, e.g. 2026-12-10 */
  date: string;
  doctors: number;
  patients: number;
}

export interface DoctorLoad {
  doctorId: string;
  name: string;
  specialization: string;
  hospital: string;
  patientCount: number;
}

export interface ConditionSlice {
  condition: string;
  count: number;
}

export interface GenderSlice {
  gender: string;
  count: number;
}

export interface SpecializationSlice {
  specialization: string;
  doctors: number;
  patients: number;
}

export interface RecentPatient {
  id: string;
  name: string;
  condition?: string;
  doctorName?: string;
  createdAt: string;
}

export interface AnalyticsOverview {
  totals: {
    doctors: number;
    patients: number;
    activeDoctors: number;
    specializations: number;
    averagePatientsPerDoctor: number;
    /** Doctors created in the last 30 days. */
    doctorsLast30Days: number;
    /** Patients created in the last 30 days. */
    patientsLast30Days: number;
  };
  /** Registrations per day for the requested window, oldest first. */
  dailyRegistrations: DailyRegistration[];
  /** Doctors with the most patients, highest first. */
  topDoctors: DoctorLoad[];
  /** Doctors with no patients registered yet. */
  unassignedDoctors: DoctorLoad[];
  conditionBreakdown: ConditionSlice[];
  genderBreakdown: GenderSlice[];
  specializationBreakdown: SpecializationSlice[];
  recentPatients: RecentPatient[];
  /** Patients split into age bands. */
  ageDistribution: Array<{ band: string; count: number }>;
  generatedAt: string;
}
