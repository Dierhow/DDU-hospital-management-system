import { useEffect, useState } from "react";
import { AlertTriangle, ArrowLeft, Plus, Search, Stethoscope, Trash2 } from "lucide-react";

import "../styles/doctor-workspace.css";
import { doctorApi } from "../services/doctorApi";

const EMPTY_PRESCRIPTION = { drug: "", instructions: "", quantity: "" };

function patientName(consultation) {
  return consultation.patient?.name
    ?? consultation.visit?.emergency_name
    ?? "Unknown patient";
}

export default function Consultation({ consultationId, onOpen, onBack, onDone, onMessage }) {
  const [consultation, setConsultation] = useState(null);
  const [activeConsultations, setActiveConsultations] = useState([]);
  const [consultationSearch, setConsultationSearch] = useState("");
  const [labTests, setLabTests] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({
    diagnosis: "",
    treatment: "",
    notes: "",
    outcome: "discharge",
    follow_up_date: "",
    department_id: "",
    referral_reason: "",
  });
  const [prescriptions, setPrescriptions] = useState([{ ...EMPTY_PRESCRIPTION }]);
  const [labTestIds, setLabTestIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [activeLoaded, setActiveLoaded] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    Promise.all([doctorApi.labTests(), doctorApi.departments()])
      .then(([tests, availableDepartments]) => {
        if (!cancelled) {
          setLabTests(tests);
          setDepartments(availableDepartments);
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      });

    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (consultationId) {
      doctorApi.consultation(consultationId)
        .then((record) => {
          if (cancelled) return;

          setConsultation(record);
          setForm({
            diagnosis: record.diagnosis ?? "",
            treatment: record.treatment ?? "",
            notes: record.notes ?? "",
            outcome: record.outcome ?? "discharge",
            follow_up_date: record.follow_up_date ?? "",
            department_id: record.referral?.to_department_id?.toString() ?? "",
            referral_reason: record.referral?.reason ?? "",
          });
          setPrescriptions(
            record.prescriptions?.filter((item) => item.status === "pending")
              .map(({ drug, instructions, quantity }) => ({
                drug,
                instructions: instructions ?? "",
                quantity: quantity ?? "",
              })) ?? [{ ...EMPTY_PRESCRIPTION }]
          );
          setLabTestIds(record.lab_requests?.map((item) => item.lab_test_id) ?? []);
        })
        .catch((e) => {
          if (!cancelled) setError(e.message);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });

      return () => { cancelled = true; };
    }

    doctorApi.consultations("in_progress")
      .then((inProgress) => {
        if (!cancelled) setActiveConsultations(inProgress);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
          setActiveLoaded(true);
        }
      });

    return () => { cancelled = true; };
  }, [consultationId]);

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function openActiveConsultation(id) {
    setError("");
    onOpen(id);
  }

  function updatePrescription(index, field, value) {
    setPrescriptions((current) => current.map((line, lineIndex) =>
      lineIndex === index ? { ...line, [field]: value } : line
    ));
  }

  function toggleLabTest(id) {
    setLabTestIds((current) => current.includes(id)
      ? current.filter((testId) => testId !== id)
      : [...current, id]
    );
  }

  async function save(action) {
    if (saving) return;
    setSaving(true);
    setError("");
    setSubmittedMessage("");

    const prescriptionLines = prescriptions
      .filter((line) => line.drug.trim())
      .map((line) => ({
        drug: line.drug.trim(),
        instructions: line.instructions.trim() || null,
        quantity: line.quantity ? Number(line.quantity) : null,
      }));

    try {
      const result = await doctorApi.saveConsultation(consultation.id, {
        action,
        diagnosis: form.diagnosis.trim() || null,
        treatment: form.treatment.trim() || null,
        notes: form.notes.trim() || null,
        prescriptions: prescriptionLines,
        lab_test_ids: labTestIds,
        outcome: action === "complete" ? form.outcome : null,
        follow_up_date: action === "complete" ? form.follow_up_date || null : null,
        department_id: action === "complete" ? form.department_id || null : null,
        referral_reason: action === "complete" ? form.referral_reason.trim() || null : null,
      });
      if (result.sent_to?.length) {
        setSubmittedMessage(result.message);
      } else {
        onMessage(result.message);
        onDone();
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  const isLoading = loading || (consultationId
    ? consultation?.id !== consultationId && !error
    : !activeLoaded);
  const searchTerm = consultationSearch.trim().toLowerCase();
  const matchingConsultations = activeConsultations.filter((item) => (
    !searchTerm
    || patientName(item).toLowerCase().includes(searchTerm)
    || (item.patient?.card_number ?? "").toLowerCase().includes(searchTerm)
    || (item.visit?.complaint ?? "").toLowerCase().includes(searchTerm)
  ));

  if (isLoading) {
    return <div className="notice" role="status">Loading consultation...</div>;
  }

  if (submittedMessage) {
    return (
      <section className="panel consultation-panel admin-form-panel">
        <div className="consultation-form">
          <div className="form-heading">
            <Stethoscope size={19} />
            <h2>Consultation request sent</h2>
          </div>

          <div className="notice" role="status">{submittedMessage}</div>

          <div className="form-footer">
            <button type="button" className="button button-primary" onClick={onDone}>
              Return to dashboard
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!consultationId) {
    return (
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Active consultations</h2>
            <p>Continue an open consultation or return to the patient queue to call someone.</p>
          </div>
        </div>
        {error && <div className="notice" role="alert"><AlertTriangle size={17} /> {error}</div>}
        <div className="table-tools">
          <div className="search-box">
            <Search size={17} />
            <input
              value={consultationSearch}
              onChange={(event) => setConsultationSearch(event.target.value)}
              placeholder="Search patient name, card number, or complaint..."
              aria-label="Search active consultations"
            />
          </div>
        </div>
        {activeConsultations.length === 0 && !error && (
          <div className="empty-table">There are no active consultations.</div>
        )}
        {activeConsultations.length > 0 && matchingConsultations.length === 0 && (
          <div className="empty-table">No active consultation matches your search.</div>
        )}
        {matchingConsultations.length > 0 && (
          <div className="table-scroll">
            <table className="patient-table">
              <thead><tr><th>Patient</th><th>Complaint</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {matchingConsultations.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{patientName(item)}</strong>
                      <br />
                      <small className="muted">{item.patient?.card_number ?? "Emergency patient"}</small>
                    </td>
                    <td>{item.visit?.complaint ?? "No complaint recorded"}</td>
                    <td>{item.status === "in_progress" ? "In consultation" : "Waiting for lab results"}</td>
                    <td><button className="button button-small" onClick={() => openActiveConsultation(item.id)}>Open</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="form-footer">
          <button type="button" className="button button-light" onClick={onBack}>
            <ArrowLeft size={16} /> Patient queue
          </button>
        </div>
      </section>
    );
  }

  if (!consultation) {
    return (
      <div className="notice" role="alert">
        <AlertTriangle size={17} /> {error || "The consultation could not be loaded."}
      </div>
    );
  }

  const triage = consultation.visit?.latest_triage;
  const editable = consultation.status === "in_progress";

  return (
    <section className="panel consultation-panel">
      <div className="patient-banner">
        <div className="patient-banner-info">
          <h2>{patientName(consultation)}</h2>
          <p>
            {consultation.patient?.card_number ?? "Emergency patient"}
            {consultation.patient?.gender ? ` · ${consultation.patient.gender}` : ""}
            {consultation.visit?.priority ? ` · ${consultation.visit.priority}` : ""}
          </p>
        </div>
        <span className={`status ${editable ? "status-in-consultation" : "status-waiting"}`}>
          {editable ? "In consultation" : "Waiting for lab results"}
        </span>
      </div>

      <div className="clinical-summary">
        <div><span>Complaint</span><strong>{consultation.visit?.complaint || "Not recorded"}</strong></div>
        <div><span>Blood pressure</span><strong>{triage?.blood_pressure || "Not recorded"}</strong></div>
        <div><span>Pulse</span><strong>{triage?.pulse ?? "Not recorded"}</strong></div>
      </div>

      {error && <div className="notice" role="alert"><AlertTriangle size={17} /> {error}</div>}

      {!editable ? (
        <div className="panel">
          <div className="panel-heading">
            <div>
              <h2>Awaiting laboratory results</h2>
              <p>This consultation is read-only while results are being processed.</p>
            </div>
          </div>
          <p><strong>Diagnosis:</strong> {consultation.diagnosis || "Not recorded"}</p>
          <p><strong>Treatment:</strong> {consultation.treatment || "Not recorded"}</p>
          <div className="doc-lab-list">
            {consultation.lab_requests?.map((request) => (
              <p key={request.id}>{request.lab_test?.name ?? "Laboratory test"} · {request.status}</p>
            ))}
          </div>
          <button type="button" className="button button-light" onClick={onBack}>
            <ArrowLeft size={16} /> Patient queue
          </button>
        </div>
      ) : (
        <form className="consultation-form" onSubmit={(event) => event.preventDefault()}>
          <div className="form-heading">
            <Stethoscope size={19} />
            <h2>Clinical notes</h2>
          </div>

          <label>
            Diagnosis
            <input
              value={form.diagnosis}
              onChange={(event) => updateForm("diagnosis", event.target.value)}
              maxLength={255}
              placeholder="Enter the clinical diagnosis"
            />
          </label>

          <label>
            Treatment and care plan
            <textarea
              rows="3"
              maxLength={2000}
              value={form.treatment}
              onChange={(event) => updateForm("treatment", event.target.value)}
              placeholder="Treatment and advice"
            />
          </label>

          <h3 className="doc-section-title">Prescriptions</h3>
          {prescriptions.map((line, index) => (
            <div className="prescription-draft-row" key={index}>
              <label>
                Medication
                <input
                  maxLength={150}
                  value={line.drug}
                  onChange={(event) => updatePrescription(index, "drug", event.target.value)}
                  placeholder="Medication name"
                />
              </label>
              <label>
                Instructions
                <input
                  maxLength={500}
                  value={line.instructions}
                  onChange={(event) => updatePrescription(index, "instructions", event.target.value)}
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
                  onChange={(event) => updatePrescription(index, "quantity", event.target.value)}
                  placeholder="Optional"
                />
              </label>
              {prescriptions.length > 1 && (
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Remove prescription"
                  onClick={() => setPrescriptions((current) => current.filter((_, i) => i !== index))}
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            className="button button-light"
            onClick={() => setPrescriptions((current) => [...current, { ...EMPTY_PRESCRIPTION }])}
          >
            <Plus size={16} /> Add medication
          </button>

          <h3 className="doc-section-title">Laboratory tests</h3>
          {labTests.length === 0 ? (
            <p className="doc-section-hint">No active laboratory tests are available.</p>
          ) : (
            <div className="lab-options">
              {labTests.map((test) => {
                const checked = labTestIds.includes(test.id);
                return (
                  <label className={`lab-option ${checked ? "on" : ""}`} key={test.id}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleLabTest(test.id)}
                    />
                    <span>{test.name}</span>
                    <small>{test.category}</small>
                  </label>
                );
              })}
            </div>
          )}

          <label>
            Follow-up and additional notes
            <textarea
              rows="2"
              maxLength={2000}
              value={form.notes}
              onChange={(event) => updateForm("notes", event.target.value)}
              placeholder="Additional clinical notes"
            />
          </label>

          <h3 className="doc-section-title">What happens next?</h3>
          <div className="outcome-choices">
            {[
              ["discharge", "Discharge", "Finish this visit."],
              ["follow_up", "Follow-up", "Book a return appointment."],
              ["refer", "Refer", "Send the patient to another department."],
            ].map(([value, title, description]) => (
              <label className={`outcome-card ${form.outcome === value ? "on" : ""}`} key={value}>
                <input
                  type="radio"
                  name="outcome"
                  value={value}
                  checked={form.outcome === value}
                  onChange={() => updateForm("outcome", value)}
                />
                <strong>{title}</strong>
                <small>{description}</small>
              </label>
            ))}
          </div>

          {form.outcome === "follow_up" && (
            <label>
              Follow-up date
              <input
                type="date"
                value={form.follow_up_date}
                onChange={(event) => updateForm("follow_up_date", event.target.value)}
              />
            </label>
          )}

          {form.outcome === "refer" && (
            <div className="form-grid">
              <label>
                Department
                <select
                  value={form.department_id}
                  onChange={(event) => updateForm("department_id", event.target.value)}
                >
                  <option value="">Choose a department</option>
                  {departments
                    .filter((department) => department.id !== consultation.department_id)
                    .map((department) => (
                      <option key={department.id} value={department.id}>{department.name}</option>
                    ))}
                </select>
              </label>
              <label>
                Referral reason
                <input
                  maxLength={500}
                  value={form.referral_reason}
                  onChange={(event) => updateForm("referral_reason", event.target.value)}
                  placeholder="Reason for referral"
                />
              </label>
            </div>
          )}

          <div className="form-footer">
            <button type="button" className="button button-light" onClick={onBack} disabled={saving}>
              <ArrowLeft size={16} /> Back to queue
            </button>
            <button type="button" className="button button-light" onClick={() => save("send_to_lab")} disabled={saving}>
              Send to lab
            </button>
            <button type="button" className="button button-primary" onClick={() => save("complete")} disabled={saving}>
              {saving ? "Saving..." : "Complete consultation"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
