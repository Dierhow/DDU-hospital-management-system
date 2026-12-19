import { useEffect, useState } from "react";
import { AlertTriangle, ChevronDown, Pencil, Search, Trash2, UserPlus, X } from "lucide-react";

import "../styles/staff-actions.css";

import FormField from "./FormField";
import PasswordInput from "./PasswordInput";
import ConfirmDialog from "../components/ConfirmDialog";
import { ROLE_LABELS } from "../data/roleLabels";
import { adminApi } from "../services/adminApi";

const EMPTY_FORM = {
  first_name: "",
  middle_name: "",
  last_name: "",
  email: "",
  username: "",
  phone: "",
  age: "",
  gender: "",
  role: "",
  specialization: "",
  occupation: "",
  department_id: "",
  password: "",
  password_confirmation: "",
};

// Turns a row from the database into the form's values (password stays empty).
function formFrom(person) {
  return {
    first_name: person.first_name ?? "",
    middle_name: person.middle_name ?? "",
    last_name: person.last_name ?? "",
    email: person.email ?? "",
    username: person.username ?? "",
    phone: person.phone ?? "",
    age: person.age ?? "",
    gender: person.gender ?? "",
    role: person.role ?? "",
    specialization: person.specialization ?? "",
    occupation: person.occupation ?? "",
    department_id: person.department_id ?? "",
    password: "",
    password_confirmation: "",
  };
}

export default function StaffAccounts() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);     // the person being edited, or null = new account
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [departmentError, setDepartmentError] = useState("");

  const [deleting, setDeleting] = useState(null);   // the person waiting for "are you sure?"
  const [deleteBusy, setDeleteBusy] = useState(false);

  // Load the list from the database (waits 0.3 s after typing).
  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const data = await adminApi.staff({ search: search.trim(), role: roleFilter });
        if (!cancelled) setStaff(data);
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
  }, [search, roleFilter, reloadKey]);

  // Departments for the doctor's department box
  useEffect(() => {
    let cancelled = false;

    adminApi.departments()
      .then((data) => {
        if (!cancelled) {
          setDepartments(data);
          setDepartmentError("");
        }
      })
      .catch((e) => { if (!cancelled) setDepartmentError(e.message); });

    return () => { cancelled = true; };
  }, []);

  const departmentName = (id) => departments.find((d) => String(d.id) === String(id))?.name;

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  // ----- Open / close the form -----
  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setShowForm(true);
  }

  function openEdit(person) {
    setEditing(person);
    setForm(formFrom(person));
    setErrors({});
    setMessage("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });   // the form is at the top
  }

  function closeForm() {
    setShowForm(false);
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
  }

  // ----- Create or update -----
  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    const found = {};
    if (!form.role) found.role = "Choose a role.";
    if (form.role === "doctor" && !form.department_id) found.department_id = "Choose the doctor's department.";
    if (form.password !== form.password_confirmation) found.password_confirmation = "Passwords do not match.";
    if (!editing && !form.password) found.password = "Enter a password.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      if (editing) {
        await adminApi.updateStaff(editing.id, form);
        setMessage("Staff account updated.");
      } else {
        const result = await adminApi.createStaff(form);
        setMessage(`${result.message} Username: ${form.username}. They can sign in with their username and password.`);
      }

      closeForm();
      setReloadKey((k) => k + 1);
    } catch (e) {
      setErrors(e.fields ?? {});
      setMessage(e.message);
    } finally {
      setSaving(false);
    }
  }

  // ----- Activate / deactivate -----
  async function toggleStatus(person) {
    const next = !person.is_active;
    if (!window.confirm(`${next ? "Activate" : "Deactivate"} ${person.name}?`)) return;

    try {
      const { user } = await adminApi.setStatus(person.id, next);
      setStaff((list) => list.map((p) => (p.id === person.id ? { ...p, is_active: user.is_active } : p)));
      setMessage(next ? "Account activated." : "Account deactivated. They were signed out.");
    } catch (e) {
      setMessage(e.message);
    }
  }

  // ----- Delete -----
  async function confirmDelete() {
    setDeleteBusy(true);

    try {
      await adminApi.deleteStaff(deleting.id);
      setStaff((list) => list.filter((p) => p.id !== deleting.id));
      setMessage("Staff account deleted.");
    } catch (e) {
      setMessage(e.message);
    } finally {
      setDeleteBusy(false);
      setDeleting(null);
    }
  }

  return (
    <>
      {message && (
        <div className="notice" role="status">
          <AlertTriangle size={18} />
          <span>{message}</span>
          <button className="icon-button" onClick={() => setMessage("")} aria-label="Dismiss"><X size={17} /></button>
        </div>
      )}

      {/* Create / edit form */}
      {showForm && (
        <section className="panel consultation-panel admin-form-panel">
          <form className="consultation-form admin-form" onSubmit={handleSubmit} noValidate>

            <div className="form-heading">
              {editing ? <Pencil size={19} /> : <UserPlus size={19} />}
              <h2>{editing ? `Edit ${editing.name}` : "New staff account"}</h2>
            </div>

            <div className="form-grid-3">
              <FormField label="First name" error={errors.first_name}>
                <input value={form.first_name} onChange={set("first_name")} required />
              </FormField>

              <FormField label="Middle name" optional error={errors.middle_name}>
                <input value={form.middle_name} onChange={set("middle_name")} />
              </FormField>

              <FormField label="Last name" error={errors.last_name}>
                <input value={form.last_name} onChange={set("last_name")} required />
              </FormField>
            </div>

            <div className="form-grid">
              <FormField label="Email address" error={errors.email}>
                <input type="email" value={form.email} onChange={set("email")} placeholder="name@example.com" required />
              </FormField>

              <FormField label="Phone" error={errors.phone}>
                <input type="tel" value={form.phone} onChange={set("phone")} placeholder="0911 22 33 44" required />
              </FormField>
            </div>

            <div className="form-grid">
              <FormField label="Age" optional error={errors.age}>
                <input type="number" min="0" max="150" value={form.age} onChange={set("age")} />
              </FormField>

              <FormField label="Gender" optional error={errors.gender}>
                <select value={form.gender} onChange={set("gender")}>
                  <option value="">Select gender</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                </select>
              </FormField>
            </div>

            <div className="form-grid">
              <FormField label="Username" error={errors.username}>
                <input value={form.username} onChange={set("username")} placeholder="eg. selam.tadesse" maxLength={50} required />
              </FormField>

              <FormField label="Role" error={errors.role}>
                <select value={form.role} onChange={set("role")}>
                  <option value="">Select a role</option>
                  {Object.entries(ROLE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </FormField>
            </div>

            {form.role === "doctor" && (
              <FormField label="Department" error={errors.department_id || departmentError}>
                <select value={form.department_id} onChange={set("department_id")}>
                  <option value="">Select the doctor's department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </FormField>
            )}

            <div className="form-grid">
              <FormField label="Occupation" optional error={errors.occupation}>
                <input value={form.occupation} onChange={set("occupation")} placeholder="eg. General practitioner, Senior nurse" maxLength={100} />
              </FormField>

              <FormField label="Specialization" optional error={errors.specialization}>
                <input value={form.specialization} onChange={set("specialization")} placeholder="eg. Pediatrics, Radiology" maxLength={100} />
              </FormField>
            </div>

            <div className="form-grid">
              <FormField label={editing ? "New password" : "Password"} optional={Boolean(editing)} error={errors.password}>
                <PasswordInput value={form.password} onChange={set("password")} />
              </FormField>

              <FormField label={editing ? "Confirm new password" : "Confirm password"} optional={Boolean(editing)} error={errors.password_confirmation}>
                <PasswordInput value={form.password_confirmation} onChange={set("password_confirmation")} />
              </FormField>
            </div>

            <div className="form-footer">
              <span className="form-hint">
                {editing
                  ? "Leave the password empty to keep the current one."
                  : "8+ characters with letters and numbers"}
              </span>

              <button type="button" className="button button-light" onClick={closeForm}>
                Cancel
              </button>

              <button type="submit" className="button button-primary" disabled={saving}>
                {editing ? <Pencil size={17} /> : <UserPlus size={17} />}
                {saving ? "Saving..." : editing ? "Save changes" : "Create account"}
              </button>
            </div>

          </form>
        </section>
      )}

      {/* List */}
      <section className="panel">

        <div className="panel-heading">
          <div>
            <h2>Staff accounts</h2>
            <p>Everyone except administrators. Deactivated people cannot sign in.</p>
          </div>

          {!showForm && (
            <button className="button button-primary" onClick={openCreate}>
              <UserPlus size={17} /> Add staff
            </button>
          )}
        </div>

        <div className="table-tools">
          <div className="search-box">
            <Search size={17} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, username, email or specialty..."
              aria-label="Search staff"
            />
          </div>

          <div className="select-wrap">
            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} aria-label="Filter by role">
              <option value="">All roles</option>
              {Object.entries(ROLE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <ChevronDown size={15} />
          </div>
        </div>

        {error && <div className="empty-table" role="alert">{error}</div>}
        {loading && !error && <div className="empty-table">Loading staff from the database...</div>}
        {!loading && !error && staff.length === 0 && (
          <div className="empty-table">No staff accounts match. Use "Add staff" to create one.</div>
        )}

        {!loading && !error && staff.length > 0 && (
          <div className="table-scroll">
            <table className="patient-table">
              <thead>
                <tr>
                  <th>Staff member</th>
                  <th>Role</th>
                  <th>Contact</th>
                  <th>Age / gender</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {staff.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="table-patient">
                        <div className="mini-avatar">{(p.first_name?.[0] ?? "") + (p.last_name?.[0] ?? "")}</div>
                        <div>
                          <strong>{p.name}</strong>
                          <small>@{p.username}</small>
                        </div>
                      </div>
                    </td>

                    <td>
                      {ROLE_LABELS[p.role] ?? p.role}

                      {(p.department_id || p.occupation || p.specialization) && (
                        <>
                          <br />
                          <small className="muted">
                            {[departmentName(p.department_id), p.occupation, p.specialization].filter(Boolean).join(" · ")}
                          </small>
                        </>
                      )}
                    </td>

                    <td>
                      {p.email}
                      <br />
                      <small className="muted">{p.phone}</small>
                    </td>

                    <td>{p.age ?? "—"} / {p.gender ? p.gender[0].toUpperCase() + p.gender.slice(1) : "—"}</td>

                    <td>
                      <span className={`status ${p.is_active ? "status-active" : "status-deactivated"}`}>
                        {p.is_active ? "Active" : "Deactivated"}
                      </span>
                    </td>

                    <td>
                      <div className="row-actions">
                        <button className="button button-small" onClick={() => openEdit(p)}>
                          <Pencil size={13} /> Edit
                        </button>

                        <button className="button button-small" onClick={() => toggleStatus(p)}>
                          {p.is_active ? "Deactivate" : "Activate"}
                        </button>

                        <button className="button button-small is-danger" onClick={() => setDeleting(p)}>
                          <Trash2 size={13} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </section>

      {/* "Are you sure?" before deleting */}
      {deleting && (
        <ConfirmDialog
          icon={Trash2}
          title="Delete this account?"
          message={`${deleting.name} will be removed and signed out at once. The work they already recorded is kept.`}
          confirmLabel="Yes, delete"
          busyLabel="Deleting..."
          busy={deleteBusy}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
}
