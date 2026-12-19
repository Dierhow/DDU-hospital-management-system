import { useState } from "react";
import { Plus, Send, Trash2 } from "lucide-react";

import "../styles/doctor-workspace.css";

import { doctorApi } from "../services/doctorApi";

// What the pharmacy is doing with each medicine (shown to the doctor).
const LINE_STATUS = {
  pending:       ["Sent to the pharmacy",         "status-waiting"],
  billed:        ["Waiting for payment",          "status-waiting"],
  bill_rejected: ["Bill being corrected",         "status-waiting"],
  paid:          ["Paid, ready to dispense",      "status-completed"],
  dispensed:     ["Dispensed",                    "status-completed"],
  rejected:      ["Rejected by the pharmacy",     "status-abnormal"],
  unavailable:   ["Not available in the pharmacy", "status-abnormal"],
};

const EMPTY_LINE = { drug: "", instructions: "", quantity: "" };

// Shows the status of the prescription and, when the pharmacy rejected it,
// lets the doctor correct it and send it again.
export default function PrescriptionPanel({ consultationId, lines, onMessage, onChanged }) {
  const rejected = lines.filter((l) => l.status === "rejected");

  const [rows, setRows] = useState(() =>
    rejected.map((l) => ({ drug: l.drug, instructions: l.instructions ?? "", quantity: l.quantity ?? "" }))
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (lines.length === 0) return null;

  const setRow = (index, field, value) =>
    setRows(rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)));

  async function send() {
    const filled = rows.filter((r) => r.drug.trim());

    if (filled.length === 0) {
      setError("Add at least one medicine.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      const result = await doctorApi.revisePrescription(
        consultationId,
        filled.map((r) => ({
          drug: r.drug.trim(),
          instructions: r.instructions.trim() || null,
          quantity: r.quantity || null,
        }))
      );

      onMessage(result.message);
      onChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ marginTop: 18 }}>
      <h3 className="doc-section-title" style={{ borderTop: 0, paddingTop: 0 }}>Prescription and the pharmacy</h3>

      <div className="table-scroll">
        <table className="patient-table">
          <thead>
            <tr><th>Medicine</th><th>Dose and instructions</th><th>Qty</th><th>Pharmacy</th></tr>
          </thead>

          <tbody>
            {lines.map((l) => {
              const [label, className] = LINE_STATUS[l.status] ?? [l.status, "status-waiting"];

              return (
                <tr key={l.id}>
                  <td><strong>{l.drug}</strong></td>
                  <td>{l.instructions || "-"}</td>
                  <td>{l.quantity ?? "-"}</td>
                  <td>
                    <span className={`status ${className}`}>{label}</span>
                    {l.status === "rejected" && l.rejection_reason && (
                      <><br /><small className="muted">Reason: {l.rejection_reason}</small></>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Correct and send again */}
      {rejected.length > 0 && (
        <div className="consultation-form" style={{ marginTop: 16 }}>
          <div className="doc-alert" role="alert">
            <b>The pharmacy rejected this prescription.</b>{" "}
            {rejected[0].rejection_reason && <>Reason: {rejected[0].rejection_reason}</>}
          </div>

          <div className="doc-section">
            {rows.map((row, index) => (
              <div className="rx-row" key={index}>
                <label>
                  <span>Medicine</span>
                  <input value={row.drug} onChange={(e) => setRow(index, "drug", e.target.value)} />
                </label>

                <label>
                  <span>Dose and instructions</span>
                  <input value={row.instructions} onChange={(e) => setRow(index, "instructions", e.target.value)} />
                </label>

                <label>
                  <span>Quantity</span>
                  <input type="number" min="1" value={row.quantity} onChange={(e) => setRow(index, "quantity", e.target.value)} />
                </label>

                <button type="button" className="rx-remove" onClick={() => setRows(rows.filter((_, i) => i !== index))} aria-label="Remove medicine">
                  <Trash2 size={15} />
                </button>
              </div>
            ))}

            <div className="btn-row">
              <button type="button" className="button button-light" onClick={() => setRows([...rows, { ...EMPTY_LINE }])}>
                <Plus size={15} /> Add medicine
              </button>

              <button type="button" className="button button-primary" onClick={send} disabled={busy}>
                <Send size={15} /> {busy ? "Sending..." : "Send corrected prescription"}
              </button>
            </div>
          </div>

          {error && <div className="doc-error" role="alert">{error}</div>}
        </div>
      )}
    </div>
  );
}
