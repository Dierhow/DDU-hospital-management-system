import { useState } from "react";
import { Check, Plus, Stethoscope, Trash2, X } from "lucide-react";

import { doctorApi } from "../services/doctorApi";
import { labPatientName, labStatus } from "../data/labStatus";

// One laboratory report. The patient's name is always at the top.
export default function LabReport({ result, onClose, onChanged, onContinue, onMessage }) {
  const [busy, setBusy] = useState(false);
  const [savingPrescription, setSavingPrescription] = useState(false);
  const [prescriptionLines, setPrescriptionLines] = useState([{ drug: "", instructions: "", quantity: "" }]);
  const [savedPrescriptions, setSavedPrescriptions] = useState([]);
  const [prescriptionError, setPrescriptionError] = useState("");

  const status = labStatus(result);
  const done = result.status === "completed";
  const awaiting = result.consultation?.status === "awaiting_results";

  const when = (value) => (value ? new Date(value).toLocaleString() : "-");

  async function markReviewed() {
    setBusy(true);

    try {
      const response = await doctorApi.reviewLab(result.id);
      onMessage(response.message);
      onChanged();
    } catch (e) {
      onMessage(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function continueConsultation() {
    setBusy(true);

    try {
      const response = await doctorApi.resume(result.consultation.id);
      onMessage(response.message);
      onContinue(result.consultation.id);
    } catch (e) {
      onMessage(e.message);
    } finally {
      setBusy(false);
    }
  }

  function updatePrescriptionLine(index, field, value) {
    setPrescriptionLines((lines) => lines.map((line, lineIndex) =>
      lineIndex === index ? { ...line, [field]: value } : line
    ));
  }

  async function savePrescription(event) {
    event.preventDefault();
    const lines = prescriptionLines
      .filter((line) => line.drug.trim())
      .map((line) => ({
        drug: line.drug.trim(),
        instructions: line.instructions.trim() || null,
        quantity: line.quantity ? Number(line.quantity) : null,
      }));

    if (!lines.length) {
      setPrescriptionError("Add at least one medication before sending.");
      return;
    }

    setSavingPrescription(true);
    setPrescriptionError("");

    try {
      const response = await doctorApi.createLabPrescription(result.id, { prescriptions: lines });
      setSavedPrescriptions((current) => [...current, ...response.prescriptions]);
      setPrescriptionLines([{ drug: "", instructions: "", quantity: "" }]);
      onMessage(response.message);
    } catch (e) {
      setPrescriptionError(e.message);
    } finally {
      setSavingPrescription(false);
    }
  }

  return (
    <section className="panel report-panel">

      <div className="report-heading">
        <div>
          <span className="eyebrow">LABORATORY REPORT</span>
          <h2>{result.lab_test?.name}</h2>
          <p>Report for {labPatientName(result)}</p>
        </div>

        <button className="button button-light" onClick={onClose}>
          <X size={16} /> Close report
        </button>
      </div>

      <div className="report-details">
        <div><span>Patient</span><strong>{labPatientName(result)}</strong></div>
        <div><span>Patient number</span><strong>{result.patient?.card_number ?? "Not registered yet"}</strong></div>
        <div><span>Test</span><strong>{result.lab_test?.name} ({result.lab_test?.category})</strong></div>
        <div><span>Result status</span><strong>{status.label}</strong></div>
        <div><span>Reported result</span><strong>{done ? `${result.result ?? "-"} ${result.unit ?? ""}` : "Waiting for the laboratory"}</strong></div>
        <div><span>Reference range</span><strong>{result.reference_range ?? "-"}</strong></div>
        <div><span>Requested</span><strong>{when(result.created_at)}</strong></div>
        <div><span>Resulted</span><strong>{when(result.completed_at)}</strong></div>
      </div>

      <div className="report-notes">
        <strong>Laboratory notes</strong>
        <p>{result.lab_notes || "No notes from the laboratory."}</p>
      </div>

      {done && result.consultation && (
        <form className="panel lab-prescription-form" onSubmit={savePrescription}>
          <div className="panel-heading">
            <div>
              <h3>Prescription for {labPatientName(result)}</h3>
              <p>Send the medication details directly to the pharmacist.</p>
            </div>
          </div>

          {savedPrescriptions.length > 0 && (
            <div className="notice" role="status">
              Sent to the pharmacist: {savedPrescriptions.map((prescription) => prescription.drug).join(", ")}.
            </div>
          )}

          {prescriptionLines.map((line, index) => (
            <div className="prescription-draft-row" key={index}>
              <label>
                Medication
                <input
                  required
                  maxLength="150"
                  value={line.drug}
                  onChange={(event) => updatePrescriptionLine(index, "drug", event.target.value)}
                  placeholder="Medication name"
                />
              </label>
              <label>
                Instructions
                <input
                  maxLength="500"
                  value={line.instructions}
                  onChange={(event) => updatePrescriptionLine(index, "instructions", event.target.value)}
                  placeholder="Dose and frequency"
                />
              </label>
              <label>
                Quantity
                <input
                  type="number"
                  min="1"
                  max="1000"
                  value={line.quantity}
                  onChange={(event) => updatePrescriptionLine(index, "quantity", event.target.value)}
                  placeholder="Optional"
                />
              </label>
              {prescriptionLines.length > 1 && (
                <button
                  className="icon-button"
                  type="button"
                  aria-label="Remove medication"
                  onClick={() => setPrescriptionLines((lines) => lines.filter((_, lineIndex) => lineIndex !== index))}
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}

          {prescriptionError && <div className="notice" role="alert">{prescriptionError}</div>}

          <div className="btn-row">
            <button
              className="button button-light"
              type="button"
              onClick={() => setPrescriptionLines((lines) => [...lines, { drug: "", instructions: "", quantity: "" }])}
            >
              <Plus size={16} /> Add medication
            </button>
            <button className="button button-primary" type="submit" disabled={savingPrescription}>
              {savingPrescription ? "Sending..." : "Send prescription to pharmacist"}
            </button>
          </div>
        </form>
      )}

      <div className="btn-row" style={{ marginTop: 18 }}>
        {done && !result.reviewed_at && (
          <button className="button button-primary" onClick={markReviewed} disabled={busy || result.isReviewing}>
            <Check size={16} /> {result.isReviewing ? "Marking as reviewed..." : "Mark as reviewed"}
          </button>
        )}

        {done && result.reviewed_at && <span className="muted">Reviewed {when(result.reviewed_at)}</span>}

        {awaiting && (
          <button className="button button-light" onClick={continueConsultation} disabled={busy}>
            <Stethoscope size={16} /> Continue the consultation
          </button>
        )}
      </div>

      <div className="report-disclaimer">
        Check the result against the patient's condition before clinical decisions.
      </div>

    </section>
  );
}
