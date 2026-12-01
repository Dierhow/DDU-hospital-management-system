
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "./auth/useAuth";

import { AlertTriangle, X } from "lucide-react";

import "./index.css";
import "./styles/header.css";
import "./styles/dialog.css";
import "./styles/reports.css";
import "./styles/admin.css";
import "./styles/auth.css";
import "./styles/dark-mode.css";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import ProfileSettings from "./components/ProfileSettings";
import PageHeading from "./components/PageHeading";

import AdminApp from "./pages/AdminApp";
import NurseApp from "./pages/NurseApp";
import ReceptionApp from "./pages/ReceptionApp";
import AdminSignup from "./pages/AdminSignup";
import RoleHome from "./pages/RoleHome";
import Login from "./pages/Login";

import Dashboard from "./pages/Dashboard";
import PatientQueue from "./pages/PatientQueue";
import Consultation from "./pages/Consultation";
import LabResults from "./pages/LabResults";
import LabReport from "./pages/LabReport";
import EmptyModule from "./pages/EmptyModule";

const API = import.meta.env.VITE_API_URL;

export default function App() {
    const { user, isLoading = false, logout } = useAuth();
    const [profileState, setProfileState] = useState({ sourceUser: user, profile: user });
    const profile = profileState.sourceUser === user ? profileState.profile : user;

    const [patients, setPatients] = useState([]);
    const [patientsLoading, setPatientsLoading] = useState(true);
    const [patientsError, setPatientsError] = useState("");

    const [page, setPage] = useState("Dashboard");
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("All");

    const [selectedPatient, setSelectedPatient] = useState(null);
    const [selectedLab, setSelectedLab] = useState(null);

    const [notice, setNotice] = useState("");
    const [mobileOpen, setMobileOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    // Load real patients from Laravel/PostgreSQL.
    const fetchPatients = useCallback(async () => {
        const token = localStorage.getItem("hospital_token");

        if (!token || !API) {
            throw new Error("Your API connection or login session is missing.");
        }

        const response = await fetch(`${API}/patients`, {
                method: "GET",
                headers: {
                    Accept: "application/json",
                    Authorization: `Bearer ${token}`,
                },
            });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load patients.");
        }

        // Supports either a plain array or Laravel pagination.
        return Array.isArray(data) ? data : data.data ?? [];
    }, []);

    const reloadPatients = useCallback(async () => {
        setPatientsLoading(true);
        try {
            const records = await fetchPatients();
            setPatients(records);
            setPatientsError("");
        } catch (error) {
            setPatientsError(error.message || "Unable to connect to the hospital server.");
        } finally {
            setPatientsLoading(false);
        }
    }, [fetchPatients]);

    // Show signup page at /admin-signup without changing dashboard navigation.
   const currentPath = window.location.pathname.toLowerCase().replace(/\/+$/, "");
const isAdminSignup = ["/admin-signup", "/adminsignup", "/signup"].includes(currentPath);

    useEffect(() => {
        if (!user || isAdminSignup) return undefined;

        let cancelled = false;
        fetchPatients()
            .then((records) => {
                if (!cancelled) {
                    setPatients(records);
                    setPatientsError("");
                }
            })
            .catch((error) => {
                if (!cancelled) {
                    setPatientsError(error.message || "Unable to connect to the hospital server.");
                }
            })
            .finally(() => {
                if (!cancelled) setPatientsLoading(false);
            });

        return () => { cancelled = true; };
    }, [user, isAdminSignup, fetchPatients]);

    // Patient counts.
    const counts = useMemo(() => ({
        waiting: patients.filter(
            (p) => p.status === "Waiting"
        ).length,

        consulting: patients.filter(
            (p) => p.status === "In Consultation"
        ).length,

        completed: patients.filter(
            (p) => p.status === "Completed"
        ).length,

        urgent: patients.filter(
            (p) => ["Urgent", "Emergency"].includes(p.priority)
        ).length,
    }), [patients]);

    // Search and filter patients.
    const visiblePatients = useMemo(() => {
        const q = search.trim().toLowerCase();

        return patients.filter((p) => {
            const name = String(p.name ?? "").toLowerCase();
            const number = String(
                p.number ?? p.patient_number ?? p.patient_code ?? ""
            ).toLowerCase();

            const matchesSearch =
                !q || name.includes(q) || number.includes(q);

            const matchesStatus =
                filter === "All" || p.status === filter;

            const matchesAppointments =
                page !== "Appointments" || p.status === "Waiting";

            const matchesQueue =
                page !== "Patient Queue" || p.status !== "Completed";

            return (
                matchesSearch &&
                matchesStatus &&
                matchesAppointments &&
                matchesQueue
            );
        });
    }, [patients, search, filter, page]);

    function navigate(name) {
        setPage(name);
        setSearch("");
        setFilter("All");
        setNotice("");
        setSelectedPatient(null);
        setSelectedLab(null);
        setMobileOpen(false);
    }

    // Start a patient consultation.
    async function startVisit(patient) {
        if (patient.priority === "Emergency") {
            setNotice(
                "EMERGENCY: initiate immediate emergency assessment and alert the appropriate clinical team."
            );
            return;
        }

        const token = localStorage.getItem("hospital_token");

        try {
            const response = await fetch(
                `${API}/patients/${patient.id}/start-consultation`,
                {
                    method: "POST",
                    headers: {
                        Accept: "application/json",
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to start consultation."
                );
            }

            const updatedPatient = data.patient ?? {
                ...patient,
                status: "In Consultation",
            };

            setPatients((old) =>
                old.map((p) =>
                    p.id === patient.id ? updatedPatient : p
                )
            );

            setSelectedPatient(updatedPatient);
            setNotice("");
        } catch (error) {
            setNotice(error.message);
        }
    }

    // Save consultation to the Laravel database.
    async function saveConsultation(event) {
        event.preventDefault();

        if (!selectedPatient) return;

        const form = new FormData(event.currentTarget);

        const consultation = {
            diagnosis: String(form.get("diagnosis") || "").trim(),
            treatment: String(form.get("treatment") || ""),
            prescription: String(form.get("prescription") || ""),
            labRequest: String(form.get("labRequest") || ""),
            notes: String(form.get("notes") || ""),
        };

        if (!consultation.diagnosis) {
            setNotice("Diagnosis is required.");
            return;
        }

        const token = localStorage.getItem("hospital_token");

        try {
            const response = await fetch(
                `${API}/patients/${selectedPatient.id}/consultation`,
                {
                    method: "POST",
                    headers: {
                        Accept: "application/json",
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(consultation),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to save consultation."
                );
            }

            await reloadPatients();

            setSelectedPatient(null);
            setPage("Dashboard");

            setNotice(
                data.message || "Consultation saved successfully."
            );
        } catch (error) {
            setNotice(error.message);
        }
    }

    function closeDetail() {
        setSelectedPatient(null);
        setSelectedLab(null);
    }

    async function handleLogout() {
        try {
            await logout();

            setPatients([]);
            setPatientsLoading(true);
            setPage("Dashboard");
            setSelectedPatient(null);
            setSelectedLab(null);
            setNotice("");
        } catch (error) {
            setNotice(
                error instanceof Error
                    ? error.message
                    : "Unable to sign out. Please try again."
            );
        }
    }

    // Loading screen while authentication is checked.
if (isLoading) {
    return (
        <main className="session-loading" role="status">
            Checking your secure session...
        </main>
    );
}

// Administrator sign-up page (before the login check, so it shows when signed out)
if (isAdminSignup) {
    return <AdminSignup />;
}

// Staff login
if (!user) {
    return <Login />;
}
if (isAdminSignup) {
        return <AdminSignup />;
    }


    // ===== ADD FROM HERE =====
    const role = String(user.role).toLowerCase();

    if (role === "admin") {
        return <AdminApp user={user} onSignOut={handleLogout} />;
    }
     if (role === "receptionist") {
        return <ReceptionApp user={user} onSignOut={handleLogout} />;
    }

    if (role === "nurse") {
         return <NurseApp user={user} onSignOut={handleLogout} />;
     }

     if (role !== "doctor") {
         return <RoleHome user={user} onSignOut={handleLogout} />;
     }
    // Display staff login if no authenticated user exists.
    if (!user) {
        return <Login />;
    }

    let title = page;

    let subtitle =
        `Manage your ${page.toLowerCase()} and patient care workflow.`;

    if (selectedPatient) {
        title = "Patient Consultation";
        subtitle = `Clinical encounter for ${selectedPatient.name}`;
    } else if (selectedLab) {
        title = "Laboratory Report";
        subtitle = `Report for ${selectedLab.patient}`;
    } else if (page === "Dashboard") {
        subtitle =
            "Your clinical overview and today's patient activity.";
    }

    function renderContent() {
        if (selectedPatient) {
            return (
                <Consultation
                    patient={selectedPatient}
                    onSubmit={saveConsultation}
                    onCancel={() => setSelectedPatient(null)}
                />
            );
        }

        if (selectedLab) {
            return (
                <LabReport
                    result={selectedLab}
                    onClose={() => setSelectedLab(null)}
                />
            );
        }

        if (page === "Settings") {
            return (
                <ProfileSettings
                    profile={profile}
                    roleLabel="Doctor"
                    onProfileSaved={(updatedProfile) =>
                        setProfileState({ sourceUser: user, profile: updatedProfile })
                    }
                />
            );
        }

        if (patientsLoading) {
            return (
                <div className="notice" role="status">
                    Loading patient records from the hospital database...
                </div>
            );
        }

        if (patientsError) {
            return (
                <div className="notice" role="alert">
                    <AlertTriangle size={18} />
                    <span>{patientsError}</span>

                    <button
                        className="icon-button"
                        onClick={loadPatients}
                        aria-label="Retry loading patients"
                    >
                        Retry
                    </button>
                </div>
            );
        }

        if (page === "Dashboard") {
            return (
                <Dashboard
                    patients={patients}
                    counts={counts}
                    onConsult={startVisit}
                    onViewAll={() => navigate("Patient Queue")}
                />
            );
        }

        if (page === "Laboratory") {
            return <LabResults onView={setSelectedLab} />;
        }

        if (
            page === "Patient Queue" ||
            page === "Appointments"
        ) {
            return (
                <PatientQueue
                    title={page}
                    subtitle={
                        page === "Patient Queue"
                            ? "Search patients and review consultation status."
                            : "Scheduled and waiting patient visits."
                    }
                    patients={visiblePatients}
                    search={search}
                    setSearch={setSearch}
                    filter={filter}
                    setFilter={setFilter}
                    onConsult={startVisit}
                />
            );
        }

        return (
            <EmptyModule
                title={page}
                onReturn={() => navigate("Dashboard")}
            />
        );
    }

    return (
        <div className={`app-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
            <Sidebar
                page={page}
                isOpen={mobileOpen}
                isCollapsed={sidebarCollapsed}
                waitingCount={counts.waiting}
                onNavigate={navigate}
                onClose={() => setMobileOpen(false)}
                onToggleCollapsed={() => setSidebarCollapsed((collapsed) => !collapsed)}
                onSignOut={handleLogout}
            />

            {mobileOpen && (
                <button
                    className="mobile-backdrop"
                    aria-label="Close menu overlay"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            <main className="main-content">
                <Header
                    section={
                        selectedPatient
                            ? "Consultation"
                            : selectedLab
                                ? "Laboratory Report"
                                : page
                    }
                    username={profile?.username || user.username}
                    onMenuClick={() =>
                        setMobileOpen((open) => !open)
                    }
                    onSettings={() => navigate("Settings")}
                    onSignOut={handleLogout}
                />

                <section className="page-content">
                    <PageHeading
                        title={title}
                        subtitle={subtitle}
                        onClose={
                            selectedPatient || selectedLab
                                ? closeDetail
                                : null
                        }
                    />

                    {notice && (
                        <div className="notice" role="status">
                            <AlertTriangle size={18} />

                            <span>{notice}</span>

                            <button
                                className="icon-button"
                                onClick={() => setNotice("")}
                                aria-label="Dismiss"
                            >
                                <X size={17} />
                            </button>
                        </div>
                    )}

                    {renderContent()}

                    <footer className="footer">
                        HospitalCare · Doctor workspace

                        <span>
                            Fixed navigation · Responsive layout
                        </span>
                    </footer>
                </section>
            </main>
        </div>
    );
}
