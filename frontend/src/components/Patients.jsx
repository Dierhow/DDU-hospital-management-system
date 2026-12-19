import { useEffect, useState } from "react";
import { ClipboardList, Pencil, Search, Trash2, UserPlus } from "lucide-react";

import "../styles/reception.css";

import FormField from "./FormField";
import FormDialog from "./FormDialog";
import ConfirmDialog from "./ConfirmDialog";
import { receptionApi } from "../services/receptionApi";
import { TODAY_ISO } from "../utils/format";

const EMPTY_FORM = {
  medical_record_number: "",
  first_name: "",
  middle_name: "",
  last_name: "",
  gender: "",
  age: "",
  date_of_birth: "",
  phone: "",
  address: "",
  emergency_contact_name: "",
  emergency_contact_phone: "",
  blood_group: "",
  family_history: [],
  family_history_other: "",
  complaint: "",
  send_to_triage: true,
};

const FAMILY_HISTORY_OPTIONS = [
  ["diabetes", "Diabetes"],
  ["hypertension", "High blood pressure"],
  ["heart_disease", "Heart disease"],
  ["asthma", "Asthma"],
  ["cancer", "Cancer"],
  ["sickle_cell_disease", "Sickle cell disease"],
  ["kidney_disease", "Kidney disease"],
  ["epilepsy", "Epilepsy"],
  ["tuberculosis", "Tuberculosis"],
  ["hiv_aids", "HIV/AIDS"],
  ["other", "Other"],
];

// A row from the database -> the form's values.
function formFrom(patient) {
  return {
    medical_record_number: patient.medical_record_number ?? "",
    first_name: patient.first_name ?? "",
    middle_name: patient.middle_name ?? "",
    last_name: patient.last_name ?? "",
    gender: patient.gender ?? "",
    age: patient.age ?? "",
    date_of_birth: patient.date_of_birth ?? "",
    phone: patient.phone ?? "",
    address: patient.address ?? "",
    emergency_contact_name: patient.emergency_contact_name ?? "",
    emergency_contact_phone: patient.emergency_contact_phone ?? "",
    blood_group: patient.blood_group ?? "",
    family_history: patient.family_history ?? [],
    family_history_other: patient.family_history_other ?? "",
    complaint: "",
    send_to_triage: false,
  };
}

export default function Patients({ onMessage }) {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);       // patient being edited, or null = new
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [duplicates, setDuplicates] = useState(null); // possible duplicates found by Laravel
  const [saving, setSaving] = useState(false);

  const [arrivalFor, setArrivalFor] = useState(null); // patient for the "record arrival" pop-up
  const [complaint, setComplaint] = useState("");
  const [arrivalDepartmentId, setArrivalDepartmentId] = useState("");
  const [arrivalBusy, setArrivalBusy] = useState(false);
  const [arrivalError, setArrivalError] = useState("");
  const [departments, setDepartments] = useState([]);
  const [departmentError, setDepartmentError] = useState("");
  const [deletingPatient, setDeletingPatient] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    receptionApi.departments()
      .then((data) => {
        if (!cancelled) {
          setDepartments(data);
          setDepartmentError("");
        }
      })
      .catch((e) => { if (!cancelled) setDepartmentError(e.message); });

    return () => { cancelled = true; };
  }, []);

  const generalDepartmentId = String(departments.find((department) => department.name === "General OPD")?.id ?? "");

  // Search the database (waits 0.3 s after typing).
  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const data = await receptionApi.patients(search.trim());
        if (!cancelled) setPatients(data);
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, reloadKey]);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  function toggleFamilyHistory(condition) {
    const familyHistory = form.family_history.includes(condition)
      ? form.family_history.filter((item) => item !== condition)
      : [...form.family_history, condition];

    setForm({
      ...form,
      family_history: familyHistory,
      family_history_other: familyHistory.includes("other") ? form.family_history_other : "",
    });
  }

  // ----- Open / close the form -----
  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, department_id: generalDepartmentId });
    setErrors({});
    setDuplicates(null);
    setShowForm(true);
  }

  function openEdit(patient) {
    setEditing(patient);
    setForm(formFrom(patient));
    setErrors({});
    setDuplicates(null);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeForm() {
    setShowForm(false);
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setDuplicates(null);
  }

  // ----- Register or update -----
  // `extra` can hold { confirm_duplicate: true } to register a look-alike anyway.
  async function save(extra = {}) {
    setSaving(true);

    try {
      if (editing) {
        const result = await receptionApi.updatePatient(editing.id, form);
        onMessage(result.message);
      } else {
        const result = await receptionApi.registerPatient({ ...form, ...extra });
        onMessage(`${result.message} Card number: ${result.patient.card_number}.`);
      }

      closeForm();
      setReloadKey((k) => k + 1);
    } catch (e) {
      if (e.status === 409) {
        setDuplicates(e.data.duplicates);        // ask the receptionist what to do
      } else {
        setErrors(e.fields ?? {});
        onMessage(e.message);
      }
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    setDuplicates(null);

    if (!form.gender) {
      setErrors({ gender: "Choose male or female." });
      return;
    }

    if (form.age === "" || !Number.isInteger(Number(form.age)) || Number(form.age) < 0 || Number(form.age) > 150) {
      setErrors({ age: "Enter an age from 0 to 150." });
      return;
    }

    if (!editing && form.send_to_triage && !form.department_id) {
      setErrors({ department_id: "Choose the department for this patient." });
      return;
    }

    setErrors({});
    save();
  }

  // The patient already exists: just record the arrival.
  async function recordExistingArrival(existing) {
    if (!form.department_id) {
      setErrors({ department_id: "Choose the department for this patient." });
      return;
    }

    setSaving(true);

    try {
      const result = await receptionApi.recordArrival(existing.id, form.complaint.trim() || "Not stated", form.department_id);
      onMessage(result.message);
      closeForm();
      setReloadKey((k) => k + 1);
    } catch (e) {
      onMessage(e.message);
    } finally {
      setSaving(false);
    }
  }

  // ----- Record arrival from the table -----
  function openArrival(patient) {
    setArrivalFor(patient);
    setComplaint("");
    setArrivalDepartmentId(generalDepartmentId);
    setArrivalError("");
  }

  async function submitArrival(event) {
    event.preventDefault();
    if (!arrivalDepartmentId) {
      setArrivalError("Choose the department for this patient.");
      return;
    }

    setArrivalBusy(true);
    setArrivalError("");

    try {
      const result = await receptionApi.recordArrival(arrivalFor.id, complaint.trim(), arrivalDepartmentId);
      onMessage(result.message);
      setArrivalFor(null);
      setReloadKey((k) => k + 1);
    } catch (e) {
      setArrivalError(e.fields?.complaint || e.message);
    } finally {
      setArrivalBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deletingPatient || deleteBusy) return;

    setDeleteBusy(true);
    try {
      const result = await receptionApi.deletePatient(deletingPatient.id);
      setPatients((current) => current.filter((patient) => patient.id !== deletingPatient.id));
      onMessage(result.message);
      setDeletingPatient(null);
    } catch (e) {
      onMessage(e.message);
      setDeletingPatient(null);
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <>
      {/* Register / edit form */}
      {showForm && (
        <section className="panel consultation-panel admin-form-panel">
          <form className="consultation-form admin-form" onSubmit={handleSubmit} noValidate>

            <div className="form-heading">
              {editing ? <Pencil size={19} /> : <UserPlus size={19} />}
              <h2>{editing ? `Edit ${editing.name}` : "Register a new patient"}</h2>
            </div>

            <div className="form-grid-3">
                <FormField label="Medical record number" error={errors.medical_record_number}>
                  <input value={form.medical_record_number} onChange={set("medical_record_number")} autoFocus />
                </FormField>
              <FormField label="First name" error={errors.first_name}>
                <input value={form.first_name} onChange={set("first_name")} autoFocus />
              </FormField>

              <FormField label="Middle name" optional error={errors.middle_name}>
                <input value={form.middle_name} onChange={set("middle_name")} />
              </FormField>

              <FormField label="Last name" error={errors.last_name}>
                <input value={form.last_name} onChange={set("last_name")} />
              </FormField>
            </div>

            <div className="form-grid-3">
              <FormField label="Gender" error={errors.gender}>
                <select value={form.gender} onChange={set("gender")}>
                  <option value="">Select</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                </select>
              </FormField>

              <FormField label="Age (years)" error={errors.age}>
                <input type="number" min="0" max="150" value={form.age} onChange={set("age")} required />
              </FormField>

              <FormField label="Date of birth" optional error={errors.date_of_birth}>
                <input type="date" value={form.date_of_birth} onChange={set("date_of_birth")} max={TODAY_ISO} />
              </FormField>

              <FormField label="Phone" error={errors.phone}>
                <input type="tel" value={form.phone} onChange={set("phone")} placeholder="0911 22 33 44" />
              </FormField>
            </div>

            <FormField label="Address" optional error={errors.address}>
              <input value={form.address} onChange={set("address")} placeholder="Kebele, woreda, city" />
            </FormField>

            <div className="form-grid">
              <FormField label="Emergency contact name" optional error={errors.emergency_contact_name}>
                <input value={form.emergency_contact_name} onChange={set("emergency_contact_name")} />
              </FormField>

              <FormField label="Emergency contact phone" optional error={errors.emergency_contact_phone}>
                <input type="tel" value={form.emergency_contact_phone} onChange={set("emergency_contact_phone")} />
              </FormField>
            </div>

            <div className="form-grid">
              <FormField label="Blood group" optional error={errors.blood_group}>
                <select value={form.blood_group} onChange={set("blood_group")}>
                  <option value="">Not recorded</option>
                  {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((group) => (
                    <option key={group} value={group}>{group}</option>
                  ))}
                </select>
              </FormField>
            </div>

            <fieldset className="family-history">
              <legend>Family medical history <span className="optional">(optional)</span></legend>
              <p className="form-hint">
                Select conditions reported in close relatives. This is family history, not a diagnosis for the patient.
                HIV/AIDS is not inherited.
              </p>
              <div className="family-history-options">
                {FAMILY_HISTORY_OPTIONS.map(([value, label]) => (
                  <label className="check" key={value}>
                    <input
                      type="checkbox"
                      checked={form.family_history.includes(value)}
                      onChange={() => toggleFamilyHistory(value)}
                    />
                    {label}
                  </label>
                ))}
              </div>
              {form.family_history.includes("other") && (
                <FormField label="Other family condition" error={errors.family_history_other}>
                  <input
                    value={form.family_history_other}
                    onChange={set("family_history_other")}
                    placeholder="Describe the condition"
                  />
                </FormField>
              )}
              {errors.family_history && <small className="field-error">{errors.family_history}</small>}
            </fieldset>

            {/* Only for a new patient: record the arrival at the same time */}
            {!editing && (
              <div className="arrival-box">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={form.send_to_triage}
                    onChange={(e) => setForm({ ...form, send_to_triage: e.target.checked })}
                  />
                  Patient is here now: send to triage
                </label>

                {(form.send_to_triage || duplicates) && (
                  <FormField label="Department" error={errors.department_id || departmentError}>
                    <select value={form.department_id} onChange={set("department_id")} required>
                      <option value="">Select a department</option>
                      {departments.map((department) => (
                        <option key={department.id} value={department.id}>{department.name}</option>
                      ))}
                    </select>
                  </FormField>
                )}

                {form.send_to_triage && (
                  <FormField label="Reason for visit" optional error={errors.complaint}>
                    <input value={form.complaint} onChange={set("complaint")} placeholder="eg. Fever for 3 days" />
                  </FormField>
                )}
              </div>
            )}

            {/* Possible duplicates found by Laravel */}
            {duplicates && (
              <div className="duplicate-box" role="alert">
                <strong>A similar patient is already registered. Check before creating a new record:</strong>

                {duplicates.map((d) => (
                  <div className="duplicate-row" key={d.id}>
                    <div>
                      <b>{d.name}</b> · {d.card_number}
                      <small>{d.phone}{d.age !== null ? ` · ${d.age} y` : ""}</small>
                    </div>

                    {d.has_open_visit ? (
                      <span className="tag-waiting">Already waiting</span>
                    ) : (
                      <button type="button" className="button button-small" onClick={() => recordExistingArrival(d)} disabled={saving}>
                        Use this patient: record arrival
                      </button>
                    )}
                  </div>
                ))}

                <button type="button" className="button button-light" onClick={() => save({ confirm_duplicate: true })} disabled={saving}>
                  They are different: register as a new patient
                </button>
              </div>
            )}

            <div className="form-footer">
              <span className="form-hint">Names and phone are checked for duplicates.</span>

              <button type="button" className="button button-light" onClick={closeForm}>Cancel</button>

              <button type="submit" className="button button-primary" disabled={saving}>
                {editing ? <Pencil size={17} /> : <UserPlus size={17} />}
                {saving ? "Saving..." : editing ? "Save changes" : "Register patient"}
              </button>
            </div>

          </form>
        </section>
      )}

      {/* Patient list */}
      <section className="panel">

        <div className="panel-heading">
          <div>
            <h2>Patients</h2>
            <p>Search before registering, to avoid duplicate records.</p>
          </div>

          {!showForm && (
            <button className="button button-primary" onClick={openCreate}>
              <UserPlus size={17} /> Register patient
            </button>
          )}
        </div>

        <div className="table-tools">
          <div className="search-box">
            <Search size={17} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone or card number..."
              aria-label="Search patients"
            />
          </div>
        </div>

        {error && <div className="empty-table" role="alert">{error}</div>}
        {loading && !error && <div className="empty-table">Searching the patient records...</div>}
        {!loading && !error && patients.length === 0 && (
          <div className="empty-table">
            No patient found{search ? ` for "${search}"` : ""}. Use "Register patient" to add one.
          </div>
        )}

        {!loading && !error && patients.length > 0 && (
          <div className="table-scroll">
            <table className="patient-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Gender / age</th>
                  <th>Contact</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {patients.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="table-patient">
                        <div className="mini-avatar">{(p.first_name?.[0] ?? "") + (p.last_name?.[0] ?? "")}</div>
                        <div>
                          <strong>{p.name}</strong>
                          <small>{p.card_number}</small>
                        </div>
                      </div>
                    </td>

                    <td>
                      {p.gender === "female" ? "Female" : p.gender === "male" ? "Male" : "Not recorded"}
                      {p.age !== null && ` · ${p.age} y`}
                    </td>

                    <td>
                      {p.phone}
                      {p.address && (<><br /><small className="muted">{p.address}</small></>)}
                    </td>

                    <td>
                      <div className="row-actions">
                        <button className="button button-small" onClick={() => openEdit(p)}>
                          <Pencil size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          className="button button-small button-danger"
                          onClick={() => setDeletingPatient(p)}
                        >
                          <Trash2 size={13} /> Delete
                        </button>

                        {p.has_open_visit ? (
                          <span className="tag-waiting">Already waiting</span>
                        ) : (
                          <button className="button button-small" onClick={() => openArrival(p)}>
                            <ClipboardList size={13} /> Record arrival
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

      {/* "Record arrival" pop-up */}
      {arrivalFor && (
        <FormDialog
          title="Record arrival"
          message={`${arrivalFor.name} will be sent to triage before the OPD queue.`}
          submitLabel="Send to triage"
          busyLabel="Sending..."
          busy={arrivalBusy}
          error={arrivalError}
          onSubmit={submitArrival}
          onCancel={() => setArrivalFor(null)}
        >
          <label className="dialog-field">
            Reason for visit
            <input value={complaint} onChange={(e) => setComplaint(e.target.value)} placeholder="eg. Fever for 3 days" autoFocus required />
          </label>
          <label className="dialog-field">
            Department
            <select
              value={arrivalDepartmentId}
              onChange={(event) => setArrivalDepartmentId(event.target.value)}
              required
            >
              <option value="">Select a department</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>{department.name}</option>
              ))}
            </select>
          </label>
        </FormDialog>
      )}

      {deletingPatient && (
        <ConfirmDialog
          title={`Delete ${deletingPatient.name}?`}
          message="This permanently deletes the patient registration if no visits or clinical records are linked. Records with medical history are protected."
          confirmLabel="Delete patient"
          busyLabel="Deleting..."
          busy={deleteBusy}
          icon={Trash2}
          onConfirm={confirmDelete}
          onCancel={() => setDeletingPatient(null)}
        />
      )}
    </>
  );
}
