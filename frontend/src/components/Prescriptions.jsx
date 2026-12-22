import { useEffect, useState } from "react";
import { FileText, Plus, Send, Trash2, X } from "lucide-react";

import "../styles/doctor-workspace.css";
import { doctorApi } from "../services/doctorApi";

const STATUS = {
  pending: ["Sent to pharmacy", "status-waiting"],
  bill_rejected: ["Bill rejected", "status-abnormal"],
  billed: ["Waiting for payment", "status-waiting"],
  paid: ["Ready to dispense", "status-completed"],
  dispensed: ["Dispensed", "status-completed"],
  rejected: ["Rejected by pharmacy", "status-abnormal"],
  unavailable: ["Unavailable", "status-abnormal"],
  superseded: ["Replaced", "status-waiting"],
};

export default function Prescriptions({ refreshKey, onMessage }) {
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [revision, setRevision] = useState(null);
  const [revisionError, setRevisionError] = useState("");
  const [savingRevision, setSavingRevision] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    doctorApi.prescriptions()
      .then((data) => {
        if (!cancelled) {
          setItems(data);
          setError("");
        }
      })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [refreshKey]);

  function startRevision(item) {
    const rejected = items.filter((prescription) =>
      prescription.consultation_id === item.consultation_id
      && prescription.status === "rejected"
    );

    setRevision({
      consultationId: item.consultation_id,
      patientName: item.patient?.name ?? item.visit?.emergency_name ?? "Unknown patient",
      rows: rejected.map(({ drug, instructions, quantity }) => ({
        drug,
        instructions: instructions ?? "",
        quantity: quantity ?? "",
      })),
    });
    setRevisionError("");
  }

  function updateRevision(index, field, value) {
    setRevision((current) => ({
      ...current,
      rows: current.rows.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row
      ),
    }));
  }

  async function submitRevision(event) {
    event.preventDefault();
    const prescriptions = revision.rows
      .filter((row) => row.drug.trim())
      .map((row) => ({
        drug: row.drug.trim(),
        instructions: row.instructions.trim() || null,
        quantity: row.quantity ? Number(row.quantity) : null,
      }));

    if (!prescriptions.length) {
      setRevisionError("Add at least one medication before resending.");
      return;
    }

    setSavingRevision(true);
    setRevisionError("");

    try {
      const result = await doctorApi.revisePrescription(revision.consultationId, prescriptions);
      setRevision(null);
      onMessage(result.message);
    } catch (e) {
      setRevisionError(e.message);
    } finally {
      setSavingRevision(false);
    }
  }

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Prescriptions</h2>
          <p>Review prescriptions issued from your consultations, including items rejected by the pharmacy.</p>
        </div>
      </div>

      {error && <div className="notice" role="alert">{error}</div>}
      {loading && <div className="empty-table" role="status">Loading prescriptions...</div>}
      {!loading && !error && items.length === 0 && (
        <div className="empty-table">No prescriptions have been issued yet.</div>
      )}

      {selected && (
        <section className="panel" aria-label="Prescription details">
          <div className="panel-heading">
            <div>
              <h2>Prescription details</h2>
              <p>{selected.patient?.name ?? selected.visit?.emergency_name ?? "Unknown patient"}</p>
            </div>
            <button className="button button-light" onClick={() => setSelected(null)}>
              <X size={15} /> Close details
            </button>
          </div>
          <div className="report-details">
            <div><span>Medication</span><strong>{selected.drug}</strong></div>
            <div><span>Status</span><strong>{STATUS[selected.status]?.[0] ?? selected.status}</strong></div>
            <div><span>Patient number</span><strong>{selected.patient?.card_number ?? "Emergency patient"}</strong></div>
            <div><span>Quantity</span><strong>{selected.quantity ?? "-"}</strong></div>
            <div><span>Instructions</span><strong>{selected.instructions || "-"}</strong></div>
            <div><span>Consultation diagnosis</span><strong>{selected.consultation?.diagnosis || "Not recorded"}</strong></div>
            <div><span>Issued</span><strong>{selected.created_at ? new Date(selected.created_at).toLocaleString() : "-"}</strong></div>
            {selected.rejection_reason && (
              <div><span>Pharmacy rejection reason</span><strong>{selected.rejection_reason}</strong></div>
            )}
          </div>
        </section>
      )}

      {revision && (
        <form className="consultation-form" onSubmit={submitRevision}>
          <div className="panel-heading">
            <div>
              <h2>Resend rejected prescription</h2>
              <p>Correct the rejected medicine details for {revision.patientName}.</p>
            </div>
            <button type="button" className="button button-light" onClick={() => setRevision(null)} disabled={savingRevision}>
              <X size={15} /> Cancel
            </button>
          </div>

          {revision.rows.map((row, index) => (
            <div className="prescription-draft-row" key={index}>
              <label>
                Medication
                <input
                  required
                  maxLength={150}
                  value={row.drug}
                  onChange={(event) => updateRevision(index, "drug", event.target.value)}
                />
              </label>
              <label>
                Instructions
                <input
                  maxLength={500}
                  value={row.instructions}
                  onChange={(event) => updateRevision(index, "instructions", event.target.value)}
                />
              </label>
              <label>
                Quantity
                <input
                  type="number"
                  min="1"
                  max="1000"
                  value={row.quantity}
                  onChange={(event) => updateRevision(index, "quantity", event.target.value)}
                />
              </label>
              {revision.rows.length > 1 && (
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Remove medication"
                  onClick={() => setRevision((current) => ({
                    ...current,
                    rows: current.rows.filter((_, rowIndex) => rowIndex !== index),
                  }))}
                  disabled={savingRevision}
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}

          {revisionError && <div className="notice" role="alert">{revisionError}</div>}

          <div className="btn-row">
            <button
              type="button"
              className="button button-light"
              onClick={() => setRevision((current) => ({
                ...current,
                rows: [...current.rows, { drug: "", instructions: "", quantity: "" }],
              }))}
              disabled={savingRevision}
            >
              <Plus size={15} /> Add medication
            </button>
            <button type="submit" className="button button-primary" disabled={savingRevision}>
              <Send size={15} /> {savingRevision ? "Resending..." : "Send corrected prescription"}
            </button>
          </div>
        </form>
      )}

      {!loading && items.length > 0 && (
        <div className="table-scroll">
          <table className="patient-table">
            <thead><tr><th>Patient</th><th>Medication</th><th>Instructions</th><th>Quantity</th><th>Status</th><th>Issued</th><th>Details</th></tr></thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.patient?.name ?? item.visit?.emergency_name ?? "Unknown patient"}</strong>
                    <br />
                    <small className="muted">{item.patient?.card_number ?? ""}</small>
                  </td>
                  <td>{item.drug}</td>
                  <td>{item.instructions || "-"}</td>
                  <td>{item.quantity ?? "-"}</td>
                  <td>
                    <span className={`status ${STATUS[item.status]?.[1] ?? "status-waiting"}`}>
                      {STATUS[item.status]?.[0] ?? item.status}
                    </span>
                    {item.rejection_reason && (
                      <><br /><small className="muted">{item.rejection_reason}</small></>
                    )}
                  </td>
                  <td>{item.created_at ? new Date(item.created_at).toLocaleDateString() : "-"}</td>
                  <td>
                    <div className="btn-row">
                      <button className="button button-small" onClick={() => setSelected(item)}>
                        <FileText size={14} /> View details
                      </button>
                      {item.status === "rejected" && (
                        <button
                          className="button button-small"
                          onClick={() => startRevision(item)}
                          disabled={savingRevision}
                        >
                          <Plus size={14} /> Add prescription again
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
