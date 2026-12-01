
import {
  Activity,
  LogOut,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { navigation } from "../data/navigation";
import "../styles/sidebar.css";

export default function Sidebar({
  page,
  isOpen,
  isCollapsed,
  waitingCount,
  onNavigate,
  onClose,
  onToggleCollapsed,
  onSignOut,
}) {
  return (
    <>
    <aside
      className={`sidebar ${isOpen ? "sidebar-open" : ""} ${isCollapsed ? "sidebar-collapsed" : ""}`}
    >

      {/* Brand / DDU Logo */}
      <div className="brand">

        <div className="brand-logo">
          <img
            src="/ddu-logo.png"
            alt="Dire Dawa University"
          />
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

      {/* Navigation Heading */}
      <div className="nav-heading">
        <span>WORKSPACE</span>
        <span className="nav-heading-line" />
      </div>

      {/* Navigation */}
      <nav className="navigation" aria-label="Main navigation">

        {navigation.map(([label, Icon]) => {

          const isActive = page === label;

          return (
            <button
              key={label}
              type="button"
              className={`nav-item ${isActive ? "active" : ""}`}
              onClick={() => {
                onNavigate(label);
                onClose();
              }}
              aria-current={isActive ? "page" : undefined}
            >

              <span className="active-indicator" />

              <span className="nav-icon">
                <Icon size={19} strokeWidth={2} />
              </span>

              <span className="nav-label">
                {label}
              </span>

              {label === "Patient Queue" && waitingCount > 0 && (
                <span className="nav-count">
                  {waitingCount}
                </span>
              )}

              <ChevronRight
                className="nav-arrow"
                size={17}
              />

            </button>
          );
        })}

      </nav>

      {/* Bottom Section */}
      <div className="sidebar-bottom">

        {/* Patient Care Card */}
        <div className="help-card">

          <div className="help-icon">
            <Activity size={19} />
          </div>

          <div className="help-content">
            <strong>Patient-first care</strong>

            <p>
              Review priority cases promptly
              and document each encounter.
            </p>
          </div>

        </div>

        {/* Sign Out */}
        <button
          type="button"
          className="nav-item logout"
          onClick={onSignOut}
        >

          <span className="nav-icon">
            <LogOut size={19} />
          </span>

          <span className="nav-label">
            Sign out
          </span>

          <ChevronRight
            className="nav-arrow"
            size={17}
          />

        </button>

        {/* Footer */}
        <div className="sidebar-footer">
          <span>DDU HOSPITAL</span>
          <small>Healthcare Management System</small>
        </div>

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
    </>
  );
}
