import { useState } from "react";
import { AlertTriangle } from "lucide-react";

import FormDialog from "./FormDialog";
import { receptionApi } from "../services/receptionApi";

// Safety rule: an emergency never waits for registration or triage.
export default function EmergencyDialog({ onClose, onDone }) {
  const [form, setForm] = useState({ name: "", complaint: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const result = await receptionApi.emergency(form);
      onDone(result.message);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <FormDialog
      icon={AlertTriangle}
      tone="danger"
      title="Emergency fast-track"
      message="No registration needed. The patient goes straight to the front of the queue. Complete their details afterwards."
      submitLabel="Send for immediate care"
      busyLabel="Sending..."
      busy={busy}
      error={error}
      onSubmit={submit}
      onCancel={onClose}
    >
      <label className="dialog-field">
        Name (if known)
        <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
      </label>

      <label className="dialog-field">
        What is happening?
        <input value={form.complaint} onChange={(e) => setForm({ ...form, complaint: e.target.value })} />
      </label>
    </FormDialog>
  );
}
