import { useEffect, useState } from "react";
import { Activity, AlertTriangle } from "lucide-react";

import FormField from "./FormField";
import { nurseApi } from "../services/nurseApi";
import { timeOf, visitName, waitingMinutes } from "../data/visitStatus";
import { VITAL_FIELDS, suggestPriority, vitalFlag } from "../utils/triage";

const EMPTY_FORM = {
  temperature: "",
  systolic: "",
  diastolic: "",
  pulse: "",
  respiratory_rate: "",
  spo2: "",
  weight_kg: "",
  pain_score: "",
  symptoms: "",
  notes: "",
  priority: "",
};

const PRIORITIES = [
  ["emergency", "Emergency", "Needs a doctor now"],
  ["urgent",    "Urgent",    "See very soon"],
  ["routine",   "Routine",   "Normal queue"],
];

export default function TriageQueue({ initialVisit, onMessage }) {
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [selected, setSelected] = useState(null);   // the visit being triaged
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Patients still waiting for triage
  useEffect(() => {
    let cancelled = false;

    nurseApi
      .visits("waiting")
      .then((data) => { if (!cancelled) { setVisits(data); setError(""); } })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [reloadKey]);

  // Arrived from the dashboard or "Patients in care" with a patient already chosen
  useEffect(() => {
    if (initialVisit) choose(initialVisit);
  }, [initialVisit?.id]);

  function choose(visit) {
    setSelected(visit);
    setForm(EMPTY_FORM);
    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });   // the form is at the top
  }

  function cancel() {
    setSelected(null);
    setForm(EMPTY_FORM);
    setErrors({});
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const suggestion = selected ? suggestPriority(form, selected.patient?.age ?? null) : null;
  const isChild = selected?.patient?.age !== null && selected?.patient?.age !== undefined && selected.patient.age < 15;

  async function handleSubmit(event) {
    event.preventDefault();

    const found = {};
    if (!form.symptoms.trim()) found.symptoms = "Describe the symptoms.";
    if (!form.priority) found.priority = "Choose a priority.";
    if (Boolean(form.systolic) !== Boolean(form.diastolic)) found.systolic = "Enter both blood pressure numbers.";
    setErrors(found);
    if (Object.keys(found).length) return;

    // empty boxes are sent as "nothing measured"
    const payload = Object.fromEntries(
      Object.entries(form).map(([key, value]) => [key, value === "" ? null : value])
    );

    setSaving(true);
    try {
      const result = await nurseApi.saveTriage(selected.id, payload);
      onMessage(result.message);
      cancel();
      setReloadKey((k) => k + 1);
    } catch (e) {
      setErrors(e.fields ?? {});
      onMessage(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {/* Triage form */}
      {selected && (
        <section className="panel consultation-panel admin-form-panel">
          <form className="consultation-form admin-form" onSubmit={handleSubmit} noValidate>

            <div className="form-heading">
              <Activity size={19} />
              <h2>Triage assessment</h2>
            </div>

            {/* Who is being triaged */}
            <div className="patient-strip">
              <div className="grow">
                <h3>{visitName(selected)}</h3>
                <p>
                  {selected.patient
                    ? `${selected.patient.card_number} · ${selected.patient.gender === "female" ? "Female" : "Male"}${selected.patient.age !== null ? ` · ${selected.patient.age} years` : ""}`
                    : "Unregistered emergency patient"}
                  {" · "}arrived {timeOf(selected.arrived_at)}
                </p>
              </div>

              <div>
                <small className="muted">Reason for visit (from the front desk)</small>
                <p style={{ margin: "2px 0 0", color: "#26394d" }}>{selected.complaint}</p>
              </div>
            </div>

            {/* Vital signs */}
            <div className="vitals-grid">
              {VITAL_FIELDS.map((field) => {
                const flag = vitalFlag(field.key, form[field.key]);

                return (
                  <label key={field.key}>
                    <span>{field.label}</span>

                    <input
                      type="number"
                      inputMode="decimal"
                      step={field.step}
                      min={field.min}
                      max={field.max}
                      value={form[field.key]}
                      onChange={set(field.key)}
                      className={flag ? `flag-${flag}` : ""}
                    />

                    {flag && <small className={`vital-note ${flag}`}>{flag === "danger" ? "Critical value" : "Abnormal value"}</small>}
                    {errors[field.key] && <small className="field-error">{errors[field.key]}</small>}
                  </label>
                );
              })}
            </div>

            <FormField label="Symptoms" error={errors.symptoms}>
              <textarea rows="3" value={form.symptoms} onChange={set("symptoms")} placeholder="What the patient reports and what you observe" />
            </FormField>

            <FormField label="Nursing notes" optional error={errors.notes}>
              <textarea rows="2" value={form.notes} onChange={set("notes")} placeholder="Allergies, medicines taken, anything the doctor should know" />
            </FormField>

            {/* Priority */}
            <div>
              <div className="priority-choices" role="radiogroup" aria-label="Clinical priority">
                {PRIORITIES.map(([value, label, hint]) => (
                  <label key={value} className={`priority-card ${form.priority === value ? `on ${value}` : ""}`}>
                    <input
                      type="radio"
                      name="priority"
                      value={value}
                      checked={form.priority === value}
                      onChange={set("priority")}
                    />
                    <strong>{label}</strong>
                    <small>{hint}</small>
                  </label>
                ))}
              </div>

              {errors.priority && <small className="field-error">{errors.priority}</small>}
            </div>

            {/* Suggestion (an aid only) */}
            <div className="suggest-hint">
              {isChild ? (
                <span>Patient is a child. Use the pediatric triage protocol to choose the priority.</span>
              ) : suggestion ? (
                <>
                  <span>
                    Vital signs suggest <b>{suggestion}</b>. You decide, following the hospital protocol.
                  </span>

                  {form.priority !== suggestion && (
                    <button type="button" className="button button-small" onClick={() => setForm({ ...form, priority: suggestion })}>
                      Use {suggestion}
                    </button>
                  )}
                </>
              ) : (
                <span>Enter vital signs to see a suggested priority. Adult limits only.</span>
              )}
            </div>

            <div className="form-footer">
              <span className="form-hint">Emergency tells the doctor to come at once.</span>

              <button type="button" className="button button-light" onClick={cancel}>Cancel</button>

              <button type="submit" className="button button-primary" disabled={saving}>
                <Activity size={17} /> {saving ? "Saving..." : "Save triage and place in queue"}
              </button>
            </div>

          </form>
        </section>
      )}

      {/* Waiting patients */}
      <section className="panel">

        <div className="panel-heading">
          <div>
            <h2>Waiting for triage</h2>
            <p>Oldest arrival first. Every patient must be assessed before the OPD queue.</p>
          </div>
        </div>

        {error && <div className="empty-table" role="alert">{error}</div>}
        {loading && !error && <div className="empty-table">Loading patients...</div>}
        {!loading && !error && visits.length === 0 && <div className="empty-table">No one is waiting for triage.</div>}

        {!loading && !error && visits.length > 0 && (
          <div className="table-scroll">
            <table className="patient-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Complaint</th>
                  <th>Arrived</th>
                  <th>Waiting</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {visits.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <strong>{visitName(v)}</strong>
                      <br />
                      <small className="muted">
                        {v.patient?.card_number}
                        {v.patient?.age !== null && v.patient?.age !== undefined ? ` · ${v.patient.age} y` : ""}
                      </small>
                    </td>

                    <td>{v.complaint}</td>
                    <td>{timeOf(v.arrived_at)}</td>

                    <td>
                      <span className={`nurse-wait ${waitingMinutes(v.arrived_at) > 20 ? "is-late" : ""}`}>
                        {waitingMinutes(v.arrived_at)} min
                      </span>
                    </td>

                    <td>
                      <button className="button button-small" onClick={() => choose(v)} disabled={selected?.id === v.id}>
                        <AlertTriangle size={13} /> {selected?.id === v.id ? "Selected" : "Triage"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </section>
    </>
  );
}
