import { useEffect } from "react";
import { createPortal } from "react-dom";
import { ClipboardList } from "lucide-react";

import "../styles/dialog.css";

export default function FormDialog({
  title,
  message,
  icon: Icon = ClipboardList,
  tone = "primary",
  submitLabel = "Save",
  busyLabel = "Please wait...",
  busy = false,
  error = "",
  children,
  onSubmit,
  onCancel,
}) {
  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape" && !busy) onCancel();
    }

    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  return createPortal(
    <div className="dialog-backdrop" onClick={busy ? undefined : onCancel}>
      <form
        className="dialog dialog-form"
        onClick={(event) => event.stopPropagation()}
        onSubmit={onSubmit}
      >
        <div className={`dialog-icon ${tone === "primary" ? "is-primary" : ""}`}>
          <Icon size={22} />
        </div>

        <h2>{title}</h2>
        {message && <p>{message}</p>}

        {children}

        {error && <div className="dialog-error" role="alert">{error}</div>}

        <div className="dialog-actions">
          <button type="button" className="button button-light" onClick={onCancel} disabled={busy}>
            Cancel
          </button>

          <button
            type="submit"
            className={`button ${tone === "danger" ? "button-danger" : "button-primary"}`}
            disabled={busy}
          >
            {busy ? busyLabel : submitLabel}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}
