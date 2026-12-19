import { useState } from "react";
import { ChevronLeft, ChevronRight, LogOut, X } from "lucide-react";

import ConfirmDialog from "./ConfirmDialog";

// Sidebar for one role. Each role passes its own menu, name and tip card.
//   items = [["Dashboard", Icon], ...]      tip = { icon, title, text }
export default function WorkspaceSidebar({
  items,
  page,
  isOpen,
  isCollapsed,
  roleLabel,
  profile,
  menuTitle = "WORKSPACE",
  tip,
  onNavigate,
  onClose,
  onToggleCollapsed,
  onSignOut,
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const TipIcon = tip.icon;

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

          <button className="icon-button sidebar-close" onClick={onClose} aria-label="Close menu">
            <X size={19} />
          </button>
        </div>

        {(roleLabel === "Nurse" || roleLabel === "Laboratory staff") && profile && (
          <div className="workspace-profile">
            <div className="avatar">{profile.initials}</div>

            <div>
              <strong>{profile.name}</strong>
              <small>{roleLabel}</small>
            </div>

            <span className="online-dot" />
          </div>
        )}

        {roleLabel === "Doctor" && profile && (
          <div className="doctor-sidebar-profile">
            <div className="avatar">{profile.initials}</div>
            <div className="doctor-sidebar-profile-details">
              <strong>{profile.name}</strong>
              <small>{profile.roleLabel}</small>
              <small>@{profile.username}</small>
            </div>
          </div>
        )}

        <div className="nav-heading">{menuTitle}</div>

        <nav className="navigation" aria-label={`${roleLabel} navigation`}>
          {items.map(([label, Icon]) => (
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
            <TipIcon size={20} />
            <strong>{tip.title}</strong>
            <p>{tip.text}</p>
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
          message="Are you sure you want to sign out?"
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
