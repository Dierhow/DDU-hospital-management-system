import { useEffect, useState } from "react";
import { AlertTriangle, Receipt, Wallet, X } from "lucide-react";

import "../styles/accountant-workspace.css";

import WorkspaceSidebar from "../components/WorkspaceSidebar";
import WorkspaceHeader from "../components/WorkspaceHeader";
import ProfileSettings from "../components/ProfileSettings";

import AccountantDashboard from "./AccountantDashboard";
import AccountantBills from "./AccountantBills";
import AccountantPayments from "./AccountantPayments";
import AccountantFinancials from "./AccountantFinancials";

import { accountantNavigation } from "../data/accountantNavigation";
import { accountantApi } from "../services/accountantApi";

const PAGE_INFO = {
  "Dashboard":  "The cashier desk today.",
  "Bills":      "Verify the payment of each bill sent by the pharmacy and the laboratory.",
  "Payments":   "Verified payments and their receipts.",
  "Financials": "Money collected by service, payment method and day.",
  "Settings":   "Manage your profile and password.",
};

// App.jsx gives this page the signed-in user and the sign-out function.
export default function AccountantApp({ user, onSignOut }) {
  const [page, setPage] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profile, setProfile] = useState(user);          // starts with the login data
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);       // bumped to reload the live lists
  const [billTarget, setBillTarget] = useState(null);    // bill chosen on another page
  const [waiting, setWaiting] = useState(0);             // bills waiting for verification

  // Read the real details from the users table.
  useEffect(() => {
    accountantApi.me().then(setProfile).catch((e) => setNotice(e.message));
  }, []);

  // The number of bills waiting, for the button in the header (every 20 seconds)
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const result = await accountantApi.summary();
        if (!cancelled) setWaiting(result.stats.waiting_count);
      } catch {
        // keep the last number
      }
    }

    load();
    const timer = setInterval(load, 20000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [refreshKey]);

  function navigate(name) {
    setPage(name);
    setBillTarget(null);
    setNotice("");
    setMobileOpen(false);
  }

  function openBill(id) {
    setBillTarget(id);
    setPage("Bills");
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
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
    if (page === "Bills") return <AccountantBills target={billTarget} onMessage={showNotice} onChanged={() => setRefreshKey((k) => k + 1)} />;
    if (page === "Payments") return <AccountantPayments />;
    if (page === "Financials") return <AccountantFinancials />;

    if (page === "Settings") {
      return <ProfileSettings profile={profile} roleLabel="Accountant" onProfileSaved={setProfile} />;
    }

    return (
      <AccountantDashboard
        firstName={profile.first_name || fullName}
        refreshKey={refreshKey}
        onNavigate={navigate}
        onOpen={openBill}
      />
    );
  }

  return (
    <div className={`app-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>

      <WorkspaceSidebar
        items={accountantNavigation}
        page={page}
        isOpen={mobileOpen}
        isCollapsed={sidebarCollapsed}
        profile={{ initials, name: fullName }}
        roleLabel="Accountant"
        menuTitle="FINANCE"
        tip={{
          icon: Wallet,
          title: "Verify, then release",
          text: "The pharmacy and the laboratory continue only after you verify the payment.",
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
          crumbRoot="Finance"
          section={page}
          date={date}
          username={profile.username}
          profileAtEnd
          initials={initials}
          onMenuClick={() => setMobileOpen((open) => !open)}
          onSettings={() => navigate("Settings")}
          onSignOut={onSignOut}
          actions={
            <button className={`ac-pill ${waiting > 0 ? "has-bills" : ""}`} onClick={() => navigate("Bills")}>
              <Receipt size={14} /> {waiting} to verify
            </button>
          }
        />

        <section className="page-content">

          <div className="page-heading">
            <div>
              <span className="eyebrow">ACCOUNTANT WORKSPACE</span>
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
            DDU Hospital · Finance workspace
            <span>Fixed navigation · Responsive layout</span>
          </footer>

        </section>
      </main>

    </div>
  );
}
