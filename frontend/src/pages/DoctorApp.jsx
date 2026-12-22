import { useEffect, useState } from "react";
import { AlertTriangle, Stethoscope, X } from "lucide-react";

import "../styles/doctor-workspace.css";

import WorkspaceSidebar from "../components/WorkspaceSidebar";
import WorkspaceHeader from "../components/WorkspaceHeader";
import NotificationBell from "../components/NotificationBell";
import ProfileSettings from "../components/ProfileSettings";
import DoctorAppointments from "../components/DoctorAppointments";
import LabRequests from "../components/LabRequests";
import Prescriptions from "../components/Prescriptions";
import MedicalRecords from "../components/MedicalRecords";

import Dashboard from "./Dashboard";
import PatientQueue from "../components/PatientQueue";
import Consultation from "../components/Consultation";
import LabResults from "./LabResults";
import LabReport from "../components/LabReport";

import { doctorNavigation } from "../data/doctorNavigation";
import { doctorApi } from "../services/doctorApi";
import { useViewedNotifications } from "../hooks/useViewedNotifications";

const PAGE_INFO = {
  "Dashboard":     "Your patients, lab results and emergencies.",
  "Patient Queue": "Patients waiting for you, with every emergency first.",
  "Appointments":  "Review your scheduled appointments and open arrived patients.",
  "Consultation":  "Examine the patient, prescribe, order tests and decide what happens next.",
  "Lab Results":   "The tests you ordered, with the patient's name and the result.",
  "Lab Requests":  "Track the laboratory tests you requested and review completed reports.",
  "Prescriptions": "Review prescriptions issued from your consultations.",
  "Medical Records": "Search patient history within your department and care.",
  "Settings":      "Manage your profile and password.",
};

// App.jsx gives this page the signed-in user and the sign-out function.
export default function DoctorApp({ user, onSignOut }) {
  const [page, setPage] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profile, setProfile] = useState(user);               // starts with the login data
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);            // bumped to reload the live lists
  const [consultationId, setConsultationId] = useState(null); // consultation being edited
  const [selectedLab, setSelectedLab] = useState(null);       // lab report being read
  const { viewedIds, markViewed: markNotificationViewed } = useViewedNotifications(
    `doctor:${user?.id ?? user?.username ?? "current-user"}`,
  );

  // Read the real details from the users table.
  useEffect(() => {
    doctorApi.me().then(setProfile).catch((e) => setNotice(e.message));
  }, []);

  function navigate(name) {
    setPage(name);
    setConsultationId(null);
    setSelectedLab(null);
    setNotice("");
    setMobileOpen(false);
  }

  // Show a message at the top of the page
  function showNotice(text) {
    setNotice(text);
    setRefreshKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openConsultation(id) {
    setConsultationId(id);
    setSelectedLab(null);
    setPage("Consultation");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function openAppointment(appointment) {
    if (appointment.visit?.status === "awaiting_results") {
      navigate("Lab Results");
      setNotice("This visit is waiting for laboratory results. View its requests in the Lab Results workspace.");
      return;
    }

    try {
      const result = await doctorApi.viewAppointment(appointment.id);
      if (result.message) showNotice(result.message);
      if (result.consultation_id) openConsultation(result.consultation_id);
    } catch (e) {
      showNotice(e.message);
    }
  }

  // Dashboard: call a patient and open the consultation
  async function callFromDashboard(visit) {
    try {
      const result = await doctorApi.callPatient(visit.id);
      showNotice(result.message);
      openConsultation(result.consultation_id);
    } catch (e) {
      showNotice(e.message);
    }
  }

  function openLab(lab) {
    setSelectedLab(lab);
    setPage("Lab Results");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ----- Name shown in the header and sidebar -----
  const fullName =
    profile.name ||
    [profile.first_name, profile.middle_name, profile.last_name].filter(Boolean).join(" ") ||
    profile.username;

  const initials =
    ((profile.first_name?.[0] ?? "") + (profile.last_name?.[0] ?? "")).toUpperCase() ||
    fullName.slice(0, 2).toUpperCase();

  const [date] = useState(() => new Intl.DateTimeFormat("en", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date()));

  function renderContent() {
    if (page === "Patient Queue") {
      return <PatientQueue onMessage={showNotice} onOpenConsultation={openConsultation} />;
    }

    if (page === "Consultation") {
      return (
        <Consultation
          consultationId={consultationId}
          onOpen={openConsultation}
          onBack={() => navigate("Patient Queue")}
          onLabResults={(message) => {
            navigate("Lab Results");
            showNotice(message);
          }}
          onDone={() => {
            setRefreshKey((key) => key + 1);
            navigate("Dashboard");
          }}
          onMessage={showNotice}
        />
      );
    }

    if (page === "Appointments") {
      return <DoctorAppointments refreshKey={refreshKey} onVisit={openAppointment} />;
    }

    if (page === "Lab Results") {
      if (selectedLab) {
        return (
          <LabReport
            result={selectedLab}
            onClose={() => setSelectedLab(null)}
            onChanged={() => { setSelectedLab(null); setRefreshKey((k) => k + 1); }}
            onMessage={showNotice}
          />
        );
      }

      return <LabResults refreshKey={refreshKey} onView={setSelectedLab} />;
    }

    if (page === "Lab Requests") {
      return <LabRequests refreshKey={refreshKey} onView={openLab} />;
    }

    if (page === "Prescriptions") {
      return <Prescriptions refreshKey={refreshKey} onMessage={showNotice} />;
    }

    if (page === "Medical Records") {
      return <MedicalRecords />;
    }

    if (page === "Settings") {
      return <ProfileSettings profile={profile} roleLabel="Doctor" onProfileSaved={setProfile} />;
    }

    return (
      <Dashboard
        firstName={profile.first_name || fullName}
        refreshKey={refreshKey}
        onNavigate={navigate}
        onMessage={showNotice}
        onOpenConsultation={openConsultation}
        onCall={callFromDashboard}
        onOpenLab={openLab}
      />
    );
  }

  const title = selectedLab ? "Laboratory Report" : page;

  return (
    <div className={`app-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>

      <WorkspaceSidebar
        items={doctorNavigation}
        page={page}
        isOpen={mobileOpen}
        isCollapsed={sidebarCollapsed}
        profile={{ initials, name: fullName }}
        roleLabel="Doctor"
        menuTitle="CLINICAL"
        tip={{
          icon: Stethoscope,
          title: "Emergencies first",
          text: "The bell alerts you to every emergency and every lab result you ordered.",
        }}
        onNavigate={navigate}
        onClose={() => setMobileOpen(false)}
        onToggleCollapsed={() => setSidebarCollapsed((collapsed) => !collapsed)}
        onSignOut={onSignOut}
      />

      {mobileOpen && (
        <button className="mobile-backdrop" aria-label="Close menu overlay" onClick={() => setMobileOpen(false)} />
      )}

      <main className="main-content">

        <WorkspaceHeader
          crumbRoot="Clinic"
          section={title}
          date={date}
          username={profile.username}
          profileAtEnd
          initials={initials}
          onSettings={() => navigate("Settings")}
          onSignOut={onSignOut}
          onMenuClick={() => setMobileOpen((open) => !open)}
          actions={
            <NotificationBell
              viewedIds={viewedIds}
              onViewNotification={markNotificationViewed}
              onNavigate={(name, item) => (
                item?.type === "rx_rejected"
                  ? navigate("Prescriptions")
                  : item?.consultation_id
                    ? openConsultation(item.consultation_id)
                    : navigate(name)
              )}
            />
          }
        />

        <section className="page-content">

          <div className="page-heading">
            <div>
              <span className="eyebrow">DOCTOR WORKSPACE</span>
              <h1>{title}</h1>
              <p>{PAGE_INFO[page]}</p>
            </div>
          </div>

          {notice && (
            <div className="notice" role="status">
              <AlertTriangle size={18} />
              <span>{notice}</span>
              <button className="icon-button" onClick={() => setNotice("")} aria-label="Dismiss">
                <X size={17} />
              </button>
            </div>
          )}

          {renderContent()}

          <footer className="footer">
            DDU Hospital · Doctor workspace
            <span>Fixed navigation · Responsive layout</span>
          </footer>

        </section>
      </main>

    </div>
  );
}
