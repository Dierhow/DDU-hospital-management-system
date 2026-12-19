
import { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";

import "../styles/admin.css";

import AdminSidebar from "../components/AdminSidebar";
import AdminHeader from "../components/AdminHeader";
import PageHeading from "../components/PageHeading";

import AdminDashboard from "./AdminDashboard";
import StaffAccounts from "../components/StaffAccounts";
import Reports from "../components/Reports";
import AdminSettings from "../components/AdminSettings";

import { adminApi } from "../services/adminApi";

const PAGE_INFO = {
  Dashboard: "Overview of hospital staff accounts.",
  "Staff Accounts": "Create accounts and control who can sign in.",
  Reports: "Hospital-wide activity and the work of every staff member.",
  Settings: "Manage your profile and password.",
};

export default function AdminApp({ user, onSignOut }) {
  const [page, setPage] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profile, setProfile] = useState(user ?? {});
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [notice, setNotice] = useState("");

  // Load the current user's details from Laravel.
  useEffect(() => {
    adminApi
      .me()
      .then((data) => setProfile(data))
      .catch((error) => setNotice(error.message))
      .finally(() => setProfileLoaded(true));
  }, []);

  function navigate(name) {
    setPage(name);
    setNotice("");
    setMobileOpen(false);
  }

  // User's full name.
  const fullName =
    profile?.name ||
    [
      profile?.first_name,
      profile?.middle_name,
      profile?.last_name,
    ]
      .filter(Boolean)
      .join(" ") ||
    profile?.username ||
    "Administrator";

  // User initials.
  const initials =
    (
      (profile?.first_name?.[0] ?? "") +
      (profile?.last_name?.[0] ?? "")
    ).toUpperCase() || fullName.slice(0, 2).toUpperCase();

  function renderContent() {
    if (page === "Staff Accounts") {
      return <StaffAccounts />;
    }

    if (page === "Reports") {
      return <Reports />;
    }

    if (page === "Settings") {
      if (!profileLoaded) {
        return <div className="notice" role="status">Loading profile...</div>;
      }

      return (
        <AdminSettings
          profile={profile}
          onProfileSaved={setProfile}
        />
      );
    }

    return (
      <AdminDashboard
        firstName={profile?.first_name || fullName}
        onNavigate={navigate}
      />
    );
  }

  return (
    <div className={`app-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>

      <AdminSidebar
        page={page}
        isOpen={mobileOpen}
        isCollapsed={sidebarCollapsed}
        profile={{
          initials,
          name: fullName,
          subtitle: "Administrator",
        }}
        onNavigate={navigate}
        onClose={() => setMobileOpen(false)}
        onToggleCollapsed={() => setSidebarCollapsed((collapsed) => !collapsed)}
        onSignOut={onSignOut}
      />

      {mobileOpen && (
        <button
          className="mobile-backdrop"
          aria-label="Close menu overlay"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <main className="main-content">

        <AdminHeader
          section={page}
          username={profile?.username || fullName}
          onMenuClick={() => setMobileOpen((open) => !open)}
          onSettings={() => navigate("Settings")}
          onSignOut={onSignOut}
        />

        <section className="page-content">

          <PageHeading
            title={page}
            subtitle={PAGE_INFO[page]}
            eyebrow="ADMINISTRATOR WORKSPACE"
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
            DDU Hospital · Administrator workspace
            <span>Fixed navigation · Responsive layout</span>
          </footer>

        </section>
      </main>
    </div>
  );
}
