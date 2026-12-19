import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, Settings } from "lucide-react";

import ConfirmDialog from "./ConfirmDialog";

export default function HeaderUserMenu({ username, roleLabel, onSettings, onSignOut }) {
  const [isOpen, setIsOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    function handlePointerDown(event) {
      if (!menuRef.current?.contains(event.target)) setIsOpen(false);
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  async function confirmSignOut() {
    setIsSigningOut(true);

    try {
      await onSignOut();
    } finally {
      setIsSigningOut(false);
      setConfirmOpen(false);
    }
  }

  return (
    <>
      <div className="header-account" ref={menuRef}>
        <button
          type="button"
          className="header-account-trigger"
          aria-expanded={isOpen}
          aria-controls="header-account-menu"
          onClick={() => setIsOpen((open) => !open)}
        >
          <span className="header-account-copy">
            {roleLabel && <small className="header-account-role">{roleLabel}</small>}
            <span className="header-account-name">{username || "Account"}</span>
          </span>
          <ChevronDown size={16} aria-hidden="true" />
        </button>

        {isOpen && (
          <div className="header-account-menu" id="header-account-menu">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onSettings();
              }}
            >
              <Settings size={16} />
              Settings
            </button>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setConfirmOpen(true);
              }}
            >
              <LogOut size={16} />
              Sign out
            </button>
          </div>
        )}
      </div>

      {confirmOpen && (
        <ConfirmDialog
          title="Sign out?"
          message="Are you sure you want to sign out?"
          confirmLabel="Yes, sign out"
          busyLabel="Signing out..."
          busy={isSigningOut}
          onConfirm={confirmSignOut}
          onCancel={() => setConfirmOpen(false)}
        />
      )}
    </>
  );
}
