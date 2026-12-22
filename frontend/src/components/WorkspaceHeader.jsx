import { Menu } from "lucide-react";
import HeaderUserMenu from "./HeaderUserMenu";
import ThemeToggle from "./ThemeToggle";

// Header for one role. `actions` is an optional button (for example Emergency).
export default function WorkspaceHeader({
  crumbRoot,
  section,
  username,
  roleLabel,
  actions = null,
  profileAtEnd = false,
  onMenuClick,
  onSettings,
  onSignOut,
}) {
  return (
    <header className="topbar">

      {/* Left: menu button (mobile) + breadcrumb */}
      <div className="topbar-left">
        <button className="icon-button mobile-menu-button" onClick={onMenuClick} aria-label="Toggle menu">
          <Menu size={22} />
        </button>

        <div className="breadcrumb">
          {crumbRoot} <span>/</span> <strong>{section}</strong>
        </div>

        <h1 className="hospital-title">DIRE DAWA UNIVERSITY GENERAL HOSPITAL</h1>
        <img className="topbar-logo" src="/ddu-logo.png" alt="Dire Dawa University" />
        <ThemeToggle />
        {!profileAtEnd && (
          <HeaderUserMenu
            username={username}
            roleLabel={roleLabel}
            onSettings={onSettings}
            onSignOut={onSignOut}
          />
        )}
      </div>

      {(actions || profileAtEnd) && (
        <div className="topbar-right">
          {actions}
          {profileAtEnd && (
            <HeaderUserMenu
              username={username}
              roleLabel={roleLabel}
              onSettings={onSettings}
              onSignOut={onSignOut}
            />
          )}
        </div>
      )}
    </header>
  );
}
