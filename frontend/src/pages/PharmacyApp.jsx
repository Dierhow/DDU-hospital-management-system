import { useEffect, useState } from "react";
import { AlertTriangle, Pill, X } from "lucide-react";

import "../styles/pharmacy-workspace.css";

import WorkspaceSidebar from "../components/WorkspaceSidebar";
import WorkspaceHeader from "../components/WorkspaceHeader";
import ProfileSettings from "../components/ProfileSettings";
import PharmacyBell from "../components/PharmacyBell";
import PharmacyPrescriptions from "../components/PharmacyPrescriptions";
import PharmacyInventory from "../components/PharmacyInventory";
import PharmacyNotifications from "../components/PharmacyNotifications";

import PharmacyDashboard from "./PharmacyDashboard";

import { pharmacyNavigation } from "../data/pharmacyNavigation";
import { pharmacyApi } from "../services/pharmacyApi";
import { useViewedNotifications } from "../hooks/useViewedNotifications";

const PAGE_INFO = {
  Dashboard: "Your prescriptions, medicine stock and urgent alerts.",
  Prescriptions: "Price prescriptions, send bills and dispense after payment is verified.",
  Inventory: "Manage medicine stock, prices and expiry dates.",
  Notifications: "Review medicine, prescription and payment alerts.",
  Settings: "Manage your profile and password.",
};

export default function PharmacyApp({ user, onSignOut }) {
  const [page, setPage] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profile, setProfile] = useState(user ?? {});
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [prescriptionTarget, setPrescriptionTarget] = useState(null);
  const { viewedIds, markViewed: markNotificationViewed } = useViewedNotifications(
    `pharmacy:${user?.id ?? user?.username ?? "current-user"}`,
  );

  useEffect(() => {
    let cancelled = false;

    pharmacyApi.me()
      .then((result) => { if (!cancelled) setProfile(result); })
      .catch((error) => { if (!cancelled) setNotice(error.message); });

    return () => { cancelled = true; };
  }, []);

  function navigate(name, item = null) {
    setPage(name);
    setNotice("");
    setMobileOpen(false);

    if (name === "Prescriptions") {
      setPrescriptionTarget(item ? {
        consultationId: item.consultation_id ?? null,
        stage: item.stage,
      } : null);
    } else {
      setPrescriptionTarget(null);
    }
  }

  function showNotice(text) {
    setNotice(text);
    setRefreshKey((key) => key + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const fullName =
    profile.name ||
    [profile.first_name, profile.middle_name, profile.last_name].filter(Boolean).join(" ") ||
    profile.username ||
    "Pharmacist";

  const initials =
    ((profile.first_name?.[0] ?? "") + (profile.last_name?.[0] ?? "")).toUpperCase() ||
    fullName.slice(0, 2).toUpperCase();

  function renderContent() {
    if (page === "Prescriptions") {
      return <PharmacyPrescriptions target={prescriptionTarget} onMessage={showNotice} />;
    }

    if (page === "Inventory") {
      return <PharmacyInventory onMessage={showNotice} />;
    }

    if (page === "Notifications") {
      return (
        <PharmacyNotifications
          onNavigate={navigate}
          viewedIds={viewedIds}
          onViewNotification={markNotificationViewed}
        />
      );
    }

    if (page === "Settings") {
      return <ProfileSettings profile={profile} roleLabel="Pharmacist" onProfileSaved={setProfile} />;
    }

    return (
      <PharmacyDashboard
        firstName={profile.first_name || fullName}
        refreshKey={refreshKey}
        onNavigate={navigate}
      />
    );
  }

  return (
    <div className={`app-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
      <WorkspaceSidebar
        items={pharmacyNavigation}
        page={page}
        isOpen={mobileOpen}
        isCollapsed={sidebarCollapsed}
        profile={{ initials, name: fullName }}
        roleLabel="Pharmacist"
        menuTitle="PHARMACY"
        tip={{
          icon: Pill,
          title: "Check before dispensing",
          text: "Verify payment and confirm the medicine, quantity and expiry date before handing it to the patient.",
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
          crumbRoot="Pharmacy"
          section={page}
          username={profile.username}
          profileAtEnd
          onMenuClick={() => setMobileOpen((open) => !open)}
          onSettings={() => navigate("Settings")}
          onSignOut={onSignOut}
          actions={
            <PharmacyBell
              onNavigate={navigate}
              viewedIds={viewedIds}
              onViewNotification={markNotificationViewed}
            />
          }
        />

        <section className="page-content">
          <div className="page-heading">
            <div>
              <span className="eyebrow">PHARMACY WORKSPACE</span>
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
            DDU Hospital · Pharmacy workspace
            <span>Fixed navigation · Responsive layout</span>
          </footer>
        </section>
      </main>
    </div>
  );
}
