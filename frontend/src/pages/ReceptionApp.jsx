import { useEffect, useState } from "react";
import { AlertTriangle, HeartPulse, X } from "lucide-react";

import "../styles/admin.css";           // shared form look
import "../styles/staff-actions.css";   // small row buttons
import "../styles/reception.css";

import WorkspaceSidebar from "../components/WorkspaceSidebar";
import WorkspaceHeader from "../components/WorkspaceHeader";
import ProfileSettings from "../components/ProfileSettings";

import ReceptionDashboard from "./ReceptionDashboard";
import Patients from "../components/Patients";
import Appointments from "../components/Appointments";
import Arrivals from "../components/Arrivals";
import EmergencyDialog from "../components/EmergencyDialog";

import { receptionNavigation } from "../data/receptionNavigation";
import { receptionApi } from "../services/receptionApi";

const PAGE_INFO = {
  "Dashboard":    "Today at the front desk.",
  "Patients":     "Register patients, keep their details up to date and record arrivals.",
  "Appointments": "Book appointments and mark patients as they arrive.",
  "Arrivals":     "Everyone who arrived today and where they are now.",
  "Settings":     "Manage your profile and password.",
};

export default function ReceptionApp({ user, onSignOut }) {
  const [page, setPage] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profile, setProfile] = useState(user);        // starts with the login data
  const [notice, setNotice] = useState("");
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);     // bumped to reload the live lists

  // Read the real details from the users table.
  useEffect(() => {
    receptionApi.me().then(setProfile).catch((e) => setNotice(e.message));
  }, []);

  function navigate(name) {
    setPage(name);
    setNotice("");
    setMobileOpen(false);
  }

  // Show a message at the top of the page
  function showNotice(text) {
    setNotice(text);
    setRefreshKey((k) => k + 1);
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

  function renderContent() {
    if (page === "Patients") return <Patients onMessage={showNotice} />;
    if (page === "Appointments") return <Appointments onMessage={showNotice} />;
    if (page === "Arrivals") return <Arrivals refreshKey={refreshKey} />;

    if (page === "Settings") {
      return <ProfileSettings profile={profile} roleLabel="Receptionist" onProfileSaved={setProfile} />;
    }

    return (
      <ReceptionDashboard
        firstName={profile.first_name || fullName}
        refreshKey={refreshKey}
        onNavigate={navigate}
        onMessage={showNotice}
      />
    );
  }

  return (
    <div className={`app-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>

      <WorkspaceSidebar
        items={receptionNavigation}
        page={page}
        isOpen={mobileOpen}
        isCollapsed={sidebarCollapsed}
        profile={{ initials, name: fullName }}
        roleLabel="Receptionist"
        menuTitle="FRONT DESK"
        tip={{
          icon: HeartPulse,
          title: "Route appointments",
          text: "Doctor-assigned appointments go to that doctor's queue. Other arrivals go to triage.",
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
          crumbRoot="Front desk"
          section={page}
          username={profile.username || fullName}
          roleLabel="Receptionist"
          onMenuClick={() => setMobileOpen((open) => !open)}
          onSettings={() => navigate("Settings")}
          onSignOut={onSignOut}
          actions={
            <button className="emergency-btn" onClick={() => setEmergencyOpen(true)}>
              <AlertTriangle size={15} /> Emergency
            </button>
          }
        />

        <section className="page-content">

          <div className="page-heading">
            <div>
              <span className="eyebrow">RECEPTION WORKSPACE</span>
              <h1>{page}</h1>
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
            DDU Hospital · Reception workspace
            <span>Fixed navigation · Responsive layout</span>
          </footer>

        </section>
      </main>

      {emergencyOpen && (
        <EmergencyDialog
          onClose={() => setEmergencyOpen(false)}
          onDone={(message) => {
            setEmergencyOpen(false);
            showNotice(message);
          }}
        />
      )}

    </div>
  );
}
