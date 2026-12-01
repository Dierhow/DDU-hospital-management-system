
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { LogOut } from "lucide-react";

import "../styles/dialog.css";

export default function ConfirmDialog({
    title,
    message,
    confirmLabel = "Confirm",
    busyLabel = "Please wait...",
    cancelLabel = "Cancel",
    busy = false,
    icon: Icon = LogOut,
    onConfirm,
    onCancel,
}) {
    const cancelButton = useRef(null);

    // Focus the cancel button and support Escape.
    useEffect(() => {
        cancelButton.current?.focus();

        function handleKeyDown(event) {
            if (event.key === "Escape" && !busy) {
                onCancel();
            }
        }

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [busy, onCancel]);

    return createPortal(
        <div
            className="dialog-backdrop"
            onClick={busy ? undefined : onCancel}
        >
            <div
                className="dialog"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="dialog-title"
                aria-describedby="dialog-text"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="dialog-icon">
                    <Icon size={22} />
                </div>

                <h2 id="dialog-title">{title}</h2>

                <p id="dialog-text">{message}</p>

                <div className="dialog-actions">
                    <button
                        ref={cancelButton}
                        className="button button-light"
                        onClick={onCancel}
                        disabled={busy}
                    >
                        {cancelLabel}
                    </button>

                    <button
                        className="button button-danger"
                        onClick={onConfirm}
                        disabled={busy}
                    >
                        {busy ? busyLabel : confirmLabel}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
