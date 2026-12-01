import { useEffect, useState } from "react";
import { CalendarDays, X } from "lucide-react";

import "../styles/reception.css";

import FormField from "./FormField";
import { receptionApi } from "../services/receptionApi";

const RANGES = [
  ["today", "Today"],
  ["upcoming", "Upcoming"],
  ["all", "All"],
];

const STATUS = {
  scheduled: { label: "Scheduled", className: "status-in-consultation" },
  arrived:   { label: "Arrived",   className: "status-completed" },
  cancelled: { label: "Cancelled", className: "status-deactivated" },
};

const EMPTY_FORM = { doctor_id: "", scheduled_at: "", reason: "" };

export default function Appointments({ onMessage }) {
  const [range, setRange] = useState("today");
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedRequest, setLoadedRequest] = useState(null);
  const loading = loadedRequest?.range !== range || loadedRequest?.reloadKey !== reloadKey;

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [doctors, setDoctors] = useState([]);

  // Patient picker: type a name, pick one from the matches
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState([]);
  const [matchesQuery, setMatchesQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const visibleMatches = !selected && query.trim().length >= 2 && matchesQuery === query.trim()
    ? matches
    : [];

  // Load the appointments
  useEffect(() => {
    let cancelled = false;

    receptionApi
      .appointments(range)
      .then((data) => {
        if (!cancelled) {
          setItems(data);
          setError("");
        }
      })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => {
        if (!cancelled) setLoadedRequest({ range, reloadKey });
      });

    return () => { cancelled = true; };
  }, [range, reloadKey]);

  // Search patients while typing
  useEffect(() => {
    const searchTerm = query.trim();
    if (selected || searchTerm.length < 2) return undefined;

    let cancelled = false;

    const timer = setTimeout(() => {
      receptionApi
        .patients(searchTerm)
        .then((data) => {
          if (!cancelled) {
            setMatches(data.slice(0, 6));
            setMatchesQuery(searchTerm);
          }
        })
        .catch(() => {});
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, selected]);

  function closeForm() {
    setShowForm(false);
    setForm(EMPTY_FORM);
    setErrors({});
    setQuery("");
    setSelected(null);
  }

  function openForm() {
    setShowForm(true);

    if (doctors.length === 0) {
      receptionApi
        .doctors()
        .then(setDoctors)
        .catch((e) => setError(e.message));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const found = {};
    if (!selected) found.patient_id = "Choose a patient from the list.";
    if (!form.scheduled_at) found.scheduled_at = "Choose a date and time.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const result = await receptionApi.bookAppointment({
        patient_id: selected.id,
        doctor_id: form.doctor_id || null,
        scheduled_at: form.scheduled_at,       // local time, saved as it is
        reason: form.reason,
      });

      onMessage(result.message);
      closeForm();
      setReloadKey((k) => k + 1);
    } catch (e) {
      setErrors(e.fields ?? {});
      onMessage(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function act(call, id) {
    try {
      const result = await call(id);
      onMessage(result.message);
      setReloadKey((k) => k + 1);
    } catch (e) {
      onMessage(e.message);
    }
  }

  function cancel(appointment) {
    if (window.confirm(`Cancel the appointment of ${appointment.patient?.name}?`)) {
      act(receptionApi.cancelAppointment, appointment.id);
    }
  }

  return (
    <>
      {/* Booking form */}
      {showForm && (
        <section className="panel consultation-panel admin-form-panel">
          <form className="consultation-form admin-form" onSubmit={handleSubmit} noValidate>

            <div className="form-heading">
              <CalendarDays size={19} />
              <h2>Book an appointment</h2>
            </div>

            {/* Patient picker */}
            <FormField label="Patient" error={errors.patient_id}>
              {selected ? (
                <span className="picked-patient">
                  <strong>{selected.name}</strong> · {selected.card_number}
                  <button type="button" onClick={() => { setSelected(null); setQuery(""); }} aria-label="Choose another patient">
                    <X size={15} />
                  </button>
                </span>
              ) : (
                <span className="picker">
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Type a name, phone or card number..."
                    autoFocus
                  />

                  {visibleMatches.length > 0 && (
                    <span className="picker-list">
                      {visibleMatches.map((p) => (
                        <button type="button" key={p.id} onClick={() => { setSelected(p); setMatches([]); }}>
                          <b>{p.name}</b> <small>{p.card_number} · {p.phone}</small>
                        </button>
                      ))}
                    </span>
                  )}
                </span>
              )}
            </FormField>

            <div className="form-grid">
              <FormField label="Date and time" error={errors.scheduled_at}>
                <input type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} />
              </FormField>

              <FormField label="Doctor" optional error={errors.doctor_id}>
                <select value={form.doctor_id} onChange={(e) => setForm({ ...form, doctor_id: e.target.value })}>
                  <option value="">Any available doctor</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      Dr. {d.name}{d.specialization ? ` (${d.specialization})` : ""}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField label="Reason" optional error={errors.reason}>
              <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="eg. Follow-up visit" />
            </FormField>

            <div className="form-footer">
              <span className="form-hint">The patient must already be registered.</span>

              <button type="button" className="button button-light" onClick={closeForm}>Cancel</button>

              <button type="submit" className="button button-primary" disabled={saving}>
                <CalendarDays size={17} /> {saving ? "Booking..." : "Book appointment"}
              </button>
            </div>

          </form>
        </section>
      )}

      {/* List */}
      <section className="panel">

        <div className="panel-heading">
          <div>
            <h2>Appointments</h2>
            <p>Mark a patient as arrived to send them to triage.</p>
          </div>

          {!showForm && (
            <button className="button button-primary" onClick={openForm}>
              <CalendarDays size={17} /> Book appointment
            </button>
          )}
        </div>

        <div className="tabs" role="group" aria-label="Appointment period">
          {RANGES.map(([value, label]) => (
            <button key={value} className={range === value ? "on" : ""} onClick={() => setRange(value)}>
              {label}
            </button>
          ))}
        </div>

        {error && <div className="empty-table" role="alert">{error}</div>}
        {loading && !error && <div className="empty-table">Loading appointments...</div>}
        {!loading && !error && items.length === 0 && <div className="empty-table">No appointments in this period.</div>}

        {!loading && !error && items.length > 0 && (
          <div className="table-scroll">
            <table className="patient-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {items.map((a) => (
                  <tr key={a.id}>
                    <td>{new Date(a.scheduled_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</td>

                    <td>
                      <strong>{a.patient?.name}</strong>
                      <br />
                      <small className="muted">{a.reason || a.patient?.card_number}</small>
                    </td>

                    <td>{a.doctor ? `Dr. ${a.doctor.name}` : "Any doctor"}</td>

                    <td>
                      <span className={`status ${STATUS[a.status].className}`}>{STATUS[a.status].label}</span>
                    </td>

                    <td>
                      {a.status === "scheduled" ? (
                        <div className="row-actions">
                          <button className="button button-small" onClick={() => act(receptionApi.markArrived, a.id)}>
                            Mark arrived
                          </button>

                          <button className="button button-small is-danger" onClick={() => cancel(a)}>Cancel</button>
                        </div>
                      ) : (
                        <span className="muted">—</span>
                      )}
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
