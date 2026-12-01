import { useState } from "react";
import { AlertTriangle, KeyRound, Save, UserRound, X } from "lucide-react";

import FormField from "./FormField";
import PasswordInput from "./PasswordInput";
import { profileApi } from "../services/profileApi";

const EMPTY_PASSWORDS = { current_password: "", password: "", password_confirmation: "" };

// Works for every role. Pass the role name to show: roleLabel="Receptionist"
export default function ProfileSettings({ profile, roleLabel, onProfileSaved }) {
  const [details, setDetails] = useState({
    first_name: profile.first_name ?? "",
    middle_name: profile.middle_name ?? "",
    last_name: profile.last_name ?? "",
    phone: profile.phone ?? "",
    email: profile.email ?? "",
  });
  const [detailErrors, setDetailErrors] = useState({});
  const [savingDetails, setSavingDetails] = useState(false);

  const [passwords, setPasswords] = useState(EMPTY_PASSWORDS);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  const [message, setMessage] = useState("");

  const setDetail = (field) => (e) => setDetails({ ...details, [field]: e.target.value });
  const setPassword = (field) => (e) => setPasswords({ ...passwords, [field]: e.target.value });

  async function saveDetails(event) {
    event.preventDefault();
    setMessage("");
    setDetailErrors({});
    setSavingDetails(true);

    try {
      const { user } = await profileApi.updateProfile(details);
      onProfileSaved(user);                       // updates the name in the header
      setMessage("Your profile was saved.");
    } catch (e) {
      setDetailErrors(e.fields ?? {});
      setMessage(e.message);
    } finally {
      setSavingDetails(false);
    }
  }

  async function savePassword(event) {
    event.preventDefault();
    setMessage("");
    setPasswordErrors({});

    if (passwords.password_confirmation !== passwords.password) {
      setPasswordErrors({ password_confirmation: "Passwords do not match." });
      return;
    }

    setSavingPassword(true);
    try {
      await profileApi.changePassword(passwords);
      setPasswords(EMPTY_PASSWORDS);
      setMessage("Password changed. Other devices were signed out.");
    } catch (e) {
      setPasswordErrors(e.fields ?? {});
      setMessage(e.message);
    } finally {
      setSavingPassword(false);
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

      {/* Profile */}
      <section className="panel consultation-panel admin-form-panel">
        <form className="consultation-form admin-form" onSubmit={saveDetails} noValidate>

          <div className="form-heading">
            <UserRound size={19} />
            <h2>My profile</h2>
          </div>

          <div className="form-grid-3">
            <FormField label="First name" error={detailErrors.first_name}>
              <input value={details.first_name} onChange={setDetail("first_name")} required />
            </FormField>

            <FormField label="Middle name" optional error={detailErrors.middle_name}>
              <input value={details.middle_name} onChange={setDetail("middle_name")} />
            </FormField>

            <FormField label="Last name" error={detailErrors.last_name}>
              <input value={details.last_name} onChange={setDetail("last_name")} required />
            </FormField>
          </div>

          <div className="form-grid">
            <FormField label="Email address" error={detailErrors.email}>
              <input type="email" value={details.email} onChange={setDetail("email")} required />
            </FormField>

            <FormField label="Phone" error={detailErrors.phone}>
              <input type="tel" value={details.phone} onChange={setDetail("phone")} required />
            </FormField>
          </div>

          <div className="form-grid">
            <label>
              <span>Username</span>
              <input value={profile.username ?? ""} disabled readOnly />
            </label>

            <label>
              <span>Role</span>
              <input value={roleLabel} disabled readOnly />
            </label>
          </div>

          <div className="form-footer">
            <span className="form-hint">Username and role cannot be changed here.</span>

            <button type="submit" className="button button-primary" disabled={savingDetails}>
              <Save size={17} /> {savingDetails ? "Saving..." : "Save profile"}
            </button>
          </div>

        </form>
      </section>

      {/* Password */}
      <section className="panel consultation-panel admin-form-panel">
        <form className="consultation-form admin-form" onSubmit={savePassword} noValidate>

          <div className="form-heading">
            <KeyRound size={19} />
            <h2>Change password</h2>
          </div>

          <FormField label="Current password" error={passwordErrors.current_password}>
            <PasswordInput value={passwords.current_password} onChange={setPassword("current_password")} autoComplete="current-password" />
          </FormField>

          <div className="form-grid">
            <FormField label="New password" error={passwordErrors.password}>
              <PasswordInput value={passwords.password} onChange={setPassword("password")} />
            </FormField>

            <FormField label="Confirm new password" error={passwordErrors.password_confirmation}>
              <PasswordInput value={passwords.password_confirmation} onChange={setPassword("password_confirmation")} />
            </FormField>
          </div>

          <div className="form-footer">
            <span className="form-hint">8+ characters with letters and numbers</span>

            <button type="submit" className="button button-primary" disabled={savingPassword}>
              <KeyRound size={17} /> {savingPassword ? "Changing..." : "Change password"}
            </button>
          </div>

        </form>
      </section>
    </>
  );
}
