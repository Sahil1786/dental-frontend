import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Activity,
  CalendarDays,
  Clock3,
  FileText,
  LayoutDashboard,
  LogOut,
  Plus,
  Printer,
  Search,
  Settings,
  ShieldCheck,
  Stethoscope,
  Users
} from "lucide-react";
import PatientBookingPortal from "./PatientBookingPortal";
import {
  activateAccount,
  addToothCondition,
  ApiError,
  createPatient,
  createPatientInvoice,
  createMedication,
  createStaffInvite,
  checkInAppointment,
  createPatientPrescription,
  getClinicSettings,
  getClinicAppointments,
  getCurrentUser,
  getAdminOverview,
  getMedications,
  getDoctorAvailability,
  getDoctors,
  getDoctorProfile,
  getPatientDentalChart,
  getPatientInvoices,
  getPatientPrescriptions,
  getPatients,
  getPublicDoctors,
  login,
  logout,
  saveClinicSettings,
  saveAdminProfile,
  recordCashPayment,
  saveDoctorAvailability,
  saveDoctorProfile,
  updateAppointmentStatus,
  type AppUser,
  type AdminOverview,
  type ClinicDoctor,
  type ClinicInvoice,
  type ClinicMedication,
  type ClinicSettings,
  type ClinicAppointment,
  type ClinicPatient,
  type DoctorProfileInput,
  type PatientDentalChart,
  type PrintablePrescription,
  type StaffInvite,
  type ToothCondition
} from "./api";

const invitationToken = new URLSearchParams(window.location.search).get("token");
const defaultBrandName = import.meta.env.VITE_BRAND_NAME?.trim() || "DentalCare";
const permanentUpperTeeth = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const permanentLowerTeeth = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
const primaryUpperTeeth = [55, 54, 53, 52, 51, 61, 62, 63, 64, 65];
const primaryLowerTeeth = [85, 84, 83, 82, 81, 71, 72, 73, 74, 75];

export default function App() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(!invitationToken);
  const [sessionError, setSessionError] = useState("");
  const [showLogin, setShowLogin] = useState(false);
  const [showPatientPortal, setShowPatientPortal] = useState(false);
  const [brandName, setBrandName] = useState(defaultBrandName);
  const [brandLogoUrl, setBrandLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (invitationToken) {
      return;
    }

    let active = true;
    void getPublicDoctors()
      .then((clinic) => {
        if (active) {
          setBrandName(clinic.brandName || clinic.clinicName);
          setBrandLogoUrl(clinic.logoUrl);
        }
      })
      .catch((error: unknown) => {
        if (!(error instanceof ApiError && error.status === 503)) {
          console.error("Could not load clinic branding.", error);
        }
      });
    getCurrentUser()
      .then((currentUser) => {
        if (active) {
          setUser(currentUser);
        }
      })
      .catch((error: unknown) => {
        if (active && (!(error instanceof ApiError) || error.status !== 401)) {
          setSessionError(error instanceof Error ? error.message : "Could not connect to the API.");
        }
      })
      .finally(() => {
        if (active) {
          setCheckingSession(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  if (invitationToken) {
    return <ActivationPage token={invitationToken} brandName={brandName} brandLogoUrl={brandLogoUrl} />;
  }

  if (checkingSession) {
    return <main className="full-page-message">Checking your secure session…</main>;
  }

  if (!user) {
    if (showPatientPortal) {
      return (
        <PatientBookingPortal
          brandName={brandName}
          onBack={() => setShowPatientPortal(false)}
          onClinicSignIn={() => {
            setShowPatientPortal(false);
            setShowLogin(true);
          }}
        />
      );
    }

    if (!showLogin) {
      return (
        <LandingPage
          brandName={brandName}
          brandLogoUrl={brandLogoUrl}
          onSignIn={() => setShowLogin(true)}
          onBookAppointment={() => setShowPatientPortal(true)}
        />
      );
    }

    return (
      <LoginPage
        brandName={brandName}
        brandLogoUrl={brandLogoUrl}
        initialError={sessionError}
        onBack={() => setShowLogin(false)}
        onLogin={async (email, password) => {
          const signedInUser = await login(email, password);
          setSessionError("");
          setUser(signedInUser);
        }}
      />
    );
  }

  return (
    <Dashboard
      user={user}
      brandName={brandName}
      brandLogoUrl={brandLogoUrl}
      onBrandingSaved={(settings) => {
        setBrandName(settings.brandName || settings.name);
        setBrandLogoUrl(settings.logoUrl || null);
      }}
      onUserUpdated={setUser}
      onLogout={async () => {
        await logout();
        setUser(null);
      }}
    />
  );
}

function LoginPage({
  brandName,
  brandLogoUrl,
  initialError,
  onBack,
  onLogin
}: {
  brandName: string;
  brandLogoUrl: string | null;
  initialError: string;
  onBack: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
}) {
  const [error, setError] = useState(initialError);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    try {
      await onLogin(String(form.get("email")), String(form.get("password")));
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Sign-in failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-layout clinic-login-layout">
      <aside className="login-showcase">
        <Brand brandName={brandName} logoUrl={brandLogoUrl} />
        <p className="eyebrow">ONE SECURE WORKSPACE</p>
        <h2>Better coordinated care starts with a clearer clinic.</h2>
        <p>Bring appointments, patient histories, clinical notes and billing into one role-based workspace.</p>
        <div className="login-feature-list">
          <span><ShieldCheck size={16} /> Private, role-based access</span>
          <span><CalendarDays size={16} /> Connected patient journeys</span>
          <span><Users size={16} /> Built for the whole care team</span>
        </div>
      </aside>
      <section className="auth-card" aria-labelledby="login-title">
        <button className="back-link" type="button" onClick={onBack}>← Back to {brandName}</button>
        <p className="eyebrow">CLINIC WORKSPACE</p>
        <h1 id="login-title">Sign in</h1>
        <p className="muted-copy">Use the account provided by your clinic administrator.</p>
        <form className="form-stack" onSubmit={handleSubmit}>
          <label>
            Work email
            <input autoComplete="username" name="email" type="email" required />
          </label>
          <label>
            Password
            <input autoComplete="current-password" name="password" type="password" required />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button full-width" type="submit" disabled={submitting}>
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="security-note">Your sign-in is protected by a secure, HttpOnly session.</p>
      </section>
    </main>
  );
}

function LandingPage({
  brandName,
  brandLogoUrl,
  onSignIn,
  onBookAppointment
}: {
  brandName: string;
  brandLogoUrl: string | null;
  onSignIn: () => void;
  onBookAppointment: () => void;
}) {
  return (
    <main className="landing-page">
      <header className="landing-nav">
        <Brand brandName={brandName} logoUrl={brandLogoUrl} />
        <nav aria-label="Main navigation">
          <a href="#capabilities">Platform</a>
          <button className="primary-button" onClick={onBookAppointment}>Book appointment</button>
          <button className="secondary-button" onClick={onSignIn}>Clinic sign in</button>
        </nav>
      </header>

      <section className="landing-hero">
        <div className="landing-copy">
          <p className="eyebrow">DENTAL CARE, CONNECTED</p>
          <h1>More clarity for your clinic. More care for every smile.</h1>
          <p className="landing-description">
            A secure workspace for dental teams to onboard staff, manage patient records, and document
            dentist-led care with a tooth-by-tooth clinical chart.
          </p>
          <div className="landing-actions">
            <button className="primary-button" onClick={onBookAppointment}>
              Book an appointment <CalendarDays size={17} />
            </button>
            <button className="primary-button" onClick={onSignIn}>
              Open clinic workspace <ArrowRight size={17} />
            </button>
          </div>
          <p className="landing-footnote">Private clinic access. No public patient records.</p>
        </div>
        <div className="landing-art" aria-hidden="true">
          <div className="landing-orbit orbit-one" />
          <div className="landing-orbit orbit-two" />
          <div className="landing-tooth-card">
            <div className="landing-tooth-icon animated-tooth-icon">
              <svg viewBox="0 0 64 64" role="img" aria-label="Tooth with a small sparkle">
                <path d="M17 10c-7 0-11 5-10 13 1 7 5 10 7 17 2 8 3 16 8 16 5 0 4-13 10-13s5 13 10 13c5 0 6-8 8-16 2-7 6-10 7-17 1-8-3-13-10-13-6 0-9 4-15 4s-9-4-15-4Z" fill="currentColor" opacity=".92"/>
                <path className="tooth-shine" d="m47 5 2.2 5.2L55 12l-5.8 2-2.2 5-2-5-5-2 5-1.8L47 5Z" fill="#e1ae5c"/>
              </svg>
            </div>
            <span className="care-animation-label">A little care goes a long way</span>
            <strong>Healthy teeth, happier smiles.</strong>
            <div className="landing-rule"><i /><i /><i /></div>
          </div>
          <div className="care-doctor-badge" title="Dentist-led care">
            <Stethoscope size={19} />
          </div>
          <span className="landing-spark spark-one">✦</span>
          <span className="landing-spark spark-two">✦</span>
        </div>
      </section>

      <section className="landing-capabilities" id="capabilities">
        <div className="capability-intro">
          <p className="eyebrow">BUILT FOR DENTAL TEAMS</p>
          <h2>One considered place for the work behind every visit.</h2>
        </div>
        <div className="capability-grid">
          <article className="capability-card">
            <span className="capability-icon"><ShieldCheck size={19} /></span>
            <h3>Private team access</h3>
            <p>Clinic accounts use secure sign-in and role-based permissions.</p>
          </article>
          <article className="capability-card">
            <span className="capability-icon"><Users size={19} /></span>
            <h3>People, properly onboarded</h3>
            <p>Administrators invite doctors and receptionists to activate their own accounts.</p>
          </article>
          <article className="capability-card">
            <span className="capability-icon"><Stethoscope size={19} /></span>
            <h3>Tooth-by-tooth records</h3>
            <p>Doctors document FDI tooth conditions and keep a dated clinical history.</p>
          </article>
        </div>
      </section>
      <footer className="landing-footer">
        <Brand brandName={brandName} logoUrl={brandLogoUrl} />
        <span>Secure clinic access · Clinical records stay within your clinic</span>
      </footer>
    </main>
  );
}

function ActivationPage({ token, brandName, brandLogoUrl }: { token: string; brandName: string; brandLogoUrl: string | null }) {
  const [activated, setActivated] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password !== String(form.get("confirmPassword"))) {
      setError("The passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await activateAccount(token, password);
      window.history.replaceState({}, "", window.location.pathname);
      setActivated(true);
    } catch (activationError) {
      setError(activationError instanceof Error ? activationError.message : "Account activation failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-card" aria-labelledby="activation-title">
        <Brand brandName={brandName} logoUrl={brandLogoUrl} />
        {activated ? (
          <>
            <p className="eyebrow">ACCOUNT READY</p>
            <h1 id="activation-title">Your account is active</h1>
            <p className="muted-copy">Sign in with your work email and the password you just created.</p>
            <a className="primary-button full-width button-link" href="/">Continue to sign in</a>
          </>
        ) : (
          <>
            <p className="eyebrow">SECURE INVITATION</p>
            <h1 id="activation-title">Set your password</h1>
            <p className="muted-copy">Choose a password with at least 12 characters.</p>
            <form className="form-stack" onSubmit={handleSubmit}>
              <label>
                New password
                <input autoComplete="new-password" name="password" type="password" minLength={12} maxLength={256} required />
              </label>
              <label>
                Confirm password
                <input autoComplete="new-password" name="confirmPassword" type="password" minLength={12} maxLength={256} required />
              </label>
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="primary-button full-width" type="submit" disabled={submitting}>
                {submitting ? "Activating…" : "Activate account"}
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}

function Dashboard({
  user,
  brandName,
  brandLogoUrl,
  onBrandingSaved,
  onUserUpdated,
  onLogout
}: {
  user: AppUser;
  brandName: string;
  brandLogoUrl: string | null;
  onBrandingSaved: (settings: ClinicSettings) => void;
  onUserUpdated: (user: AppUser) => void;
  onLogout: () => Promise<void>;
}) {
  const [logoutError, setLogoutError] = useState("");
  const isClinicAdmin = user.roles.some((role) => role.code === "CLINIC_ADMIN");
  const isDoctor = user.roles.some((role) => role.code === "DOCTOR");
  const isReceptionist = user.roles.some((role) => role.code === "RECEPTIONIST");
  const canManageAppointments = isClinicAdmin || isDoctor || isReceptionist;
  const roleLabel = user.roles.map((role) => role.name).join(", ");
  const modules = isClinicAdmin
    ? [
        { id: "overview", label: "Overview", description: "Clinic performance and financial snapshot", icon: LayoutDashboard },
        { id: "appointments", label: "Appointments", description: "Review and manage clinic bookings", icon: CalendarDays },
        { id: "patients", label: "Patients", description: "Search patients and open their care records", icon: Users },
        { id: "team", label: "Team", description: "Onboard staff and manage doctor profiles", icon: Stethoscope },
        { id: "settings", label: "Clinic settings", description: "Manage clinic identity and administrator account", icon: Settings }
      ]
    : isDoctor
      ? [
          { id: "appointments", label: "Appointments", description: "Your patient schedule and visit queue", icon: CalendarDays },
          { id: "patients", label: "Patients", description: "Assigned patient records and care history", icon: Users },
          { id: "schedule", label: "Availability", description: "Set your appointment hours and duration", icon: Clock3 },
          { id: "profile", label: "Doctor profile", description: "Manage your professional profile", icon: Stethoscope }
        ]
      : [
          { id: "appointments", label: "Appointments", description: "Confirm bookings and check patients in", icon: CalendarDays },
          { id: "patients", label: "Patients", description: "Find clinic records and review invoices", icon: Users }
        ];
  const [activeModuleId, setActiveModuleId] = useState(isClinicAdmin ? "overview" : "appointments");
  const activeModule = modules.find((module) => module.id === activeModuleId) ?? modules[0];
  const dashboardRole = isClinicAdmin ? "ADMIN WORKSPACE" : isDoctor ? "DOCTOR WORKSPACE" : "RECEPTION WORKSPACE";

  async function handleLogout(): Promise<void> {
    setLogoutError("");
    try {
      await onLogout();
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : "Could not sign out.");
    }
  }

  return (
    <main className="workspace">
      <header className="topbar">
        <Brand brandName={brandName} logoUrl={brandLogoUrl} />
        <div className="topbar-account">
          <div className="profile-copy">
            <strong>{user.fullName}</strong>
            <span>{roleLabel || "Clinic user"}</span>
          </div>
          <button className="secondary-button" onClick={() => void handleLogout()}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
        {logoutError && <p className="form-error" role="alert">{logoutError}</p>}
      </header>

      <div className="workspace-shell">
        <aside className="workspace-sidebar">
          <div className="workspace-sidebar-heading">
            <p className="eyebrow">{dashboardRole}</p>
            <strong>{user.clinic?.name ?? brandName}</strong>
          </div>
          <nav className="workspace-module-nav" aria-label={`${roleLabel} modules`}>
            {modules.map((module) => {
              const Icon = module.icon;
              return (
                <button
                  type="button"
                  key={module.id}
                  className={`workspace-nav-item ${activeModuleId === module.id ? "active" : ""}`}
                  aria-current={activeModuleId === module.id ? "page" : undefined}
                  onClick={() => setActiveModuleId(module.id)}
                >
                  <Icon size={17} />
                  <span>{module.label}</span>
                  <span className="workspace-nav-arrow">›</span>
                </button>
              );
            })}
          </nav>
          <div className="workspace-sidebar-note">
            <ShieldCheck size={16} />
            <span>Private clinic workspace<br />Access follows your role</span>
          </div>
        </aside>

        <div className="workspace-main">
          <div className="content">
            <section className="page-heading">
              <div>
                <p className="eyebrow">{user.clinic?.name ?? "CLINIC WORKSPACE"}</p>
                <h1>{activeModule.label}</h1>
                <p>{activeModule.description}</p>
              </div>
              <span className="workspace-role-pill">{roleLabel}</span>
            </section>

            <div className="workspace-module-content" key={activeModule.id}>
              {activeModule.id === "overview" && isClinicAdmin && <AdminOverviewPanel />}
              {activeModule.id === "appointments" && (
                <ClinicAppointments isDoctor={isDoctor} canManageAppointments={canManageAppointments} />
              )}
              {activeModule.id === "patients" && <PatientCareWorkspace user={user} />}
              {activeModule.id === "team" && isClinicAdmin && (
                <div className="workspace-module-stack">
                  <StaffOnboarding />
                  <DoctorProfileManager isAdmin ownDoctorId={user.doctorId} />
                  <DoctorAvailabilityManager isDoctor={false} ownDoctorId={user.doctorId} />
                </div>
              )}
              {activeModule.id === "settings" && isClinicAdmin && (
                <div className="workspace-module-stack">
                  <AdminAccountManager user={user} onUpdated={onUserUpdated} />
                  <ClinicSettingsManager onSaved={onBrandingSaved} />
                </div>
              )}
              {activeModule.id === "schedule" && isDoctor && (
                <DoctorAvailabilityManager isDoctor ownDoctorId={user.doctorId} />
              )}
              {activeModule.id === "profile" && isDoctor && (
                <DoctorProfileManager isAdmin={false} ownDoctorId={user.doctorId} />
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function AdminOverviewPanel() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [cashAmounts, setCashAmounts] = useState<Record<string, string>>({});
  const [recordingInvoiceId, setRecordingInvoiceId] = useState("");

  useEffect(() => {
    let active = true;
    getAdminOverview()
      .then((result) => {
        if (active) {
          setOverview(result);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load clinic overview.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  async function handleRecordCash(invoiceId: string): Promise<void> {
    const amountMinor = Math.round(Number(cashAmounts[invoiceId]) * 100);
    if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
      setError("Enter a cash amount greater than zero.");
      return;
    }
    setError("");
    setNotice("");
    setRecordingInvoiceId(invoiceId);
    try {
      await recordCashPayment(invoiceId, amountMinor);
      setCashAmounts((current) => ({ ...current, [invoiceId]: "" }));
      setNotice("Cash payment recorded and invoice balance updated.");
      try {
        setOverview(await getAdminOverview());
      } catch {
        setError("Cash payment was recorded, but totals could not refresh. Reload the page to see the updated balance.");
      }
    } catch (paymentError) {
      setError(paymentError instanceof Error ? paymentError.message : "Could not record this cash payment.");
    } finally {
      setRecordingInvoiceId("");
    }
  }

  return (
    <section className="workspace-card admin-overview">
      <div className="section-icon"><Activity size={21} /></div>
      <p className="eyebrow">CLINIC REPORTING</p>
      <h2>Clinic overview</h2>
      <p className="muted-copy">Collected payments are net of successful refunds. Outstanding balances include issued and partially paid invoices.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="success-message" role="status">{notice}</p>}
      {loading ? <p className="empty-copy">Loading clinic totals…</p> : overview ? (
        <>
          <div className="admin-metric-grid">
            <article><span>Total patients</span><strong>{overview.totalPatients.toLocaleString("en-IN")}</strong></article>
            <article><span>Total bookings</span><strong>{overview.appointments.total.toLocaleString("en-IN")}</strong></article>
            <article><span>Pending bookings</span><strong>{overview.appointments.byStatus.find((item) => item.status === "PENDING")?.count ?? 0}</strong></article>
            <article><span>Active doctors</span><strong>{overview.doctors.length}</strong></article>
          </div>

          <div className="admin-report-columns">
            <section>
              <h3>Collected payments</h3>
              {overview.revenue.length ? overview.revenue.map((totals) => (
                <article className="admin-finance-row" key={totals.currency}>
                  <strong>{formatMoney(totals.totalMinor, totals.currency)} <span className="optional-label">total</span></strong>
                  <span>Cash {formatMoney(totals.cashMinor, totals.currency)}</span>
                  <span>Online {formatMoney(totals.onlineMinor, totals.currency)}</span>
                  {totals.otherMinor > 0 && <span>Other {formatMoney(totals.otherMinor, totals.currency)}</span>}
                </article>
              )) : <p className="empty-copy">No successful payments recorded yet.</p>}
            </section>
            <section>
              <h3>Outstanding balances</h3>
              {overview.outstanding.currencies.length ? overview.outstanding.currencies.map((due) => (
                <article className="admin-finance-row" key={due.currency}>
                  <strong>{formatMoney(due.totalMinor, due.currency)}</strong>
                  <span>{due.patientCount} patients with a balance</span>
                </article>
              )) : <p className="empty-copy">No outstanding invoice balances.</p>}
            </section>
          </div>

          <section className="admin-report-section">
            <h3>Doctors</h3>
            {overview.doctors.length ? (
              <div className="admin-table-scroll">
                <table className="admin-report-table">
                  <thead><tr><th>Doctor</th><th>Contact</th><th>Patients</th><th>Bookings</th><th>Pending</th><th>Availability</th></tr></thead>
                  <tbody>
                    {overview.doctors.map((doctor) => (
                      <tr key={doctor.id}>
                        <td><strong>Dr. {doctor.fullName}</strong><small>{doctor.specialization || "Specialization not set"}{doctor.registrationNumber ? ` · ${doctor.registrationNumber}` : ""}</small></td>
                        <td>{doctor.email}<small>{doctor.phone || "Phone not set"}</small></td>
                        <td>{doctor.patientCount}</td>
                        <td>{doctor.appointmentCount}</td>
                        <td>{doctor.pendingBookings}</td>
                        <td>{doctor.isAvailable ? "Available" : "Unavailable"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="empty-copy">No active doctors have been onboarded.</p>}
          </section>

          <section className="admin-report-section">
            <h3>Patients with outstanding balances</h3>
            {overview.outstanding.patients.length ? (
              <div className="admin-table-scroll">
                <table className="admin-report-table">
                  <thead><tr><th>Patient</th><th>Mobile</th><th>Invoices due</th><th>Balance</th></tr></thead>
                  <tbody>
                    {overview.outstanding.patients.map((patient) => (
                      <tr key={`${patient.patientId}:${patient.currency}`}>
                        <td><strong>{patient.fullName}</strong><small>{patient.patientNumber}</small></td>
                        <td>{patient.mobile}</td>
                        <td>{patient.invoiceCount}</td>
                        <td>{formatMoney(patient.amountMinor, patient.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="empty-copy">No patients currently owe an invoice balance.</p>}
            {overview.outstanding.hasMorePatients && <p className="security-note">Showing the 100 patients with the largest outstanding balance.</p>}
          </section>

          <section className="admin-report-section">
            <h3>Outstanding invoices · record cash received</h3>
            {overview.outstanding.invoices.length ? (
              <div className="admin-table-scroll">
                <table className="admin-report-table">
                  <thead><tr><th>Invoice</th><th>Patient</th><th>Remaining</th><th>Cash received</th></tr></thead>
                  <tbody>
                    {overview.outstanding.invoices.map((invoice) => (
                      <tr key={invoice.id}>
                        <td><strong>{invoice.invoiceNumber}</strong><small>{invoice.dueAt ? `Due ${new Date(invoice.dueAt).toLocaleDateString("en-IN")}` : "Balance due"}</small></td>
                        <td><strong>{invoice.patient.fullName}</strong><small>{invoice.patient.patientNumber} · {invoice.patient.mobile}</small></td>
                        <td>{formatMoney(invoice.remainingMinor, invoice.currency)}</td>
                        <td>
                          <div className="cash-payment-entry">
                            <input
                              aria-label={`Cash received for invoice ${invoice.invoiceNumber}`}
                              type="number"
                              min="0.01"
                              step="0.01"
                              max={(invoice.remainingMinor / 100).toFixed(2)}
                              value={cashAmounts[invoice.id] ?? ""}
                              onChange={(event) => setCashAmounts((current) => ({ ...current, [invoice.id]: event.target.value }))}
                            />
                            <button
                              type="button"
                              className="secondary-button"
                              disabled={recordingInvoiceId === invoice.id}
                              onClick={() => void handleRecordCash(invoice.id)}
                            >
                              {recordingInvoiceId === invoice.id ? "Saving…" : "Record cash"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="empty-copy">There are no unpaid invoices to collect against.</p>}
            {overview.outstanding.hasMoreInvoices && <p className="security-note">Showing the 100 largest open invoices.</p>}
          </section>

          <section className="admin-report-section">
            <h3>Recent bookings</h3>
            {overview.recentBookings.length ? (
              <div className="admin-table-scroll">
                <table className="admin-report-table">
                  <thead><tr><th>Date and time</th><th>Patient</th><th>Doctor</th><th>Reason</th><th>Status</th></tr></thead>
                  <tbody>
                    {overview.recentBookings.map((booking) => (
                      <tr key={booking.id}>
                        <td>{new Date(booking.startsAt).toLocaleString("en-IN")}</td>
                        <td><strong>{booking.patient.fullName}</strong><small>{booking.patient.patientNumber} · {booking.patient.mobile}</small></td>
                        <td>Dr. {booking.doctorName}</td>
                        <td>{booking.reason || "Not specified"}</td>
                        <td>{booking.status.replaceAll("_", " ").toLowerCase()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="empty-copy">No appointments have been booked yet.</p>}
          </section>
        </>
      ) : null}
    </section>
  );
}

function AdminAccountManager({
  user,
  onUpdated
}: {
  user: AppUser;
  onUpdated: (user: AppUser) => void;
}) {
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError("");
    setNotice("");
    if (newPassword && newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setSaving(true);
    try {
      const profile = await saveAdminProfile({
        fullName,
        email,
        phone,
        ...(newPassword ? { currentPassword, newPassword } : {})
      });
      onUpdated({ ...user, ...profile });
      setFullName(profile.fullName);
      setEmail(profile.email);
      setPhone(profile.phone ?? "");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setNotice("Administrator account details were saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save administrator details.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="workspace-card">
      <div className="section-icon"><ShieldCheck size={21} /></div>
      <p className="eyebrow">ADMIN ACCOUNT</p>
      <h2>Administrator profile</h2>
      <p className="muted-copy">Update the account details stored for this clinic. Passwords are saved as secure hashes; environment secrets are never shown here.</p>
      <form className="form-grid" onSubmit={(event) => void handleSubmit(event)}>
        <label>
          Full name
          <input autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} minLength={2} maxLength={191} required />
        </label>
        <label>
          Sign-in email
          <input autoComplete="username" type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={191} required />
        </label>
        <label className="form-grid-wide">
          Phone <span className="optional-label">Optional</span>
          <input autoComplete="tel" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={24} />
        </label>
        <label>
          Current password <span className="optional-label">Required only to change password</span>
          <input autoComplete="current-password" type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required={Boolean(newPassword)} maxLength={256} />
        </label>
        <label>
          New password <span className="optional-label">At least 12 characters</span>
          <input autoComplete="new-password" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required={Boolean(currentPassword || confirmPassword)} minLength={12} maxLength={256} />
        </label>
        <label className="form-grid-wide">
          Confirm new password
          <input autoComplete="new-password" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required={Boolean(newPassword || currentPassword)} minLength={12} maxLength={256} />
        </label>
        {error && <p className="form-error form-grid-wide" role="alert">{error}</p>}
        {notice && <p className="success-message form-grid-wide" role="status">{notice}</p>}
        <button className="primary-button form-grid-wide" type="submit" disabled={saving}>
          {saving ? "Saving account…" : "Save administrator details"}
        </button>
      </form>
    </section>
  );
}

function StaffOnboarding() {
  const [role, setRole] = useState<"DOCTOR" | "RECEPTIONIST">("DOCTOR");
  const [invite, setInvite] = useState<StaffInvite | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError("");
    setInvite(null);
    setSubmitting(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const duration = String(form.get("consultationDuration") ?? "");

    try {
      const createdInvite = await createStaffInvite({
        fullName: String(form.get("fullName")),
        email: String(form.get("email")),
        role,
        ...(role === "DOCTOR"
          ? {
              specialization: String(form.get("specialization") ?? "") || undefined,
              registrationNumber: String(form.get("registrationNumber") ?? "") || undefined,
              consultationDuration: duration ? Number(duration) : undefined
            }
          : {})
      });
      setInvite(createdInvite);
      formElement.reset();
      setRole("DOCTOR");
    } catch (inviteError) {
      setError(inviteError instanceof Error ? inviteError.message : "Could not create the staff invitation.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="workspace-card">
      <div className="section-icon"><Users size={21} /></div>
      <p className="eyebrow">TEAM ACCESS</p>
      <h2>Invite clinic staff</h2>
      <p className="muted-copy">Create a doctor or receptionist account. The invited person sets their own password.</p>
      <form className="form-grid" onSubmit={handleSubmit}>
        <label>
          Full name
          <input name="fullName" autoComplete="name" minLength={2} maxLength={191} required />
        </label>
        <label>
          Work email
          <input name="email" type="email" autoComplete="email" maxLength={191} required />
        </label>
        <label>
          Role
          <select
            value={role}
            onChange={(event) => setRole(event.target.value === "RECEPTIONIST" ? "RECEPTIONIST" : "DOCTOR")}
          >
            <option value="DOCTOR">Doctor</option>
            <option value="RECEPTIONIST">Receptionist</option>
          </select>
        </label>
        {role === "DOCTOR" && (
          <>
            <label>
              Specialization <span className="optional-label">Optional</span>
              <input name="specialization" maxLength={191} />
            </label>
            <label>
              Registration number <span className="optional-label">Optional</span>
              <input name="registrationNumber" maxLength={100} />
            </label>
            <label>
              Consultation duration (minutes)
              <input name="consultationDuration" type="number" min={5} max={240} defaultValue={30} />
            </label>
          </>
        )}
        {error && <p className="form-error form-grid-wide" role="alert">{error}</p>}
        <div className="form-grid-wide">
          <button className="primary-button" type="submit" disabled={submitting}>
            {submitting ? "Creating invitation…" : "Create invitation"}
          </button>
        </div>
      </form>
      {invite && (
        <div className="invite-result" role="status">
          <strong>Invitation created for {invite.user.fullName}</strong>
          <p>Share this one-time activation link securely. It expires {new Date(invite.expiresAt).toLocaleString()}.</p>
          <a href={invite.activationUrl}>{invite.activationUrl}</a>
          <p className="security-note">Email delivery is not configured. Do not send this link through an unapproved channel.</p>
        </div>
      )}
      <div className="foundation-note">
        <ShieldCheck size={18} />
        <span>Each staff member activates their own account and chooses their own password.</span>
      </div>
    </section>
  );
}

function ClinicSettingsManager({ onSaved }: { onSaved: (settings: ClinicSettings) => void }) {
  const [settings, setSettings] = useState<ClinicSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    getClinicSettings()
      .then((loaded) => {
        if (active) {
          setSettings(loaded);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load clinic settings.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!settings) {
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const saved = await saveClinicSettings(settings);
      setSettings(saved);
      onSaved(saved);
      setNotice("Clinic identity and contact details were saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save clinic settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="workspace-card">
      <div className="section-icon"><Settings size={21} /></div>
      <p className="eyebrow">CLINIC BRANDING</p>
      <h2>Clinic details and prescription header</h2>
      <p className="muted-copy">Update the clinic name, logo, contact details, and timezone shown on the public booking page and printed prescriptions.</p>
      {loading ? <p className="empty-copy">Loading clinic settings…</p> : settings ? (
        <form className="form-grid" onSubmit={(event) => void handleSubmit(event)}>
          <label>
            Clinic legal name
            <input value={settings.name} onChange={(event) => setSettings({ ...settings, name: event.target.value })} minLength={2} maxLength={191} required />
          </label>
          <label>
            Brand name
            <input value={settings.brandName} onChange={(event) => setSettings({ ...settings, brandName: event.target.value })} maxLength={191} />
          </label>
          <label className="form-grid-wide">
            Logo URL <span className="optional-label">HTTPS image link</span>
            <input type="url" placeholder="https://example.com/clinic-logo.png" value={settings.logoUrl} onChange={(event) => setSettings({ ...settings, logoUrl: event.target.value })} />
          </label>
          {settings.logoUrl && (
            <div className="form-grid-wide clinic-logo-preview">
              <img src={settings.logoUrl} alt="Clinic logo preview" />
              <span>Logo preview</span>
            </div>
          )}
          <label>
            Clinic phone
            <input type="tel" value={settings.phone} onChange={(event) => setSettings({ ...settings, phone: event.target.value })} maxLength={24} />
          </label>
          <label>
            Clinic email
            <input type="email" value={settings.email} onChange={(event) => setSettings({ ...settings, email: event.target.value })} maxLength={191} />
          </label>
          <label className="form-grid-wide">
            Address
            <textarea value={settings.address} onChange={(event) => setSettings({ ...settings, address: event.target.value })} rows={2} maxLength={500} />
          </label>
          <label>
            Clinic timezone
            <input value={settings.timezone} onChange={(event) => setSettings({ ...settings, timezone: event.target.value })} placeholder="Asia/Kolkata" maxLength={100} required />
          </label>
          {error && <p className="form-error form-grid-wide" role="alert">{error}</p>}
          {notice && <p className="success-message form-grid-wide" role="status">{notice}</p>}
          <div className="form-grid-wide">
            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? "Saving…" : "Save clinic details"}
            </button>
          </div>
        </form>
      ) : <p className="form-error" role="alert">{error || "Clinic settings are unavailable."}</p>}
    </section>
  );
}

function DoctorProfileManager({ isAdmin, ownDoctorId }: { isAdmin: boolean; ownDoctorId: string | null }) {
  const [doctors, setDoctors] = useState<ClinicDoctor[]>([]);
  const [doctorId, setDoctorId] = useState(ownDoctorId ?? "");
  const [profile, setProfile] = useState<DoctorProfileInput>({
    fullName: "",
    phone: "",
    specialization: "",
    registrationNumber: "",
    consultationDuration: 30,
    prescriptionAccentColor: "#168b8d",
    prescriptionFooter: ""
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!isAdmin) {
      setDoctorId(ownDoctorId ?? "");
      return;
    }
    let active = true;
    getDoctors()
      .then((loaded) => {
        if (active) {
          setDoctors(loaded);
          setDoctorId((current) => current || loaded[0]?.id || "");
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load doctors.");
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [isAdmin, ownDoctorId]);

  useEffect(() => {
    if (!doctorId) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError("");
    getDoctorProfile(doctorId)
      .then((loaded) => {
        if (active) {
          setProfile({
            fullName: loaded.user.fullName,
            phone: loaded.user.phone,
            specialization: loaded.specialization,
            registrationNumber: loaded.registrationNumber,
            consultationDuration: loaded.consultationDuration,
            prescriptionAccentColor: loaded.prescriptionAccentColor,
            prescriptionFooter: loaded.prescriptionFooter
          });
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load doctor profile.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [doctorId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!doctorId) {
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const saved = await saveDoctorProfile(doctorId, profile);
      setProfile({
        fullName: saved.user.fullName,
        phone: saved.user.phone,
        specialization: saved.specialization,
        registrationNumber: saved.registrationNumber,
        consultationDuration: saved.consultationDuration,
        prescriptionAccentColor: saved.prescriptionAccentColor,
        prescriptionFooter: saved.prescriptionFooter
      });
      setNotice("Doctor profile and prescription style saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save doctor profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="workspace-card">
      <div className="section-icon"><Stethoscope size={21} /></div>
      <p className="eyebrow">DOCTOR PROFILE</p>
      <h2>{isAdmin ? "Doctor details and prescription style" : "Your profile and prescription style"}</h2>
      <p className="muted-copy">Manage contact and registration details. The accent color and footer are applied to prescriptions you print.</p>
      {isAdmin && (
        <label className="profile-doctor-select">
          Doctor
          <select value={doctorId} onChange={(event) => setDoctorId(event.target.value)} required>
            <option value="" disabled>Select a doctor</option>
            {doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.user.fullName}</option>)}
          </select>
        </label>
      )}
      {!doctorId ? <p className="empty-copy">A doctor account is required to edit this profile.</p> : loading ? (
        <p className="empty-copy">Loading doctor profile…</p>
      ) : (
        <form className="form-grid" onSubmit={(event) => void handleSubmit(event)}>
          <label>
            Doctor name
            <input value={profile.fullName} onChange={(event) => setProfile({ ...profile, fullName: event.target.value })} minLength={2} maxLength={191} required />
          </label>
          <label>
            Contact mobile
            <input type="tel" placeholder="+919876543210" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} maxLength={24} />
          </label>
          <label>
            Specialization
            <input value={profile.specialization} onChange={(event) => setProfile({ ...profile, specialization: event.target.value })} maxLength={191} />
          </label>
          <label>
            Registration number
            <input value={profile.registrationNumber} onChange={(event) => setProfile({ ...profile, registrationNumber: event.target.value })} maxLength={100} />
          </label>
          <label>
            Visit duration (minutes)
            <input type="number" min={5} max={240} value={profile.consultationDuration} onChange={(event) => setProfile({ ...profile, consultationDuration: Number(event.target.value) })} required />
          </label>
          <label>
            Prescription accent
            <input type="color" value={profile.prescriptionAccentColor} onChange={(event) => setProfile({ ...profile, prescriptionAccentColor: event.target.value })} />
          </label>
          <label className="form-grid-wide">
            Prescription footer / signature note
            <textarea rows={2} maxLength={500} value={profile.prescriptionFooter} onChange={(event) => setProfile({ ...profile, prescriptionFooter: event.target.value })} />
          </label>
          {error && <p className="form-error form-grid-wide" role="alert">{error}</p>}
          {notice && <p className="success-message form-grid-wide" role="status">{notice}</p>}
          <div className="form-grid-wide">
            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? "Saving…" : "Save doctor profile"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

function DoctorAvailabilityManager({ isDoctor, ownDoctorId }: { isDoctor: boolean; ownDoctorId: string | null }) {
  const [doctors, setDoctors] = useState<ClinicDoctor[]>([]);
  const [doctorId, setDoctorId] = useState("");
  const [availability, setAvailability] = useState<{ dayOfWeek: number; startTime: string; endTime: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    void getDoctors()
      .then((loadedDoctors) => {
        if (active) {
          const accessibleDoctors = isDoctor
            ? loadedDoctors.filter((doctor) => doctor.id === ownDoctorId)
            : loadedDoctors;
          setDoctors(accessibleDoctors);
          setDoctorId(isDoctor ? ownDoctorId ?? "" : accessibleDoctors[0]?.id ?? "");
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load doctors.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [isDoctor, ownDoctorId]);

  useEffect(() => {
    if (!doctorId) {
      setAvailability([]);
      return;
    }
    let active = true;
    setLoading(true);
    void getDoctorAvailability(doctorId)
      .then((hours) => {
        if (active) {
          setAvailability(hours);
          setError("");
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load doctor hours.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => { active = false; };
  }, [doctorId]);

  async function handleSave(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!doctorId) {
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await saveDoctorAvailability(doctorId, availability);
      setNotice("Doctor availability saved. Public booking times are updated.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save doctor hours.");
    } finally {
      setBusy(false);
    }
  }

  function updateWindow(index: number, field: "startTime" | "endTime", value: string): void {
    setAvailability((current) => current.map((item, itemIndex) =>
      itemIndex === index ? { ...item, [field]: value } : item
    ));
  }

  function addWindow(dayOfWeek: number): void {
    setAvailability((current) => [...current, { dayOfWeek, startTime: "09:00", endTime: "17:00" }]);
  }

  return (
    <section className="workspace-card availability-card">
      <div className="section-icon"><Clock3 size={21} /></div>
      <p className="eyebrow">PUBLIC APPOINTMENT HOURS · LOCAL CLINIC TIME</p>
      <h2>Doctor availability</h2>
      <p className="muted-copy">Set each doctor's weekly bookable hours. Patients see available appointment slots in the clinic timezone.</p>
      {doctors.length ? (
        <form className="form-stack" onSubmit={(event) => void handleSave(event)}>
          {!isDoctor && (
            <label>
              Doctor
              <select value={doctorId} onChange={(event) => setDoctorId(event.target.value)}>
                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.user.fullName}{doctor.specialization ? ` · ${doctor.specialization}` : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
          {loading ? <p className="empty-copy">Loading schedule…</p> : (
            <div className="availability-days">
              {weekDays.map((day) => {
                const dayWindows = availability
                  .map((item, index) => ({ ...item, index }))
                  .filter((item) => item.dayOfWeek === day.value);
                return (
                  <div className="availability-day" key={day.value}>
                    <strong>{day.label}</strong>
                    <div className="availability-windows">
                      {dayWindows.map((item) => (
                        <div className="availability-window" key={`${day.value}-${item.index}`}>
                          <label>
                            <span className="sr-only">{day.label} opens</span>
                            <input type="time" value={item.startTime} onChange={(event) => updateWindow(item.index, "startTime", event.target.value)} />
                          </label>
                          <span>to</span>
                          <label>
                            <span className="sr-only">{day.label} closes</span>
                            <input type="time" value={item.endTime} onChange={(event) => updateWindow(item.index, "endTime", event.target.value)} />
                          </label>
                          <button
                            type="button"
                            className="back-link remove-hours"
                            aria-label={`Remove ${day.label} hours`}
                            onClick={() => setAvailability((current) => current.filter((_, index) => index !== item.index))}
                          >Remove</button>
                        </div>
                      ))}
                      {!dayWindows.length && <span className="optional-label">Closed</span>}
                      <button type="button" className="back-link add-hours" onClick={() => addWindow(day.value)}>+ Add hours</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && <p className="success-message" role="status">{notice}</p>}
          <button type="submit" className="primary-button" disabled={busy || loading}>
            {busy ? "Saving hours…" : "Save weekly hours"}
          </button>
        </form>
      ) : <p className="empty-copy">{loading ? "Loading doctors…" : "Invite and activate a doctor before configuring availability."}</p>}
    </section>
  );
}

const weekDays = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" }
];

function ClinicAppointments({ isDoctor, canManageAppointments }: { isDoctor: boolean; canManageAppointments: boolean }) {
  const [appointments, setAppointments] = useState<ClinicAppointment[]>([]);
  const [date, setDate] = useState(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()));
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function reload(): Promise<void> {
    setLoading(true);
    try {
      const result = await getClinicAppointments(date);
      setAppointments(result.appointments);
      setTimezone(result.timezone);
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load appointments.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
  }, [date]);

  async function handleCheckIn(appointmentId: string): Promise<void> {
    setCheckingIn(appointmentId);
    setError("");
    setNotice("");
    try {
      const { token } = await checkInAppointment(appointmentId);
      setNotice(`Patient checked in. Queue token ${token.tokenNumber} issued.`);
      await reload();
    } catch (checkInError) {
      setError(checkInError instanceof Error ? checkInError.message : "Could not check in this appointment.");
    } finally {
      setCheckingIn("");
    }
  }

  async function handleStatusChange(appointmentId: string, status: "CONFIRMED" | "CANCELLED"): Promise<void> {
    setUpdatingStatus(appointmentId);
    setError("");
    setNotice("");
    try {
      await updateAppointmentStatus(appointmentId, status);
      setNotice(status === "CONFIRMED" ? "Appointment confirmed and assigned to the doctor." : "Appointment request declined.");
      await reload();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Could not update appointment status.");
    } finally {
      setUpdatingStatus("");
    }
  }

  return (
    <section className="workspace-card clinic-appointments">
      <div className="section-icon"><CalendarDays size={21} /></div>
      <p className="eyebrow">SCHEDULE · QUEUE</p>
      <h2>Appointments and check-in</h2>
      <p className="muted-copy">Check in a patient on arrival to issue their daily queue token.</p>
      <label className="appointment-date">
        Appointment date
        <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
      </label>
      {error && <p className="form-error workspace-message" role="alert">{error}</p>}
      {notice && <p className="success-message workspace-message" role="status">{notice}</p>}
      {loading ? <p className="empty-copy">Loading appointments…</p> : appointments.length ? (
        <div className="clinic-appointment-list">
          {appointments.map((appointment) => {
            const token = appointment.queueTokens[0];
            const canCheckIn = appointment.status === "CONFIRMED" && !token;
            return (
              <article className="clinic-appointment-item" key={appointment.id}>
                <div>
                  <strong>{new Intl.DateTimeFormat("en-IN", { timeStyle: "short", timeZone: timezone }).format(new Date(appointment.startsAt))} · {appointment.patient.fullName}</strong>
                  <span>{appointment.patient.patientNumber} · Dr. {appointment.doctor.user.fullName}</span>
                  <small>{appointment.patient.mobile} · {appointment.status.replaceAll("_", " ").toLowerCase()}</small>
                </div>
                {token ? (
                  <span className="queue-token">Token {token.tokenNumber}</span>
                ) : appointment.status === "PENDING" && canManageAppointments ? (
                  <div className="appointment-actions">
                    <button type="button" className="primary-button" disabled={updatingStatus === appointment.id} onClick={() => void handleStatusChange(appointment.id, "CONFIRMED")}>
                      {updatingStatus === appointment.id ? "Updating…" : "Confirm"}
                    </button>
                    <button type="button" className="secondary-button" disabled={updatingStatus === appointment.id} onClick={() => void handleStatusChange(appointment.id, "CANCELLED")}>
                      Decline
                    </button>
                  </div>
                ) : canCheckIn ? (
                  <button type="button" className="secondary-button" disabled={checkingIn === appointment.id} onClick={() => void handleCheckIn(appointment.id)}>
                    {checkingIn === appointment.id ? "Checking in…" : "Check in"}
                  </button>
                ) : <span className="optional-label">{appointment.status.replaceAll("_", " ").toLowerCase()}</span>}
              </article>
            );
          })}
        </div>
      ) : <p className="empty-copy">{isDoctor ? "No appointments for your schedule on this date." : "No clinic appointments on this date."}</p>}
    </section>
  );
}

function PatientCareWorkspace({ user }: { user: AppUser }) {
  const isDoctor = user.roles.some((role) => role.code === "DOCTOR");
  const isClinicAdmin = user.roles.some((role) => role.code === "CLINIC_ADMIN");
  const [patients, setPatients] = useState<ClinicPatient[]>([]);
  const [doctors, setDoctors] = useState<ClinicDoctor[]>([]);
  const [medications, setMedications] = useState<ClinicMedication[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<ClinicPatient | null>(null);
  const [dentalChart, setDentalChart] = useState<PatientDentalChart | null>(null);
  const [prescriptions, setPrescriptions] = useState<PrintablePrescription[]>([]);
  const [printPrescription, setPrintPrescription] = useState<PrintablePrescription | null>(null);
  const [search, setSearch] = useState("");
  const [patientLoading, setPatientLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);
  const [submittingPatient, setSubmittingPatient] = useState(false);
  const [submittingMedication, setSubmittingMedication] = useState(false);
  const [submittingCondition, setSubmittingCondition] = useState(false);
  const [submittingPrescription, setSubmittingPrescription] = useState(false);
  const [selectedTooth, setSelectedTooth] = useState<number | null>(null);
  const [showPrimaryTeeth, setShowPrimaryTeeth] = useState(false);
  const [condition, setCondition] = useState("CARIES");
  const [surface, setSurface] = useState("");
  const [notes, setNotes] = useState("");
  const [prescriptionNotes, setPrescriptionNotes] = useState("");
  const [prescriptionItems, setPrescriptionItems] = useState([{
    medicationId: "",
    medicationName: "",
    dosage: "",
    frequency: "",
    duration: "",
    instructions: ""
  }]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [loadedPatients, loadedDoctors, loadedMedications] = await Promise.all([
          getPatients(),
          isDoctor ? Promise.resolve([]) : getDoctors(),
          isDoctor || isClinicAdmin ? getMedications() : Promise.resolve([])
        ]);
        if (active) {
          setPatients(loadedPatients);
          setDoctors(loadedDoctors);
          setMedications(loadedMedications);
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load clinic records.");
        }
      } finally {
        if (active) {
          setPatientLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [isDoctor, isClinicAdmin]);

  async function reloadPatients(query = search): Promise<ClinicPatient[]> {
    const loadedPatients = await getPatients(query);
    setPatients(loadedPatients);
    return loadedPatients;
  }

  async function handleSearch(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError("");
    setNotice("");
    setPatientLoading(true);
    try {
      await reloadPatients(search.trim());
    } catch (searchError) {
      setError(searchError instanceof Error ? searchError.message : "Could not search patient records.");
    } finally {
      setPatientLoading(false);
    }
  }

  async function handlePatientSelect(patient: ClinicPatient): Promise<void> {
    setSelectedPatient(patient);
    setDentalChart(null);
    setPrescriptions([]);
    setPrintPrescription(null);
    setSelectedTooth(null);
    setError("");
    setNotice("");
    if (!isDoctor) {
      return;
    }

    setChartLoading(true);
    try {
      const [chart, prescriptionHistory] = await Promise.all([
        getPatientDentalChart(patient.id),
        getPatientPrescriptions(patient.id)
      ]);
      setDentalChart(chart);
      setPrescriptions(prescriptionHistory.prescriptions);
    } catch (chartError) {
      setError(chartError instanceof Error ? chartError.message : "Could not load the dental chart.");
    } finally {
      setChartLoading(false);
    }
  }

  async function handleCreatePatient(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError("");
    setNotice("");
    setSubmittingPatient(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const newPatient = await createPatient({
        fullName: String(form.get("fullName")),
        mobile: String(form.get("mobile")),
        email: String(form.get("email") ?? "") || undefined,
        dateOfBirth: String(form.get("dateOfBirth") ?? "") || undefined,
        doctorId: isDoctor ? undefined : String(form.get("doctorId") ?? "") || undefined
      });
      formElement.reset();
      const loadedPatients = await reloadPatients(search);
      const patient = loadedPatients.find((item) => item.id === newPatient.id) ?? {
        ...newPatient,
        assignments: []
      };
      setSelectedPatient(patient);
      setNotice(`Patient record created: ${newPatient.patientNumber}.`);
      if (isDoctor) {
        setChartLoading(true);
        const [chart, prescriptionHistory] = await Promise.all([
          getPatientDentalChart(newPatient.id),
          getPatientPrescriptions(newPatient.id)
        ]);
        setDentalChart(chart);
        setPrescriptions(prescriptionHistory.prescriptions);
      }
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Could not create the patient record.");
    } finally {
      setSubmittingPatient(false);
      setChartLoading(false);
    }
  }

  async function handleAddMedication(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setError("");
    setNotice("");
    setSubmittingMedication(true);
    try {
      const medication = await createMedication({
        name: String(form.get("medicationName") ?? ""),
        strength: String(form.get("medicationStrength") ?? ""),
        form: String(form.get("medicationForm") ?? "")
      });
      setMedications((current) => [...current, medication].sort((left, right) => left.name.localeCompare(right.name)));
      formElement.reset();
      setNotice(`${medication.name} was added to the clinic medication catalog.`);
    } catch (medicationError) {
      setError(medicationError instanceof Error ? medicationError.message : "Could not add this medicine.");
    } finally {
      setSubmittingMedication(false);
    }
  }

  async function handleCreatePrescription(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!selectedPatient) {
      return;
    }
    setSubmittingPrescription(true);
    setError("");
    setNotice("");
    try {
      const created = await createPatientPrescription(selectedPatient.id, {
        notes: prescriptionNotes.trim() || undefined,
        items: prescriptionItems.map((item) => ({
          ...(item.medicationId ? { medicationId: item.medicationId } : {}),
          medicationName: item.medicationName.trim(),
          dosage: item.dosage.trim() || undefined,
          frequency: item.frequency.trim() || undefined,
          duration: item.duration.trim() || undefined,
          instructions: item.instructions.trim() || undefined
        }))
      });
      setPrescriptions((current) => [created, ...current]);
      setPrintPrescription(created);
      setPrescriptionItems([{ medicationId: "", medicationName: "", dosage: "", frequency: "", duration: "", instructions: "" }]);
      setPrescriptionNotes("");
      setNotice("Prescription saved to the patient's record. Print it for the patient.");
    } catch (prescriptionError) {
      setError(prescriptionError instanceof Error ? prescriptionError.message : "Could not save this prescription.");
    } finally {
      setSubmittingPrescription(false);
    }
  }

  async function handleAddCondition(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!selectedPatient || selectedTooth === null) {
      return;
    }

    setError("");
    setNotice("");
    setSubmittingCondition(true);
    try {
      await addToothCondition(selectedPatient.id, {
        toothNumber: selectedTooth,
        condition,
        surface: surface || undefined,
        notes: notes.trim() || undefined
      });
      setDentalChart(await getPatientDentalChart(selectedPatient.id));
      setNotes("");
      setNotice(`Tooth ${selectedTooth} was added to the patient's dated clinical history.`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save the tooth record.");
    } finally {
      setSubmittingCondition(false);
    }
  }

  const latestConditions = new Map<number, ToothCondition>();
  for (const item of dentalChart?.chart?.toothConditions ?? []) {
    if (!latestConditions.has(item.toothNumber)) {
      latestConditions.set(item.toothNumber, item);
    }
  }

  return (
    <section className="workspace-card patient-care-card">
      <div className="section-icon"><Stethoscope size={21} /></div>
      <p className="eyebrow">CLINICAL WORKSPACE</p>
      <h2>Patient records &amp; dental chart</h2>
      <p className="muted-copy">
        Search real clinic records or register a patient. {isDoctor ? "Assigned patients can be charted using FDI tooth numbering." : "New patients must be assigned to an active doctor."}
      </p>

      <form className="patient-create-form" onSubmit={handleCreatePatient}>
        <h3><Plus size={16} /> Register a patient</h3>
        <div className="form-grid">
          <label>
            Patient full name
            <input name="fullName" autoComplete="name" minLength={2} maxLength={191} required />
          </label>
          <label>
            Mobile number
            <input name="mobile" type="tel" autoComplete="tel" placeholder="+919876543210" minLength={8} maxLength={24} required />
          </label>
          <label>
            Email <span className="optional-label">Optional</span>
            <input name="email" type="email" autoComplete="email" maxLength={191} />
          </label>
          <label>
            Date of birth <span className="optional-label">Optional</span>
            <input name="dateOfBirth" type="date" />
          </label>
          {!isDoctor && (
            <label>
              Assigned doctor
              <select name="doctorId" required defaultValue="">
                <option value="" disabled>Select an active doctor</option>
                {doctors.map((doctor) => (
                  <option value={doctor.id} key={doctor.id}>
                    {doctor.user.fullName}{doctor.specialization ? ` · ${doctor.specialization}` : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="form-grid-wide">
            <button className="primary-button" type="submit" disabled={submittingPatient || (!isDoctor && doctors.length === 0)}>
              {submittingPatient ? "Saving patient…" : "Save patient record"}
            </button>
            {!isDoctor && doctors.length === 0 && (
              <p className="security-note">Invite and activate a doctor before registering an assigned patient.</p>
            )}
          </div>
        </div>
      </form>

      {(isDoctor || isClinicAdmin) && (
        <section className="medication-catalog-panel">
          <div>
            <p className="eyebrow">CLINIC MEDICATIONS</p>
            <h3>Medication catalog</h3>
            <p className="muted-copy">Add clinic medicines here; doctors can select them directly when writing a prescription.</p>
          </div>
          <form className="form-grid" onSubmit={(event) => void handleAddMedication(event)}>
            <label>
              Medicine name
              <input name="medicationName" minLength={2} maxLength={191} required />
            </label>
            <label>
              Strength <span className="optional-label">Optional</span>
              <input name="medicationStrength" maxLength={100} placeholder="As labeled" />
            </label>
            <label>
              Form <span className="optional-label">Optional</span>
              <input name="medicationForm" maxLength={100} placeholder="Tablet, gel, etc." />
            </label>
            <div className="medication-catalog-action">
              <button className="secondary-button" type="submit" disabled={submittingMedication}>
                {submittingMedication ? "Adding…" : "Add to medication list"}
              </button>
            </div>
          </form>
          {medications.length > 0 && (
            <div className="medication-catalog-list">
              {medications.map((medication) => (
                <span key={medication.id}>
                  {[medication.name, medication.strength, medication.form].filter(Boolean).join(" ")}
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      <div className="patient-record-layout">
        <section className="patient-list-panel" aria-labelledby="patient-search-heading">
          <h3 id="patient-search-heading">Clinic patients</h3>
          <form className="patient-search" onSubmit={handleSearch}>
            <label className="sr-only" htmlFor="patient-search-input">Search clinic patients</label>
            <input
              id="patient-search-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name, patient number, mobile"
            />
            <button className="secondary-button" type="submit" aria-label="Search patients">
              <Search size={16} />
            </button>
          </form>
          {patientLoading ? (
            <p className="empty-copy">Loading clinic records…</p>
          ) : patients.length ? (
            <div className="patient-results">
              {patients.map((patient) => (
                <button
                  type="button"
                  className={`patient-result ${selectedPatient?.id === patient.id ? "selected" : ""}`}
                  key={patient.id}
                  onClick={() => void handlePatientSelect(patient)}
                >
                  <span className="patient-avatar">{patient.fullName.slice(0, 1).toUpperCase()}</span>
                  <span className="patient-result-copy">
                    <strong>{patient.fullName}</strong>
                    <small>{patient.patientNumber} · {patient.mobile}</small>
                  </span>
                  <span className="patient-assigned">
                    {patient.assignments[0]?.doctor.user.fullName ?? "Assigned"}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="empty-copy">No patient records match this search.</p>
          )}
        </section>

        <section className="dental-chart-panel" aria-labelledby="dental-chart-heading">
          {selectedPatient && (
            <PatientBillingPanel key={selectedPatient.id} patientId={selectedPatient.id} user={user} />
          )}
          {!selectedPatient ? (
            <div className="chart-placeholder">
              <Stethoscope size={24} />
              <h3 id="dental-chart-heading">Select a patient</h3>
              <p>Their chart and dated tooth history will be shown here.</p>
            </div>
          ) : !isDoctor ? (
            <div className="chart-placeholder">
              <Users size={24} />
              <h3 id="dental-chart-heading">{selectedPatient.fullName}</h3>
              <p>{selectedPatient.patientNumber} · The assigned doctor maintains this patient's dental chart.</p>
            </div>
          ) : chartLoading ? (
            <div className="chart-placeholder"><p>Loading assigned patient's dental chart…</p></div>
          ) : (
            <>
              <div className="chart-heading">
                <div>
                  <p className="eyebrow">FDI TOOTH NUMBERING</p>
                  <h3 id="dental-chart-heading">{selectedPatient.fullName}</h3>
                  <p>{selectedPatient.patientNumber}</p>
                </div>
              </div>
              <label className="primary-tooth-toggle">
                <input
                  type="checkbox"
                  checked={showPrimaryTeeth}
                  onChange={(event) => setShowPrimaryTeeth(event.target.checked)}
                />
                Include primary (child) teeth
              </label>
              <div className="tooth-arch">
                <span className="arch-label">{showPrimaryTeeth ? "UPPER PRIMARY" : "UPPER PERMANENT"}</span>
                <div className={`tooth-grid ${showPrimaryTeeth ? "primary-tooth-grid" : ""}`}>
                  {(showPrimaryTeeth ? primaryUpperTeeth : permanentUpperTeeth).map((tooth) => (
                    <ToothButton
                      key={tooth}
                      tooth={tooth}
                      record={latestConditions.get(tooth)}
                      selected={selectedTooth === tooth}
                      onSelect={setSelectedTooth}
                    />
                  ))}
                </div>
                <span className="arch-label lower-arch">{showPrimaryTeeth ? "LOWER PRIMARY" : "LOWER PERMANENT"}</span>
                <div className={`tooth-grid lower-tooth-grid ${showPrimaryTeeth ? "primary-tooth-grid" : ""}`}>
                  {(showPrimaryTeeth ? primaryLowerTeeth : permanentLowerTeeth).map((tooth) => (
                    <ToothButton
                      key={tooth}
                      tooth={tooth}
                      record={latestConditions.get(tooth)}
                      selected={selectedTooth === tooth}
                      onSelect={setSelectedTooth}
                    />
                  ))}
                </div>
              </div>
              <p className="chart-key">Tap a tooth to record a condition. New entries are appended to the clinical history.</p>
              {selectedTooth !== null && (
                <form className="tooth-entry-form" onSubmit={handleAddCondition}>
                  <h4>Record tooth {selectedTooth}</h4>
                  <div className="form-grid">
                    <label>
                      Condition
                      <select value={condition} onChange={(event) => setCondition(event.target.value)}>
                        <option value="CARIES">Caries</option>
                        <option value="FRACTURE">Fracture</option>
                        <option value="MISSING">Missing</option>
                        <option value="RESTORED">Restored</option>
                        <option value="ROOT_CANAL_TREATED">Root canal treated</option>
                        <option value="CROWNED">Crowned</option>
                        <option value="IMPLANT">Implant</option>
                        <option value="EXTRACTION_PLANNED">Extraction planned</option>
                        <option value="HEALTHY">Healthy</option>
                      </select>
                    </label>
                    <label>
                      Surface <span className="optional-label">Optional</span>
                      <select value={surface} onChange={(event) => setSurface(event.target.value)}>
                        <option value="">Not specified</option>
                        <option value="MESIAL">Mesial</option>
                        <option value="DISTAL">Distal</option>
                        <option value="OCCLUSAL">Occlusal</option>
                        <option value="INCISAL">Incisal</option>
                        <option value="BUCCAL">Buccal</option>
                        <option value="LINGUAL">Lingual</option>
                        <option value="PALATAL">Palatal</option>
                      </select>
                    </label>
                    <label className="form-grid-wide">
                      Clinical note <span className="optional-label">Optional</span>
                      <textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={2000} rows={3} />
                    </label>
                    <div className="form-grid-wide">
                      <button className="primary-button" type="submit" disabled={submittingCondition}>
                        {submittingCondition ? "Saving clinical entry…" : "Add to clinical history"}
                      </button>
                    </div>
                  </div>
                </form>
              )}
              <div className="tooth-history">
                <h4>Recent tooth history</h4>
                {dentalChart?.chart?.toothConditions.length ? (
                  dentalChart.chart.toothConditions.slice(0, 8).map((item) => (
                    <article className="tooth-history-entry" key={item.id}>
                      <span className="tooth-history-number">{item.toothNumber}</span>
                      <div>
                        <strong>{formatCondition(item.condition)}{item.surface ? ` · ${formatSurface(item.surface)}` : ""}</strong>
                        {item.notes && <p>{item.notes}</p>}
                        <small>{item.recordedBy.fullName} · {new Date(item.recordedAt).toLocaleDateString()}</small>
                      </div>
                    </article>
                  ))
                ) : (
                  <p className="empty-copy">No tooth conditions recorded for this patient.</p>
                )}
              </div>
              <section className="prescription-editor" aria-labelledby="prescription-editor-title">
                <div className="prescription-section-heading">
                  <div>
                    <p className="eyebrow">DOCTOR-AUTHORED</p>
                    <h4 id="prescription-editor-title"><FileText size={17} /> New prescription</h4>
                  </div>
                  <span className="optional-label">Saved to this patient record</span>
                </div>
                <form className="form-stack" onSubmit={(event) => void handleCreatePrescription(event)}>
                  {prescriptionItems.map((item, index) => (
                    <div className="prescription-item-fields" key={index}>
                      <label className="form-grid-wide">
                        Choose a clinic medicine <span className="optional-label">Or enter a new name below</span>
                        <select
                          value={item.medicationId || "__manual__"}
                          onChange={(event) => {
                            const selectedMedication = medications.find((medication) => medication.id === event.target.value);
                            setPrescriptionItems((current) => current.map((entry, itemIndex) =>
                              itemIndex === index
                                ? {
                                    ...entry,
                                    medicationId: selectedMedication?.id ?? "",
                                    medicationName: selectedMedication
                                      ? [selectedMedication.name, selectedMedication.strength, selectedMedication.form].filter(Boolean).join(" ")
                                      : ""
                                  }
                                : entry
                            ));
                          }}
                        >
                          <option value="__manual__">Enter a medicine manually</option>
                          {medications.map((medication) => (
                            <option value={medication.id} key={medication.id}>
                              {[medication.name, medication.strength, medication.form].filter(Boolean).join(" ")}
                            </option>
                          ))}
                        </select>
                      </label>
                      {!item.medicationId && (
                        <label className="form-grid-wide">
                          Medicine name
                          <input
                            value={item.medicationName}
                            onChange={(event) => setPrescriptionItems((current) => current.map((entry, itemIndex) =>
                              itemIndex === index ? { ...entry, medicationName: event.target.value } : entry
                            ))}
                            minLength={2}
                            maxLength={191}
                            required
                          />
                        </label>
                      )}
                      <label>
                        Dose
                        <input value={item.dosage} onChange={(event) => setPrescriptionItems((current) => current.map((entry, itemIndex) =>
                          itemIndex === index ? { ...entry, dosage: event.target.value } : entry
                        ))} maxLength={100} placeholder="As directed" />
                      </label>
                      <label>
                        Frequency
                        <input value={item.frequency} onChange={(event) => setPrescriptionItems((current) => current.map((entry, itemIndex) =>
                          itemIndex === index ? { ...entry, frequency: event.target.value } : entry
                        ))} maxLength={100} placeholder="e.g. twice daily" />
                      </label>
                      <label>
                        Duration
                        <input value={item.duration} onChange={(event) => setPrescriptionItems((current) => current.map((entry, itemIndex) =>
                          itemIndex === index ? { ...entry, duration: event.target.value } : entry
                        ))} maxLength={100} placeholder="e.g. 5 days" />
                      </label>
                      <label className="form-grid-wide">
                        Instructions
                        <input value={item.instructions} onChange={(event) => setPrescriptionItems((current) => current.map((entry, itemIndex) =>
                          itemIndex === index ? { ...entry, instructions: event.target.value } : entry
                        ))} maxLength={500} placeholder="After meals, if prescribed" />
                      </label>
                      {prescriptionItems.length > 1 && (
                        <button type="button" className="back-link remove-hours" onClick={() => setPrescriptionItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}>
                          Remove medicine
                        </button>
                      )}
                    </div>
                  ))}
                  <button type="button" className="secondary-button" onClick={() => setPrescriptionItems((current) => [
                    ...current,
                    { medicationId: "", medicationName: "", dosage: "", frequency: "", duration: "", instructions: "" }
                  ])}>
                    <Plus size={15} /> Add medicine
                  </button>
                  <label>
                    Clinical notes
                    <textarea rows={2} maxLength={4000} value={prescriptionNotes} onChange={(event) => setPrescriptionNotes(event.target.value)} />
                  </label>
                  <button type="submit" className="primary-button" disabled={submittingPrescription}>
                    {submittingPrescription ? "Saving prescription…" : "Save prescription"}
                  </button>
                </form>
                <div className="prescription-history-list">
                  <h4>Prescription history</h4>
                  {prescriptions.length ? prescriptions.map((prescription) => (
                    <article className="prescription-history-item" key={prescription.id}>
                      <div>
                        <strong>{new Date(prescription.issuedAt).toLocaleDateString()} · {prescription.items.map((item) => item.medicationName).join(", ")}</strong>
                        {prescription.notes && <small>{prescription.notes}</small>}
                      </div>
                      <button type="button" className="secondary-button" onClick={() => setPrintPrescription(prescription)}>
                        <Printer size={15} /> Print
                      </button>
                    </article>
                  )) : <p className="empty-copy">No prescriptions recorded yet.</p>}
                </div>
              </section>
            </>
          )}
        </section>
      </div>

      {printPrescription && (
        <PrescriptionPrint
          prescription={printPrescription}
          onClose={() => setPrintPrescription(null)}
        />
      )}
      {error && <p className="form-error workspace-message" role="alert">{error}</p>}
      {notice && <p className="success-message workspace-message" role="status">{notice}</p>}
    </section>
  );
}

function PatientBillingPanel({ patientId, user }: { patientId: string; user: AppUser }) {
  const [invoices, setInvoices] = useState<ClinicInvoice[]>([]);
  const [items, setItems] = useState([{ description: "", quantity: "1", unitPrice: "" }]);
  const [dueAt, setDueAt] = useState("");
  const [cashAmounts, setCashAmounts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const canRecordCash = user.roles.some((role) => ["CLINIC_ADMIN", "RECEPTIONIST"].includes(role.code));

  async function refreshInvoices() {
    setInvoices(await getPatientInvoices(patientId));
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getPatientInvoices(patientId)
      .then((result) => {
        if (active) setInvoices(result);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load patient invoices.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [patientId]);

  async function handleCreateInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const invoiceItems = items.map((item) => ({
        description: item.description.trim(),
        quantity: Number(item.quantity),
        unitPriceMinor: Math.round(Number(item.unitPrice) * 100)
      }));
      if (invoiceItems.some((item) =>
        !item.description || !Number.isInteger(item.quantity) || item.quantity < 1 ||
        !Number.isSafeInteger(item.unitPriceMinor) || item.unitPriceMinor < 1
      )) {
        setError("Enter a description, whole-number quantity and valid amount for every line.");
        return;
      }
      await createPatientInvoice(patientId, { ...(dueAt ? { dueAt } : {}), items: invoiceItems });
      setItems([{ description: "", quantity: "1", unitPrice: "" }]);
      setDueAt("");
      setNotice("Invoice created and added to this patient's account.");
      await refreshInvoices();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create the invoice.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCashPayment(invoice: ClinicInvoice) {
    const amountMinor = Math.round(Number(cashAmounts[invoice.id]) * 100);
    if (!Number.isSafeInteger(amountMinor) || amountMinor < 1 || amountMinor > invoice.remainingMinor) {
      setError("Enter a valid cash amount no greater than the outstanding balance.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await recordCashPayment(invoice.id, amountMinor);
      setCashAmounts((current) => ({ ...current, [invoice.id]: "" }));
      setNotice(`Cash payment recorded for ${invoice.invoiceNumber}.`);
      await refreshInvoices();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not record this cash payment.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="patient-billing-panel" aria-labelledby="patient-billing-heading">
      <div className="patient-billing-heading">
        <div>
          <p className="eyebrow">PATIENT ACCOUNT</p>
          <h3 id="patient-billing-heading">Invoices and payments</h3>
        </div>
        {loading && <span className="optional-label">Loading…</span>}
      </div>
      {invoices.length > 0 ? (
        <div className="patient-invoice-list">
          {invoices.map((invoice) => (
            <article className="patient-invoice-card" key={invoice.id}>
              <div className="patient-invoice-summary">
                <div>
                  <strong>{invoice.invoiceNumber}</strong>
                  <small>
                    {invoice.issuedAt ? new Date(invoice.issuedAt).toLocaleDateString() : "Not dated"}
                    {invoice.dueAt ? ` · Due ${new Date(invoice.dueAt).toLocaleDateString()}` : ""}
                  </small>
                </div>
                <div className="patient-invoice-amounts">
                  <strong>{formatMoney(invoice.totalMinor, invoice.currency)}</strong>
                  <small>{invoice.remainingMinor > 0 ? `${formatMoney(invoice.remainingMinor, invoice.currency)} due` : "Paid"}</small>
                </div>
              </div>
              <ul className="patient-invoice-items">
                {invoice.items.map((item) => (
                  <li key={item.id}>
                    <span>{item.description} · {item.quantityHundredths / 100} × {formatMoney(item.unitPriceMinor, invoice.currency)}</span>
                    <strong>{formatMoney(item.lineTotalMinor, invoice.currency)}</strong>
                  </li>
                ))}
              </ul>
              {canRecordCash && invoice.remainingMinor > 0 && (
                <form
                  className="patient-invoice-cash-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void handleCashPayment(invoice);
                  }}
                >
                  <label>
                    Cash received
                    <input
                      type="number"
                      min="0.01"
                      max={(invoice.remainingMinor / 100).toFixed(2)}
                      step="0.01"
                      required
                      value={cashAmounts[invoice.id] ?? ""}
                      onChange={(event) => setCashAmounts((current) => ({ ...current, [invoice.id]: event.target.value }))}
                      placeholder={`Up to ${(invoice.remainingMinor / 100).toFixed(2)}`}
                    />
                  </label>
                  <button className="secondary-button" type="submit" disabled={saving}>Record cash</button>
                </form>
              )}
            </article>
          ))}
        </div>
      ) : !loading ? (
        <p className="empty-copy">No invoices have been issued for this patient.</p>
      ) : null}
      <form className="patient-invoice-create" onSubmit={(event) => void handleCreateInvoice(event)}>
        <h4>Create invoice</h4>
        {items.map((item, index) => (
          <div className="patient-invoice-line" key={index}>
            <label>
              Service or item
              <input
                required
                maxLength={191}
                value={item.description}
                onChange={(event) => setItems((current) => current.map((line, lineIndex) =>
                  lineIndex === index ? { ...line, description: event.target.value } : line
                ))}
                placeholder="Consultation, treatment, medicine…"
              />
            </label>
            <label>
              Qty
              <input
                required
                type="number"
                min="1"
                max="1000"
                step="1"
                value={item.quantity}
                onChange={(event) => setItems((current) => current.map((line, lineIndex) =>
                  lineIndex === index ? { ...line, quantity: event.target.value } : line
                ))}
              />
            </label>
            <label>
              Unit price (INR)
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={item.unitPrice}
                onChange={(event) => setItems((current) => current.map((line, lineIndex) =>
                  lineIndex === index ? { ...line, unitPrice: event.target.value } : line
                ))}
                placeholder="0.00"
              />
            </label>
            {items.length > 1 && (
              <button
                className="back-link remove-hours"
                type="button"
                onClick={() => setItems((current) => current.filter((_, lineIndex) => lineIndex !== index))}
              >
                Remove
              </button>
            )}
          </div>
        ))}
        <div className="patient-invoice-actions">
          <label>
            Due date <span className="optional-label">Optional</span>
            <input type="date" value={dueAt} onChange={(event) => setDueAt(event.target.value)} />
          </label>
          <button
            type="button"
            className="secondary-button"
            onClick={() => setItems((current) => [...current, { description: "", quantity: "1", unitPrice: "" }])}
          >
            <Plus size={15} /> Add line
          </button>
          <button className="primary-button" type="submit" disabled={saving}>
            {saving ? "Saving…" : "Issue invoice"}
          </button>
        </div>
      </form>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="success-message" role="status">{notice}</p>}
    </section>
  );
}

function PrescriptionPrint({
  prescription,
  onClose
}: {
  prescription: PrintablePrescription;
  onClose: () => void;
}) {
  const accent = prescription.doctor.prescriptionAccentColor || "#168b8d";
  const doctorName = prescription.doctor.user.fullName;
  const clinicName = prescription.clinic.brandName || prescription.clinic.name;
  const age = prescription.patient.dateOfBirth ? calculateAge(prescription.patient.dateOfBirth) : null;

  return (
    <div className="prescription-overlay">
      <div className="prescription-toolbar">
        <strong>Prescription preview</strong>
        <div>
          <button type="button" className="primary-button" onClick={() => window.print()}><Printer size={15} /> Print</button>
          <button type="button" className="secondary-button" onClick={onClose}>Close</button>
        </div>
      </div>
      <article className="prescription-print" style={{ borderColor: accent }}>
        <header className="prescription-header" style={{ borderColor: accent }}>
          <div className="prescription-clinic">
            {prescription.clinic.logoUrl
              ? <img src={prescription.clinic.logoUrl} alt={`${clinicName} logo`} />
              : <span className="prescription-rx-mark">Rx</span>}
            <div>
              <h1 style={{ color: accent }}>{clinicName}</h1>
              {clinicName !== prescription.clinic.name && <p>{prescription.clinic.name}</p>}
              {prescription.clinic.address && <small>{prescription.clinic.address}</small>}
            </div>
          </div>
          <div className="prescription-doctor">
            <strong>Dr. {doctorName}</strong>
            {prescription.doctor.specialization && <span>{prescription.doctor.specialization}</span>}
            {prescription.doctor.registrationNumber && <small>Reg. No. {prescription.doctor.registrationNumber}</small>}
            {prescription.doctor.user.phone && <small>Contact: {prescription.doctor.user.phone}</small>}
          </div>
        </header>
        <div className="prescription-contact" style={{ borderColor: accent }}>
          {prescription.clinic.phone && <span>Clinic: {prescription.clinic.phone}</span>}
          {prescription.clinic.email && <span>{prescription.clinic.email}</span>}
        </div>
        <div className="prescription-patient">
          <span><strong>Name:</strong> {prescription.patient.fullName}</span>
          <span><strong>Case ID:</strong> {prescription.patient.patientNumber}</span>
          <span><strong>Age / Sex:</strong> {age === null ? "—" : age} / {prescription.patient.gender || "—"}</span>
          <span><strong>Date:</strong> {new Date(prescription.issuedAt).toLocaleDateString()}</span>
          <span><strong>Contact:</strong> {prescription.patient.mobile}</span>
        </div>
        <div className="prescription-rx" style={{ color: accent }}>℞</div>
        <div className="prescription-items">
          {prescription.items.map((item, index) => (
            <section className="prescription-medicine" key={item.id}>
              <strong>{index + 1}. {item.medicationName}</strong>
              <span>{[item.dosage, item.frequency, item.duration].filter(Boolean).join(" · ")}</span>
              {item.instructions && <small>{item.instructions}</small>}
            </section>
          ))}
        </div>
        {prescription.notes && (
          <div className="prescription-clinical-notes">
            <strong>Clinical notes</strong>
            <p>{prescription.notes}</p>
          </div>
        )}
        <div className="prescription-signature" style={{ borderColor: accent }}>
          <span>Doctor's signature</span>
          <strong>Dr. {doctorName}</strong>
        </div>
        {prescription.doctor.prescriptionFooter && (
          <footer className="prescription-footer" style={{ color: accent }}>{prescription.doctor.prescriptionFooter}</footer>
        )}
      </article>
    </div>
  );
}

function calculateAge(dateOfBirth: string): number | null {
  const birthDate = new Date(dateOfBirth);
  if (Number.isNaN(birthDate.getTime())) {
    return null;
  }
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  if (
    today.getMonth() < birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())
  ) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

function ToothButton({
  tooth,
  record,
  selected,
  onSelect
}: {
  tooth: number;
  record: ToothCondition | undefined;
  selected: boolean;
  onSelect: (toothNumber: number) => void;
}) {
  return (
    <button
      type="button"
      className={`tooth-button ${record ? "has-record" : ""} ${selected ? "selected" : ""}`}
      title={record ? `${record.condition}${record.surface ? ` · ${record.surface}` : ""}` : `Tooth ${tooth}`}
      aria-label={`Tooth ${tooth}${record ? `, latest condition ${formatCondition(record.condition)}` : ", no entries"}`}
      onClick={() => onSelect(tooth)}
    >
      {tooth}
    </button>
  );
}

function formatCondition(condition: string): string {
  return condition
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

function formatMoney(amountMinor: number, currency: string): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency
  }).format(amountMinor / 100);
}

function formatSurface(surface: string): string {
  return surface.charAt(0) + surface.slice(1).toLowerCase();
}

function Brand({ brandName = defaultBrandName, logoUrl }: { brandName?: string; logoUrl?: string | null }) {
  return (
    <div className="brand">
      {logoUrl ? <img className="brand-logo" src={logoUrl} alt="" /> : <span className="brand-mark"><Activity size={19} /></span>}
      <span>{brandName}</span>
    </div>
  );
}
