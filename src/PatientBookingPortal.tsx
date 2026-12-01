import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  LogOut,
  MessageCircle,
  ShieldCheck,
  Stethoscope
} from "lucide-react";
import {
  ApiError,
  createInvoicePaymentOrder,
  createPublicAppointment,
  getPatientAuthSession,
  getPatientPortal,
  getPublicAppointmentSlots,
  getPublicDoctors,
  logoutPatient,
  requestPatientCode,
  verifyInvoicePayment,
  verifyPatientCode,
  type AppointmentSlot,
  type PatientPortal,
  type PublicDoctor
} from "./api";

type PatientStep = "verify-phone" | "verify-code" | "book" | "portal" | "help";

type RazorpayResult = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  prefill: { name: string; contact: string };
  modal: { ondismiss: () => void };
  handler: (result: RazorpayResult) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

export default function PatientBookingPortal({
  brandName,
  onBack,
  onClinicSignIn
}: {
  brandName: string;
  onBack: () => void;
  onClinicSignIn: () => void;
}) {
  const [step, setStep] = useState<PatientStep>("book");
  const [mobile, setMobile] = useState("");
  const [fullName, setFullName] = useState("");
  const [code, setCode] = useState("");
  const [patientNumber, setPatientNumber] = useState("");
  const [whatsappConsent, setWhatsappConsent] = useState(false);
  const [patientExists, setPatientExists] = useState(false);
  const [clinicName, setClinicName] = useState(brandName);
  const [clinicLogoUrl, setClinicLogoUrl] = useState<string | null>(null);
  const [clinicTimeZone, setClinicTimeZone] = useState("Asia/Kolkata");
  const [doctors, setDoctors] = useState<PublicDoctor[]>([]);
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState(getTodayInClinicTimeZone("Asia/Kolkata"));
  const [slots, setSlots] = useState<AppointmentSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [portal, setPortal] = useState<PatientPortal | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [payingInvoiceId, setPayingInvoiceId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const clinic = await getPublicDoctors();
        if (active) {
          setClinicName(clinic.brandName || clinic.clinicName);
          setClinicLogoUrl(clinic.logoUrl);
          setClinicTimeZone(clinic.timezone);
          setDate(getTodayInClinicTimeZone(clinic.timezone));
          setDoctors(clinic.doctors);
          setDoctorId(clinic.doctors[0]?.id ?? "");
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Public booking is unavailable.");
        }
      }

      try {
        const session = await getPatientAuthSession();
        if (!active) {
          return;
        }
        setPatientExists(session.patientExists);
        if (session.requiresClinicAssistance) {
          setStep("help");
        } else if (session.patientExists) {
          await loadPortal(active);
        } else {
          setStep("book");
        }
      } catch (sessionError) {
        if (active && (!(sessionError instanceof ApiError) || sessionError.status !== 401)) {
          setError(sessionError instanceof Error ? sessionError.message : "Could not check your patient session.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (step !== "book" || !doctorId || !date) {
      setSlots([]);
      setSelectedSlot("");
      return;
    }

    let active = true;
    setError("");
    setSelectedSlot("");
    void getPublicAppointmentSlots(doctorId, date)
      .then((result) => {
        if (active) {
          setSlots(result.slots);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setSlots([]);
          setError(loadError instanceof Error ? loadError.message : "Could not load appointment times.");
        }
      });

    return () => {
      active = false;
    };
  }, [step, doctorId, date]);

  async function loadPortal(active = true): Promise<void> {
    const data = await getPatientPortal();
    if (active) {
      setPortal(data);
      setPatientExists(true);
      setFullName(data.patient.fullName);
      setMobile(data.patient.mobile);
      setClinicName(data.clinic.brandName || data.clinic.name);
      setClinicLogoUrl(data.clinic.logoUrl);
      setClinicTimeZone(data.clinic.timezone);
      setStep("portal");
    }
  }

  async function handleRequestCode(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await requestPatientCode(mobile, whatsappConsent);
      setStep("verify-code");
      setNotice("If the number can be verified, a code has been sent to WhatsApp.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not request a verification code.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyCode(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const session = await verifyPatientCode(mobile, code, patientNumber.trim() || undefined);
      setPatientExists(session.patientExists);
      if (session.requiresClinicAssistance) {
        setStep("help");
      } else if (session.patientExists) {
        setNotice("Your clinic record is verified. Sign in to view your history.");
        await loadPortal();
      } else {
        setStep("book");
      }
    } catch (verifyError) {
      setError(verifyError instanceof Error ? verifyError.message : "Could not verify the code.");
    } finally {
      setBusy(false);
    }
  }

  async function handleBookAppointment(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const result = await createPublicAppointment({
        fullName: String(form.get("fullName")),
        mobile: String(form.get("mobile")),
        doctorId,
        startsAt: selectedSlot,
        reason: String(form.get("reason") ?? "") || undefined
      });
      setNotice(
        result.appointment.status === "PENDING"
          ? `Your appointment request with ${result.appointment.doctorName} was sent. The doctor will confirm it.`
          : `Appointment booked with ${result.appointment.doctorName}.`
      );
      setSelectedSlot("");
      setStep("book");
    } catch (bookingError) {
      setError(bookingError instanceof Error ? bookingError.message : "Could not book this appointment.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout(): Promise<void> {
    setError("");
    try {
      await logoutPatient();
      setPortal(null);
      setPatientExists(false);
      setFullName("");
      setMobile("");
      setCode("");
      setPatientNumber("");
      setStep("book");
      setNotice("You are signed out of your patient portal.");
    } catch (logoutError) {
      setError(logoutError instanceof Error ? logoutError.message : "Could not sign out.");
    }
  }

  async function handlePay(invoiceId: string): Promise<void> {
    if (!portal) {
      return;
    }
    setError("");
    setPayingInvoiceId(invoiceId);
    try {
      const order = await createInvoicePaymentOrder(invoiceId);
      await loadRazorpayScript();
      if (!window.Razorpay) {
        throw new Error("The secure payment window could not be loaded.");
      }
      const checkout = new window.Razorpay({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: portal.clinic.name,
        description: `Balance for invoice ${order.invoiceNumber}`,
        prefill: { name: portal.patient.fullName, contact: portal.patient.mobile },
        modal: { ondismiss: () => setPayingInvoiceId("") },
        handler: (result) => {
          void verifyInvoicePayment({
            orderId: result.razorpay_order_id,
            paymentId: result.razorpay_payment_id,
            signature: result.razorpay_signature
          })
            .then(async () => {
              setNotice("Payment verified. Your balance has been updated.");
              await loadPortal();
            })
            .catch((paymentError: unknown) => {
              setError(paymentError instanceof Error ? paymentError.message : "Payment verification failed.");
            })
            .finally(() => setPayingInvoiceId(""));
        }
      });
      checkout.open();
    } catch (paymentError) {
      setError(paymentError instanceof Error ? paymentError.message : "Could not start payment.");
      setPayingInvoiceId("");
    }
  }

  const maxDate = getDateOffsetInClinicTimeZone(90, clinicTimeZone);

  return (
    <main className="patient-portal-shell">
      <header className="patient-portal-topbar">
        <div className="brand">
          {clinicLogoUrl
            ? <img className="brand-logo" src={clinicLogoUrl} alt="" />
            : <span className="brand-mark"><Stethoscope size={19} /></span>}
          <span>{clinicName}</span>
        </div>
        <div className="patient-portal-nav">
          <button type="button" className="back-link" onClick={onBack}><ArrowLeft size={15} /> Home</button>
          <button
            type="button"
            className={`secondary-button patient-flow-tab ${step === "book" ? "active" : ""}`}
            aria-current={step === "book" ? "page" : undefined}
            onClick={() => { setError(""); setNotice(""); setStep("book"); }}
          >
            Book appointment
          </button>
          <button
            type="button"
            className={`secondary-button patient-flow-tab ${step !== "book" ? "active" : ""}`}
            aria-current={step !== "book" ? "page" : undefined}
            onClick={() => { setError(""); setNotice(""); setStep(portal ? "portal" : "verify-phone"); }}
          >
            Patient login
          </button>
          <button type="button" className="secondary-button" onClick={onClinicSignIn}>Clinic staff sign in</button>
          {portal && <button type="button" className="secondary-button" onClick={() => void handleLogout()}><LogOut size={15} /> Sign out</button>}
        </div>
      </header>

      {loading ? (
        <section className="patient-portal-card"><p className="muted-copy">Checking your secure patient session…</p></section>
      ) : step === "portal" && portal ? (
        <PatientDashboard
          portal={portal}
          error={error}
          notice={notice}
          payingInvoiceId={payingInvoiceId}
          onBook={() => { setError(""); setNotice(""); setStep("book"); }}
          onPay={(invoiceId) => void handlePay(invoiceId)}
        />
      ) : step === "help" ? (
        <section className="patient-portal-card" aria-labelledby="patient-help-title">
          <p className="eyebrow">SECURE RECORD MATCH</p>
          <h1 id="patient-help-title">Please contact your clinic</h1>
          <p className="muted-copy">We verified your phone, but more than one patient record uses it. The clinic must safely confirm which record belongs to you before showing private health information.</p>
          <button type="button" className="secondary-button" onClick={() => void handleLogout()}>Sign out</button>
        </section>
      ) : step === "verify-phone" ? (
        <section className="patient-portal-card" aria-labelledby="patient-book-title">
          <div className="booking-icon"><CalendarDays size={22} /></div>
          <p className="eyebrow">PATIENT APPOINTMENTS</p>
          <h1 id="patient-book-title">Book a visit or access your records</h1>
          <p className="muted-copy">Enter your details and choose a doctor and time. A doctor will confirm the appointment. Sign in separately to view private clinic records.</p>
          <form className="form-stack" onSubmit={(event) => void handleRequestCode(event)}>
            <label>
              WhatsApp number, including country code
              <input
                autoComplete="tel"
                type="tel"
                inputMode="tel"
                placeholder="+919876543210"
                value={mobile}
                onChange={(event) => setMobile(event.target.value)}
                minLength={8}
                maxLength={24}
                required
              />
            </label>
            <label className="consent-row">
              <input type="checkbox" checked={whatsappConsent} onChange={(event) => setWhatsappConsent(event.target.checked)} required />
              <span>I agree to receive the requested verification code and appointment service messages from this clinic on WhatsApp.</span>
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            {notice && <p className="success-message" role="status">{notice}</p>}
            <button type="submit" className="primary-button full-width" disabled={busy || !whatsappConsent}>
              <MessageCircle size={16} /> {busy ? "Sending code…" : "Continue with WhatsApp"}
            </button>
          </form>
          <p className="security-note"><ShieldCheck size={14} /> Your phone number is verified before any patient record is shown.</p>
        </section>
      ) : step === "verify-code" ? (
        <section className="patient-portal-card" aria-labelledby="patient-code-title">
          <p className="eyebrow">WHATSAPP VERIFICATION</p>
          <h1 id="patient-code-title">Enter your six-digit code</h1>
          <p className="muted-copy">Check WhatsApp for the verification code sent to {mobile}.</p>
          <form className="form-stack" onSubmit={(event) => void handleVerifyCode(event)}>
            <label>
              Verification code
              <input autoComplete="one-time-code" inputMode="numeric" name="code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} required />
            </label>
            <label>
              Case ID <span className="optional-label">If your mobile is shared across records</span>
              <input value={patientNumber} onChange={(event) => setPatientNumber(event.target.value.toUpperCase())} maxLength={32} />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            {notice && <p className="success-message" role="status">{notice}</p>}
            <button type="submit" className="primary-button full-width" disabled={busy || code.length !== 6}>
              {busy ? "Verifying…" : "Verify and continue"}
            </button>
            <button className="back-link" type="button" onClick={() => { setStep("verify-phone"); setError(""); setNotice(""); }}>Use a different number</button>
          </form>
        </section>
      ) : (
        <section className="patient-portal-card booking-card" aria-labelledby="appointment-booking-title">
          <div className="booking-icon"><CalendarDays size={22} /></div>
          <p className="eyebrow">{patientExists ? "YOUR NEXT VISIT" : "APPOINTMENT REQUEST"}</p>
          <h1 id="appointment-booking-title">Choose a doctor and time</h1>
          <p className="muted-copy">Appointment times are shown in {clinicTimeZone}. Your request is added to the patient record and remains pending until the doctor confirms it.</p>
          <form className="form-stack" onSubmit={(event) => void handleBookAppointment(event)}>
            <label>
              Patient full name
              <input
                autoComplete="name"
                name="fullName"
                minLength={2}
                maxLength={191}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                readOnly={Boolean(portal)}
                required
              />
            </label>
            <label>
              Mobile number, including country code
              <input
                autoComplete="tel"
                inputMode="tel"
                name="mobile"
                type="tel"
                placeholder="+919876543210"
                minLength={8}
                maxLength={24}
                value={mobile}
                onChange={(event) => setMobile(event.target.value)}
                readOnly={Boolean(portal)}
                required
              />
            </label>
            <label>
              Doctor
              <select value={doctorId} onChange={(event) => setDoctorId(event.target.value)} required>
                <option value="" disabled>Select a doctor</option>
                {doctors.map((doctor) => (
                  <option value={doctor.id} key={doctor.id}>
                    {doctor.user.fullName}{doctor.specialization ? ` · ${doctor.specialization}` : ""}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Appointment date
              <input type="date" value={date} min={getTodayInClinicTimeZone(clinicTimeZone)} max={maxDate} onChange={(event) => setDate(event.target.value)} required />
            </label>
            <fieldset className="booking-slots">
              <legend>Available times</legend>
              {slots.length ? (
                <div className="slot-grid">
                  {slots.map((slot) => (
                    <button
                      type="button"
                      key={slot.startsAt}
                      aria-pressed={selectedSlot === slot.startsAt}
                      className={`slot-button ${selectedSlot === slot.startsAt ? "selected" : ""}`}
                      onClick={() => setSelectedSlot(slot.startsAt)}
                    >
                      {slot.localTime}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="empty-copy">No available times for this date. Choose another day or doctor.</p>
              )}
            </fieldset>
            <label>
              Reason for visit <span className="optional-label">Optional</span>
              <input name="reason" maxLength={500} placeholder="Routine check-up" />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            {notice && <p className="success-message" role="status">{notice}</p>}
            <button type="submit" className="primary-button full-width" disabled={busy || !selectedSlot || doctors.length === 0}>
              {busy ? "Sending request…" : "Request appointment"}
            </button>
            <button type="button" className="back-link" onClick={() => { setError(""); setNotice(""); setStep(portal ? "portal" : "verify-phone"); }}>
              {portal ? "Back to patient portal" : "Already registered? Sign in to view records"}
            </button>
            {patientExists && <button type="button" className="back-link" onClick={() => { setStep("portal"); setError(""); setNotice(""); }}>Back to patient records</button>}
          </form>
        </section>
      )}
    </main>
  );
}

function PatientDashboard({
  portal,
  error,
  notice,
  payingInvoiceId,
  onBook,
  onPay
}: {
  portal: PatientPortal;
  error: string;
  notice: string;
  payingInvoiceId: string;
  onBook: () => void;
  onPay: (invoiceId: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<"overview" | "appointments" | "records" | "prescriptions" | "billing">("overview");
  const upcomingAppointments = portal.appointments.filter((appointment) =>
    new Date(appointment.startsAt) >= new Date() && appointment.status !== "CANCELLED"
  );
  const dueInvoices = portal.invoices.filter((invoice) => invoice.remainingMinor > 0);

  return (
    <div className="patient-dashboard">
      <section className="patient-dashboard-heading">
        <div>
          <p className="eyebrow">{portal.clinic.name} · PATIENT PORTAL</p>
          <h1>Welcome, {portal.patient.fullName}</h1>
          <p className="muted-copy">{portal.patient.patientNumber} · Verified phone {portal.patient.mobile}</p>
        </div>
        <button type="button" className="primary-button" onClick={onBook}><CalendarDays size={16} /> Book an appointment</button>
      </section>
      {error && <p className="form-error workspace-message" role="alert">{error}</p>}
      {notice && <p className="success-message workspace-message" role="status">{notice}</p>}

      <nav className="patient-dashboard-tabs" aria-label="Patient portal modules">
        {([
          ["overview", "Overview"],
          ["appointments", "Appointments"],
          ["records", "Health records"],
          ["prescriptions", "Prescriptions"],
          ["billing", "Billing"]
        ] as const).map(([id, label]) => (
          <button
            type="button"
            key={id}
            className={`patient-dashboard-tab ${activeTab === id ? "active" : ""}`}
            aria-current={activeTab === id ? "page" : undefined}
            onClick={() => setActiveTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {activeTab === "overview" && (
        <section className="patient-overview">
          <article className="patient-overview-card">
            <span>Upcoming appointments</span>
            <strong>{upcomingAppointments.length}</strong>
            <small>{upcomingAppointments[0]
              ? `${formatAppointmentDate(upcomingAppointments[0].startsAt, portal.clinic.timezone)} · Dr. ${upcomingAppointments[0].doctor.user.fullName}`
              : "No upcoming visits"}
            </small>
          </article>
          <article className="patient-overview-card">
            <span>Care team</span>
            <strong>{portal.doctors.length}</strong>
            <small>{portal.doctors[0]?.name ?? "Your dentist will appear here"}</small>
          </article>
          <article className="patient-overview-card">
            <span>Prescriptions</span>
            <strong>{portal.prescriptions.length}</strong>
            <small>Saved to your verified health record</small>
          </article>
          <article className="patient-overview-card">
            <span>Open invoices</span>
            <strong>{dueInvoices.length}</strong>
            <small>{dueInvoices.length ? "Review and pay securely in Billing" : "No balance due"}</small>
          </article>
        </section>
      )}

      <div className="portal-section-grid">
        {activeTab === "appointments" && (
          <>
            <PortalSection title="Your doctors" icon={<Stethoscope size={17} />}>
              {portal.doctors.length ? portal.doctors.map((doctor, index) => (
                <article className="portal-list-item" key={`${doctor.name}-${index}`}>
                  <strong>{doctor.name}{doctor.isCurrent ? <span className="current-label">Current</span> : ""}</strong>
                  <span>{doctor.specialization || "Dental care"}</span>
                  <small>{doctor.isCurrent ? "Current care team" : `Previous care · ${formatDate(doctor.startedAt, portal.clinic.timezone)}`}</small>
                </article>
              )) : <p className="empty-copy">A doctor will be assigned after your first visit.</p>}
            </PortalSection>

            <PortalSection title="Appointments" icon={<CalendarDays size={17} />}>
              {upcomingAppointments.length ? upcomingAppointments.map((appointment) => (
                <article className="portal-list-item" key={appointment.id}>
                  <strong>{formatAppointmentDate(appointment.startsAt, portal.clinic.timezone)}</strong>
                  <span>{appointment.doctor.user.fullName} · {formatLabel(appointment.status)}</span>
                  {appointment.queueTokens[0] && <small>Your check-in token: {appointment.queueTokens[0].tokenNumber}</small>}
                </article>
              )) : <p className="empty-copy">No upcoming appointments. Book a visit when you are ready.</p>}
              {portal.appointments.length > upcomingAppointments.length && (
                <details className="portal-history">
                  <summary>Previous appointments ({portal.appointments.length - upcomingAppointments.length})</summary>
                  {portal.appointments.filter((appointment) => !upcomingAppointments.includes(appointment)).slice(0, 20).map((appointment) => (
                    <article className="portal-list-item" key={appointment.id}>
                      <strong>{formatAppointmentDate(appointment.startsAt, portal.clinic.timezone)}</strong>
                      <span>{appointment.doctor.user.fullName} · {formatLabel(appointment.status)}</span>
                    </article>
                  ))}
                </details>
              )}
            </PortalSection>
          </>
        )}

        {activeTab === "prescriptions" && <PortalSection title="Prescription history" icon={<ShieldCheck size={17} />}>
          {portal.prescriptions.length ? portal.prescriptions.map((prescription) => (
            <article className="portal-list-item" key={prescription.id}>
              <strong>{formatDate(prescription.issuedAt, portal.clinic.timezone)} · Dr. {prescription.doctor.user.fullName}</strong>
              {prescription.notes && <span>{prescription.notes}</span>}
              {prescription.items.map((item) => (
                <small key={item.id}>
                  {item.medicationName}{item.dosage ? ` · ${item.dosage}` : ""}{item.frequency ? ` · ${item.frequency}` : ""}{item.duration ? ` · ${item.duration}` : ""}
                  {item.instructions ? ` — ${item.instructions}` : ""}
                </small>
              ))}
            </article>
          )) : <p className="empty-copy">No prescriptions are recorded yet.</p>}
        </PortalSection>}

        {activeTab === "records" && <>
          <PortalSection title="Treatment history" icon={<CheckCircle2 size={17} />}>
          {portal.treatmentSessions.length || portal.treatmentPlans.length ? (
            <>
              {portal.treatmentSessions.map((session) => (
                <article className="portal-list-item" key={session.id}>
                  <strong>{session.treatment?.name || "Dental treatment"} · {formatDate(session.startedAt, portal.clinic.timezone)}</strong>
                  <span>Dr. {session.doctor.user.fullName}{session.endedAt ? " · Completed" : " · In progress"}</span>
                  {session.notes && <small>{session.notes}</small>}
                </article>
              ))}
              {portal.treatmentPlans.map((plan) => (
                <article className="portal-list-item" key={plan.id}>
                  <strong>{plan.title} · {formatLabel(plan.status)}</strong>
                  <span>Dr. {plan.doctor.user.fullName} · Proposed {formatDate(plan.proposedAt, portal.clinic.timezone)}</span>
                  {plan.items.map((item) => (
                    <small key={item.id}>{item.description}{item.toothNumber ? ` · Tooth ${item.toothNumber}` : ""}</small>
                  ))}
                </article>
              ))}
            </>
          ) : <p className="empty-copy">No treatment history is recorded yet.</p>}
          </PortalSection>

          <PortalSection title="Clinical notes and diagnoses" icon={<MessageCircle size={17} />}>
            {portal.diagnoses.map((diagnosis) => (
              <article className="portal-list-item" key={diagnosis.id}>
                <strong>{diagnosis.description}</strong>
                <span>Dr. {diagnosis.doctor.user.fullName} · {formatDate(diagnosis.diagnosedAt, portal.clinic.timezone)}</span>
              </article>
            ))}
            {portal.medicalHistory.map((entry) => (
              <article className="portal-list-item" key={entry.id}>
                <strong>{formatLabel(entry.category)} · {formatDate(entry.recordedAt, portal.clinic.timezone)}</strong>
                <span>{formatDetails(entry.details)}</span>
              </article>
            ))}
            {portal.dentalChart?.toothConditions.map((entry) => (
              <article className="portal-list-item" key={entry.id}>
                <strong>Tooth {entry.toothNumber} · {formatLabel(entry.condition)}</strong>
                <span>Dr. {entry.recordedBy.fullName} · {formatDate(entry.recordedAt, portal.clinic.timezone)}</span>
                {entry.notes && <small>{entry.notes}</small>}
              </article>
            ))}
            {!portal.diagnoses.length && !portal.medicalHistory.length && !portal.dentalChart?.toothConditions.length &&
              <p className="empty-copy">No clinical history is recorded yet.</p>}
          </PortalSection>
        </>}

        {activeTab === "billing" && <PortalSection title="Outstanding balances" icon={<CreditCard size={17} />}>
          {dueInvoices.length ? (
            dueInvoices.map((invoice) => (
              <article className="portal-list-item" key={invoice.id}>
                <strong>Invoice {invoice.invoiceNumber} · {formatMoney(invoice.remainingMinor, invoice.currency)} due</strong>
                <span>{invoice.dueAt ? `Due ${formatDate(invoice.dueAt, portal.clinic.timezone)}` : "Balance due"}</span>
                <small>{invoice.items.map((item) => item.description).join(", ")}</small>
                <button type="button" className="primary-button portal-pay-button" disabled={payingInvoiceId === invoice.id} onClick={() => onPay(invoice.id)}>
                  <CreditCard size={15} /> {payingInvoiceId === invoice.id ? "Opening secure checkout…" : "Pay balance securely"}
                </button>
              </article>
            ))
          ) : <p className="empty-copy">No outstanding invoice balances.</p>}
        </PortalSection>}
      </div>
      <p className="security-note portal-private-note"><ShieldCheck size={14} /> These records are visible only after verifying your WhatsApp phone number.</p>
    </div>
  );
}

function PortalSection({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="portal-section">
      <h2>{icon}{title}</h2>
      {children}
    </section>
  );
}

function formatDate(value: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone }).format(new Date(value));
}

function formatAppointmentDate(value: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone
  }).format(new Date(value));
}

function formatMoney(amountMinor: number, currency: string): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(amountMinor / 100);
}

function formatLabel(value: string): string {
  return value.toLowerCase().split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

function formatDetails(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value);
}

function getTodayInClinicTimeZone(timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date());
}

function getDateOffsetInClinicTimeZone(days: number, timeZone: string): string {
  const [year, month, day] = getTodayInClinicTimeZone(timeZone).split("-").map(Number);
  const result = new Date(Date.UTC(year, month - 1, day + days));
  return [
    String(result.getUTCFullYear()).padStart(4, "0"),
    String(result.getUTCMonth() + 1).padStart(2, "0"),
    String(result.getUTCDate()).padStart(2, "0")
  ].join("-");
}

async function loadRazorpayScript(): Promise<void> {
  if (window.Razorpay) {
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load the secure payment checkout."));
    document.body.appendChild(script);
  });
}
