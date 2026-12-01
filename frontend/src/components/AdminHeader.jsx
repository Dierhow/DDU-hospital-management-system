import { Menu } from "lucide-react";
import HeaderUserMenu from "./HeaderUserMenu";
import ThemeToggle from "./ThemeToggle";

// Header for the administrator ONLY.
export default function AdminHeader({ section, username, onMenuClick, onSettings, onSignOut }) {
  return (
    <header className="topbar">

      {/* Left: menu button (mobile) + breadcrumb */}
      <div className="topbar-left">
        <button
          className="icon-button mobile-menu-button"
          onClick={onMenuClick}
          aria-label="Toggle menu"
        >
          <Menu size={22} />
        </button>

        <div className="breadcrumb">
          Administration <span>/</span> <strong>{section}</strong>
        </div>

      </div>

      <h1 className="hospital-title">DIRE DAWA UNIVERSITY GENERAL HOSPITAL</h1>

      <div className="topbar-right">
        <img className="topbar-logo" src="/ddu-logo.png" alt="Dire Dawa University" />
        <ThemeToggle />
        <HeaderUserMenu
          username={username}
          onSettings={onSettings}
          onSignOut={onSignOut}
        />
      </div>
    </header>
  );
}
