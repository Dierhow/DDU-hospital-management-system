import { useEffect, useState } from "react";
import { AlertTriangle, FlaskConical, X } from "lucide-react";

import "../styles/lab-workspace.css";

import WorkspaceSidebar from "../components/WorkspaceSidebar";
import WorkspaceHeader from "../components/WorkspaceHeader";
import ProfileSettings from "../components/ProfileSettings";
import LabNotificationBell from "../components/LabNotificationBell";

import LabDashboard from "./LabDashboard";
import LabWorklist from "../components/LabWorklist";
import LabCritical from "../components/LabCritical";
import LabBilling from "./LabBilling";
import LabPrices from "./LabPrices";

import { labNavigation } from "../data/labNavigation";
import { labApi } from "../services/labApi";
import { useViewedNotifications } from "../hooks/useViewedNotifications";

const PAGE_INFO = {
  "Dashboard":        "Today in the laboratory.",
  "Billing":          "Bill the tests through the accountant. Specimens are collected after payment.",
  "Worklist":         "Collect specimens, enter results, verify and release them.",
  "Critical results": "Make sure the doctor knows about every critical result.",
  "Test prices":      "The price of each laboratory test. Bills use these prices.",
  "Settings":         "Manage your profile and password.",
};

// App.jsx gives this page the signed-in user and the sign-out function.
export default function LabApp({ user, onSignOut }) {
  const [page, setPage] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profile, setProfile] = useState(user);          // starts with the login data
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);       // bumped to reload the live lists
  const [billingTarget, setBillingTarget] = useState(null);
  const { viewedIds, markViewed: markNotificationViewed } = useViewedNotifications(
    `laboratory:${user?.id ?? user?.username ?? "current-user"}`,
  );

  // Read the real details from the users table.
  useEffect(() => {
    labApi.me().then(setProfile).catch((e) => setNotice(e.message));
  }, []);

  function navigate(name, item = null) {
    setPage(name);
    setBillingTarget(name === "Billing" ? item?.consultation_id ?? null : null);
    if (item) setRefreshKey((key) => key + 1);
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

  const date = new Intl.DateTimeFormat("en", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  function renderContent() {
    if (page === "Billing") {
      return (
        <LabBilling
          target={billingTarget}
          onTargetClosed={() => setBillingTarget(null)}
          onMessage={showNotice}
          onNavigate={navigate}
        />
      );
    }
    if (page === "Test prices") return <LabPrices onMessage={showNotice} />;
    if (page === "Worklist") return <LabWorklist refreshKey={refreshKey} onMessage={showNotice} />;
    if (page === "Critical results") return <LabCritical onMessage={showNotice} />;

    if (page === "Settings") {
      return <ProfileSettings profile={profile} roleLabel="Laboratory staff" onProfileSaved={setProfile} />;
    }

    return (
      <LabDashboard
        firstName={profile.first_name || fullName}
        refreshKey={refreshKey}
        onNavigate={navigate}
      />
    );
  }

  return (
    <div className={`app-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>

      <WorkspaceSidebar
        items={labNavigation}
        page={page}
        isOpen={mobileOpen}
        isCollapsed={sidebarCollapsed}
        profile={{ initials, name: fullName }}
        roleLabel="Laboratory staff"
        menuTitle="LABORATORY"
        tip={{
          icon: FlaskConical,
          title: "Verify before release",
          text: "Doctors see a result only after it is verified. Tell the doctor about every critical result.",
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
          crumbRoot="Laboratory"
          section={page}
          date={date}
          username={profile.username}
          profileAtEnd
          initials={initials}
          onMenuClick={() => setMobileOpen((open) => !open)}
          onSettings={() => navigate("Settings")}
          onSignOut={onSignOut}
          actions={
            <LabNotificationBell
              onNavigate={navigate}
              viewedIds={viewedIds}
              onViewNotification={markNotificationViewed}
            />
          }
        />

        <section className="page-content">

          <div className="page-heading">
            <div>
              <span className="eyebrow">LABORATORY WORKSPACE</span>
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
            DDU Hospital · Laboratory workspace
            <span>Fixed navigation · Responsive layout</span>
          </footer>

        </section>
      </main>

    </div>
  );
}
