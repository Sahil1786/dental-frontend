const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "https://dental-backend-00fw.onrender.com/api/v1";

export type AppUser = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  doctorId: string | null;
  clinic: { id: string; name: string; slug: string } | null;
  roles: { code: string; name: string }[];
};

export type StaffInvite = {
  user: { id: string; fullName: string; email: string; role: string };
  activationUrl: string;
  expiresAt: string;
};

export type ClinicDoctor = {
  id: string;
  specialization: string | null;
  registrationNumber: string | null;
  consultationDuration: number;
  prescriptionAccentColor: string | null;
  prescriptionFooter: string | null;
  user: { fullName: string; phone: string | null };
};

export type ClinicSettings = {
  name: string;
  brandName: string;
  logoUrl: string;
  phone: string;
  email: string;
  address: string;
  timezone: string;
};

export type DoctorProfile = {
  id: string;
  specialization: string;
  registrationNumber: string;
  consultationDuration: number;
  prescriptionAccentColor: string;
  prescriptionFooter: string;
  user: { fullName: string; phone: string };
};

export type DoctorProfileInput = {
  fullName: string;
  phone: string;
  specialization: string;
  registrationNumber: string;
  consultationDuration: number;
  prescriptionAccentColor: string;
  prescriptionFooter: string;
};

export type AdminProfile = Pick<AppUser, "fullName" | "email" | "phone">;

export type AdminOverview = {
  totalPatients: number;
  revenue: { currency: string; totalMinor: number; cashMinor: number; onlineMinor: number; otherMinor: number }[];
  outstanding: {
    currencies: { currency: string; totalMinor: number; patientCount: number }[];
    patients: {
      patientId: string;
      patientNumber: string;
      fullName: string;
      mobile: string;
      currency: string;
      amountMinor: number;
      invoiceCount: number;
    }[];
    hasMorePatients: boolean;
    invoices: {
      id: string;
      invoiceNumber: string;
      currency: string;
      dueAt: string | null;
      remainingMinor: number;
      patient: { id: string; patientNumber: string; fullName: string; mobile: string };
    }[];
    hasMoreInvoices: boolean;
  };
  appointments: { total: number; byStatus: { status: string; count: number }[] };
  doctors: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    specialization: string | null;
    registrationNumber: string | null;
    isAvailable: boolean;
    patientCount: number;
    appointmentCount: number;
    pendingBookings: number;
  }[];
  recentBookings: {
    id: string;
    startsAt: string;
    status: string;
    reason: string | null;
    patient: { id: string; patientNumber: string; fullName: string; mobile: string };
    doctorName: string;
  }[];
};

export type ClinicMedication = {
  id: string;
  name: string;
  strength: string | null;
  form: string | null;
};

export type ClinicInvoice = {
  id: string;
  invoiceNumber: string;
  status: string;
  currency: string;
  totalMinor: number;
  remainingMinor: number;
  issuedAt: string | null;
  dueAt: string | null;
  items: {
    id: string;
    description: string;
    quantityHundredths: number;
    unitPriceMinor: number;
    lineTotalMinor: number;
  }[];
};

export type ClinicPatient = {
  id: string;
  patientNumber: string;
  fullName: string;
  mobile: string;
  assignments: { doctor: { user: { fullName: string } } }[];
};

export type NewPatient = Pick<ClinicPatient, "id" | "patientNumber" | "fullName" | "mobile">;

export type PublicDoctor = {
  id: string;
  specialization: string | null;
  registrationNumber: string | null;
  consultationDuration: number;
  availabilities: { dayOfWeek: number; startTime: string; endTime: string }[];
  user: { fullName: string; phone: string | null };
};

export type AppointmentSlot = {
  startsAt: string;
  endsAt: string;
  localTime: string;
};

export type ClinicAppointment = {
  id: string;
  startsAt: string;
  endsAt: string;
  status: string;
  patient: { id: string; patientNumber: string; fullName: string; mobile: string };
  doctor: { user: { fullName: string } };
  queueTokens: { tokenNumber: number; status: string }[];
};

export type PatientPortal = {
  clinic: {
    name: string;
    brandName: string;
    logoUrl: string | null;
    phone: string | null;
    address: string | null;
    timezone: string;
  };
  patient: { id: string; patientNumber: string; fullName: string; mobile: string };
  doctors: { name: string; specialization: string | null; isCurrent: boolean; startedAt: string; endedAt: string | null }[];
  appointments: {
    id: string;
    startsAt: string;
    endsAt: string;
    status: string;
    doctor: { user: { fullName: string } };
    queueTokens: { tokenNumber: number; status: string }[];
  }[];
  medicalHistory: { id: string; category: string; details: unknown; recordedAt: string }[];
  diagnoses: { id: string; description: string; diagnosedAt: string; doctor: { user: { fullName: string } } }[];
  dentalChart: { toothConditions: ToothCondition[] } | null;
  treatmentPlans: {
    id: string;
    title: string;
    notes: string | null;
    status: string;
    proposedAt: string;
    doctor: { user: { fullName: string } };
    items: { id: string; description: string; toothNumber: number | null; unitPriceMinor: number }[];
  }[];
  treatmentSessions: {
    id: string;
    startedAt: string;
    endedAt: string | null;
    notes: string | null;
    doctor: { user: { fullName: string } };
    treatment: { name: string } | null;
  }[];
  prescriptions: {
    id: string;
    issuedAt: string;
    notes: string | null;
    doctor: { user: { fullName: string } };
    items: { id: string; medicationName: string; dosage: string | null; frequency: string | null; duration: string | null; instructions: string | null }[];
  }[];
  invoices: {
    id: string;
    invoiceNumber: string;
    currency: string;
    totalMinor: number;
    remainingMinor: number;
    dueAt: string | null;
    items: { id: string; description: string; lineTotalMinor: number }[];
  }[];
};

export type PrintablePrescription = {
  id: string;
  issuedAt: string;
  notes: string | null;
  patient: {
    id: string;
    patientNumber: string;
    fullName: string;
    mobile: string;
    dateOfBirth: string | null;
    gender: string | null;
  };
  clinic: {
    name: string;
    brandName: string | null;
    logoUrl: string | null;
    phone: string | null;
    email: string | null;
    address: string | null;
  };
  doctor: {
    specialization: string | null;
    registrationNumber: string | null;
    prescriptionAccentColor: string | null;
    prescriptionFooter: string | null;
    user: { fullName: string; phone: string | null };
  };
  items: {
    id: string;
    medicationId: string | null;
    medicationName: string;
    dosage: string | null;
    frequency: string | null;
    duration: string | null;
    instructions: string | null;
  }[];
};

export type PatientAuthSession = {
  patientExists: boolean;
  requiresClinicAssistance: boolean;
};

export type ToothCondition = {
  id: string;
  toothNumber: number;
  condition: string;
  surface: string | null;
  notes: string | null;
  recordedAt: string;
  recordedBy: { fullName: string };
};

export type PatientDentalChart = {
  patient: { id: string; patientNumber: string; fullName: string };
  chart: { toothConditions: ToothCondition[] } | null;
};

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    }
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const result: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof result === "object" &&
      result !== null &&
      "error" in result &&
      typeof result.error === "string"
        ? result.error
        : `Request failed with status ${response.status}.`;
    throw new ApiError(message, response.status);
  }
  return result as T;
}

export async function getCurrentUser(): Promise<AppUser> {
  const result = await request<{ user: AppUser }>("/auth/me");
  return result.user;
}

export async function login(email: string, password: string): Promise<AppUser> {
  const result = await request<{ user: AppUser }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password })
  });
  return result.user;
}

export async function saveAdminProfile(input: {
  fullName: string;
  email: string;
  phone: string;
  currentPassword?: string;
  newPassword?: string;
}): Promise<AdminProfile> {
  const result = await request<{ profile: AdminProfile }>("/admin/profile", {
    method: "PATCH",
    body: JSON.stringify(input)
  });
  return result.profile;
}

export function getAdminOverview(): Promise<AdminOverview> {
  return request("/admin/overview");
}

export function recordCashPayment(invoiceId: string, amountMinor: number): Promise<{ remainingMinor: number }> {
  return request(`/admin/invoices/${encodeURIComponent(invoiceId)}/cash-payment`, {
    method: "POST",
    body: JSON.stringify({ amountMinor })
  });
}

export function logout(): Promise<void> {
  return request("/auth/logout", { method: "POST" });
}

export function activateAccount(token: string, password: string): Promise<void> {
  return request("/auth/activate", {
    method: "POST",
    body: JSON.stringify({ token, password })
  });
}

export function createStaffInvite(input: {
  fullName: string;
  email: string;
  role: "DOCTOR" | "RECEPTIONIST";
  specialization?: string;
  registrationNumber?: string;
  consultationDuration?: number;
}): Promise<StaffInvite> {
  return request("/admin/staff-invites", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function getDoctors(): Promise<ClinicDoctor[]> {
  const result = await request<{ doctors: ClinicDoctor[] }>("/doctors");
  return result.doctors;
}

export async function getPatients(search = ""): Promise<ClinicPatient[]> {
  const query = search ? `?search=${encodeURIComponent(search)}` : "";
  const result = await request<{ patients: ClinicPatient[] }>(`/patients${query}`);
  return result.patients;
}

export async function createPatient(input: {
  fullName: string;
  mobile: string;
  email?: string;
  dateOfBirth?: string;
  doctorId?: string;
}): Promise<NewPatient> {
  const result = await request<{ patient: NewPatient }>("/patients", {
    method: "POST",
    body: JSON.stringify(input)
  });
  return result.patient;
}

export async function getPatientDentalChart(patientId: string): Promise<PatientDentalChart> {
  return request(`/patients/${encodeURIComponent(patientId)}/dental-chart`);
}

export async function getMedications(): Promise<ClinicMedication[]> {
  const result = await request<{ medications: ClinicMedication[] }>("/medications");
  return result.medications;
}

export async function createMedication(input: {
  name: string;
  strength: string;
  form: string;
}): Promise<ClinicMedication> {
  const result = await request<{ medication: ClinicMedication }>("/medications", {
    method: "POST",
    body: JSON.stringify(input)
  });
  return result.medication;
}

export async function getPatientInvoices(patientId: string): Promise<ClinicInvoice[]> {
  const result = await request<{ invoices: ClinicInvoice[] }>(
    `/patients/${encodeURIComponent(patientId)}/invoices`
  );
  return result.invoices;
}

export async function createPatientInvoice(
  patientId: string,
  input: { dueAt?: string; items: { description: string; quantity: number; unitPriceMinor: number }[] }
): Promise<ClinicInvoice> {
  const result = await request<{ invoice: ClinicInvoice }>(
    `/patients/${encodeURIComponent(patientId)}/invoices`,
    { method: "POST", body: JSON.stringify(input) }
  );
  return result.invoice;
}

export async function addToothCondition(
  patientId: string,
  input: { toothNumber: number; condition: string; surface?: string; notes?: string }
): Promise<ToothCondition> {
  const result = await request<{ condition: ToothCondition }>(
    `/patients/${encodeURIComponent(patientId)}/dental-chart/conditions`,
    { method: "POST", body: JSON.stringify(input) }
  );
  return result.condition;
}

export async function getPublicDoctors(): Promise<{
  clinicName: string;
  brandName: string;
  logoUrl: string | null;
  phone: string | null;
  address: string | null;
  timezone: string;
  doctors: PublicDoctor[];
}> {
  return request("/public/doctors");
}

export async function getPublicAppointmentSlots(
  doctorId: string,
  date: string
): Promise<{ timezone: string; slots: AppointmentSlot[] }> {
  return request(`/public/appointment-slots?doctorId=${encodeURIComponent(doctorId)}&date=${encodeURIComponent(date)}`);
}

export function requestPatientCode(mobile: string, whatsappConsent: boolean): Promise<{ message: string }> {
  return request("/patient/auth/request-code", {
    method: "POST",
    body: JSON.stringify({ mobile, whatsappConsent })
  });
}

export function verifyPatientCode(mobile: string, code: string, patientNumber?: string): Promise<PatientAuthSession> {
  return request("/patient/auth/verify-code", {
    method: "POST",
    body: JSON.stringify({ mobile, code, ...(patientNumber ? { patientNumber } : {}) })
  });
}

export function getPatientAuthSession(): Promise<PatientAuthSession> {
  return request("/patient/auth/session");
}

export function getPatientPortal(): Promise<PatientPortal> {
  return request("/patient/portal");
}

export function logoutPatient(): Promise<void> {
  return request("/patient/auth/logout", { method: "POST" });
}

export function createPublicAppointment(input: {
  fullName: string;
  mobile: string;
  doctorId: string;
  startsAt: string;
  reason?: string;
}): Promise<{ appointment: { id: string; startsAt: string; endsAt: string; status: string; doctorName: string } }> {
  return request("/public/appointments", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export function createInvoicePaymentOrder(invoiceId: string): Promise<{
  keyId: string;
  orderId: string;
  amount: number;
  currency: string;
  invoiceNumber: string;
}> {
  return request(`/patient/invoices/${encodeURIComponent(invoiceId)}/payment-order`, { method: "POST" });
}

export function verifyInvoicePayment(input: {
  orderId: string;
  paymentId: string;
  signature: string;
}): Promise<{ status: "verified" }> {
  return request("/patient/payments/verify", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function getDoctorAvailability(
  doctorId: string
): Promise<{ dayOfWeek: number; startTime: string; endTime: string }[]> {
  const result = await request<{ availability: { dayOfWeek: number; startTime: string; endTime: string }[] }>(
    `/admin/doctors/${encodeURIComponent(doctorId)}/availability`
  );
  return result.availability;
}

export async function saveDoctorAvailability(
  doctorId: string,
  availability: { dayOfWeek: number; startTime: string; endTime: string }[]
): Promise<void> {
  await request(`/admin/doctors/${encodeURIComponent(doctorId)}/availability`, {
    method: "PUT",
    body: JSON.stringify({ availability })
  });
}

export async function getClinicSettings(): Promise<ClinicSettings> {
  const result = await request<{ settings: ClinicSettings }>("/admin/clinic-settings");
  return result.settings;
}

export async function saveClinicSettings(settings: ClinicSettings): Promise<ClinicSettings> {
  const result = await request<{ settings: ClinicSettings }>("/admin/clinic-settings", {
    method: "PUT",
    body: JSON.stringify(settings)
  });
  return result.settings;
}

export async function getDoctorProfile(doctorId: string): Promise<DoctorProfile> {
  const result = await request<{ profile: DoctorProfile }>(`/doctors/${encodeURIComponent(doctorId)}/profile`);
  return result.profile;
}

export async function saveDoctorProfile(doctorId: string, profile: DoctorProfileInput): Promise<DoctorProfile> {
  const result = await request<{ profile: DoctorProfile }>(`/doctors/${encodeURIComponent(doctorId)}/profile`, {
    method: "PUT",
    body: JSON.stringify(profile)
  });
  return result.profile;
}

export function checkInAppointment(appointmentId: string): Promise<{
  token: { tokenNumber: number; queueDate: string; status: string };
}> {
  return request(`/appointments/${encodeURIComponent(appointmentId)}/check-in`, { method: "POST" });
}

export async function getClinicAppointments(date: string): Promise<{ appointments: ClinicAppointment[]; timezone: string }> {
  return request(`/appointments?date=${encodeURIComponent(date)}`);
}

export async function updateAppointmentStatus(
  appointmentId: string,
  status: "CONFIRMED" | "CANCELLED"
): Promise<void> {
  await request(`/appointments/${encodeURIComponent(appointmentId)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status })
  });
}

export async function getPatientPrescriptions(patientId: string): Promise<{
  patient: Pick<ClinicPatient, "id" | "patientNumber" | "fullName" | "mobile">;
  prescriptions: PrintablePrescription[];
}> {
  return request(`/patients/${encodeURIComponent(patientId)}/prescriptions`);
}

export async function createPatientPrescription(
  patientId: string,
  input: {
    notes?: string;
    items: { medicationId?: string; medicationName: string; dosage?: string; frequency?: string; duration?: string; instructions?: string }[];
  }
): Promise<PrintablePrescription> {
  const result = await request<{ prescription: PrintablePrescription }>(
    `/patients/${encodeURIComponent(patientId)}/prescriptions`,
    { method: "POST", body: JSON.stringify(input) }
  );
  return result.prescription;
}
