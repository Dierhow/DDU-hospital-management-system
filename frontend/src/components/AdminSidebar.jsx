import { useState } from "react";
import { ChevronLeft, ChevronRight, LogOut, ShieldCheck, X } from "lucide-react";

import ConfirmDialog from "./ConfirmDialog";
import { adminNavigation } from "../data/adminNavigation";


// Sidebar for the administrator ONLY. It has its own menu and texts.
export default function AdminSidebar({
  page,
  isOpen,
  isCollapsed,
  profile,
  onNavigate,
  onClose,
  onToggleCollapsed,
  onSignOut,
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function confirmSignOut() {
    setSigningOut(true);

    try {
      await onSignOut();
    } finally {
      setSigningOut(false);
      setConfirmOpen(false);
    }
  }

  return (
    <>
      <aside className={`sidebar ${isOpen ? "sidebar-open" : ""} ${isCollapsed ? "sidebar-collapsed" : ""}`}>

        {/* Brand */}
        <div className="brand">
          <div className="brand-logo">
            <img src="/ddu-logo.png" alt="Dire Dawa University" />
          </div>

          <button
            type="button"
            className="icon-button sidebar-collapse-button"
            onClick={onToggleCollapsed}
            aria-label="Hide sidebar"
            title="Hide sidebar"
          >
            <ChevronLeft size={18} />
          </button>

          <button
            className="icon-button sidebar-close"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        {/* Signed-in administrator */}
        <div className="doctor-profile">
          <div className="avatar">{profile.initials}</div>

          <div>
            <strong>{profile.name}</strong>
            <small>Administrator</small>
          </div>

          <span className="online-dot" />
        </div>

        {/* Menu */}
        <div className="nav-heading">ADMINISTRATION</div>

        <nav className="navigation" aria-label="Administrator navigation">
          {adminNavigation.map(([label, Icon]) => (
            <button
              type="button"
              key={label}
              className={`nav-item ${page === label ? "active" : ""}`}
              aria-current={page === label ? "page" : undefined}
              onClick={() => {
                onNavigate(label);
                onClose?.();
              }}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        {/* Bottom */}
        <div className="sidebar-bottom">
          <div className="help-card">
            <ShieldCheck size={20} />
            <strong>Administrator tools</strong>
            <p>Create staff accounts, review hospital reports and keep access secure.</p>
          </div>

          <button className="nav-item logout" onClick={() => setConfirmOpen(true)}>
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
        </div>

      </aside>

      {isCollapsed && (
        <button
          type="button"
          className="sidebar-reopen-button"
          onClick={onToggleCollapsed}
          aria-label="Show sidebar"
          title="Show sidebar"
        >
          <ChevronRight size={19} />
        </button>
      )}

      {confirmOpen && (
        <ConfirmDialog
          title="Sign out?"
          message="Are you sure you want to sign out of the administrator workspace?"
          confirmLabel="Yes, sign out"
          busyLabel="Signing out..."
          busy={signingOut}
          onConfirm={confirmSignOut}
          onCancel={() => setConfirmOpen(false)}
        />
      )}
    </>
  );
}
