import { useEffect, useState } from "react";
import { Activity, AlertTriangle, X } from "lucide-react";

import "../styles/nurse.css";

import WorkspaceSidebar from "../components/WorkspaceSidebar";
import WorkspaceHeader from "../components/WorkspaceHeader";
import ProfileSettings from "../components/ProfileSettings";

import NurseDashboard from "./NurseDashboard";
import TriageQueue from "../components/TriageQueue";
import PatientCare from "../components/PatientCare";

import { nurseNavigation } from "../data/nurseNavigation";
import { nurseApi } from "../services/nurseApi";

const PAGE_INFO = {
  "Dashboard":        "Today at the nursing station.",
  "Triage":           "Record vital signs, symptoms and priority for walk-ins and unassigned arrivals.",
  "Patients in care": "Observations, escalation and re-triage for patients in the queue.",
  "Settings":         "Manage your profile and password.",
};

// App.jsx gives this page the signed-in user and the sign-out function,
// so this file never imports useAuth.
export default function NurseApp({ user, onSignOut }) {
  const [page, setPage] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profile, setProfile] = useState(user);          // starts with the login data
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);       // bumped to reload the live lists
  const [triageTarget, setTriageTarget] = useState(null); // patient chosen on another page

  // Read the real details from the users table.
  useEffect(() => {
    nurseApi.me().then(setProfile).catch((e) => setNotice(e.message));
  }, []);

  function navigate(name) {
    setPage(name);
    setNotice("");
    setMobileOpen(false);
    if (name !== "Triage") setTriageTarget(null);
  }

  // Jump to the triage form with a patient already chosen
  function startTriage(visit) {
    setTriageTarget(visit);
    setPage("Triage");
    setNotice("");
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
    if (page === "Triage") {
      return (
        <TriageQueue
          key={triageTarget?.id ?? "triage-list"}
          initialVisit={triageTarget}
          onMessage={showNotice}
        />
      );
    }
    if (page === "Patients in care") return <PatientCare onMessage={showNotice} onRetriage={startTriage} />;

    if (page === "Settings") {
      return <ProfileSettings profile={profile} roleLabel="Nurse" onProfileSaved={setProfile} />;
    }

    return (
      <NurseDashboard
        firstName={profile.first_name || fullName}
        refreshKey={refreshKey}
        onNavigate={navigate}
        onStartTriage={startTriage}
      />
    );
  }

  return (
    <div className={`app-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>

      <WorkspaceSidebar
        items={nurseNavigation}
        page={page}
        isOpen={mobileOpen}
        isCollapsed={sidebarCollapsed}
        profile={{ initials, name: fullName }}
        roleLabel="Nurse"
        menuTitle="NURSING"
        tip={{
          icon: Activity,
          title: "Triage unassigned arrivals",
          text: "Walk-ins and department-only appointments are assessed here. Escalate critical patients at once.",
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
          crumbRoot="Nursing"
          section={page}
          username={profile.username || fullName}
          onMenuClick={() => setMobileOpen((open) => !open)}
          onSettings={() => navigate("Settings")}
          onSignOut={onSignOut}
        />

        <section className="page-content">

          <div className="page-heading">
            <div>
              <span className="eyebrow">NURSE WORKSPACE</span>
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
            DDU Hospital · Nursing workspace
            <span>Fixed navigation · Responsive layout</span>
          </footer>

        </section>
      </main>

    </div>
  );
}
