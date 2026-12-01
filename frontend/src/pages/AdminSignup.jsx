import "../styles/auth.css";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  AtSign,
  CheckCircle2,
  Eye,
  EyeOff,
  HeartPulse,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Phone,
  ShieldCheck,
  UserPlus,
} from "lucide-react";

import CareCarousel from "../components/CareCarousel";
import { useAuth } from "../auth/useAuth";
import { authService } from "../services/authService";

const EMPTY_FORM = {
  first_name: "",
  middle_name: "",
  last_name: "",
  email: "",
  username: "",
  phone: "",
  password: "",
  password_confirmation: "",
};

/* ---------- Small field components (same look as the login page) ---------- */

function Field({ label, name, icon: Icon, error, optional = false, ...inputProps }) {
  return (
    <div className="login-field">
      <label className="login-label" htmlFor={name}>
        {label}
        {optional && <span className="login-optional"> (optional)</span>}
      </label>

      <div className={`login-input-wrap${error ? " has-error" : ""}`}>
        {Icon && <Icon className="login-input-icon" aria-hidden="true" size={17} />}
        <input id={name} name={name} aria-invalid={Boolean(error)} {...inputProps} />
      </div>

      {error && <p className="login-field-error" role="alert">{error}</p>}
    </div>
  );
}

function PasswordField({ label, name, error, ...inputProps }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="login-field">
      <label className="login-label" htmlFor={name}>{label}</label>

      <div className={`login-input-wrap${error ? " has-error" : ""}`}>
        <LockKeyhole className="login-input-icon" aria-hidden="true" size={17} />

        <input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          aria-invalid={Boolean(error)}
          {...inputProps}
        />

        <button
          className="login-password-toggle"
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
        >
          {visible ? <EyeOff aria-hidden="true" size={17} /> : <Eye aria-hidden="true" size={17} />}
        </button>
      </div>

      {error && <p className="login-field-error" role="alert">{error}</p>}
    </div>
  );
}

/* ---------- Page ---------- */

export default function AdminSignup() {
  const { user } = useAuth();

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [created, setCreated] = useState(false);
  const [open, setOpen] = useState(null);   // null = checking, true/false = known

  // Signed-in users do not need this page.
  useEffect(() => {
    if (user) window.location.replace("/");
  }, [user]);

  // Ask the server if admin sign-up is still open.
  useEffect(() => {
    authService
      .registrationOpen()
      .then(setOpen)
      .catch((error) => {
        setOpen(true);                  // the server decides again on submit
        setFormError(error.message);
      });
  }, []);

  if (user) return null;

  // Returns an onChange handler for one field.
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  function validate() {
    const found = {};

    if (form.first_name.trim().length < 2) found.first_name = "Enter your first name.";
    if (form.last_name.trim().length < 2) found.last_name = "Enter your last name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) found.email = "Enter a valid email address.";
    if (!/^[a-zA-Z0-9_.]{3,50}$/.test(form.username)) found.username = "3–50 letters, numbers, dots or underscores.";
    if (!/^\+?[0-9\s-]{9,15}$/.test(form.phone)) found.phone = "Enter a valid phone number.";
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      found.password = "Use 8+ characters with letters and numbers.";
    }
    if (form.password_confirmation !== form.password) found.password_confirmation = "Passwords do not match.";

    return found;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    setIsSubmitting(true);
    try {
      await authService.registerAdmin(form);
      setCreated(true);
    } catch (error) {
      setErrors(error.fields ?? {});     // errors from Laravel (e.g. email already used)
      setFormError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  /* ----- What the left panel shows ----- */
  let content;

  if (created || open === false) {
    // Account created, or sign-up closed
    const Icon = created ? CheckCircle2 : ShieldCheck;

    content = (
      <div className="login-panel-content">
        <div className="login-state">
          <Icon size={36} />
          <h1>{created ? "Account created" : "Sign-up is closed"}</h1>
          <p>
            {created
              ? "Your administrator account is ready. Sign in with your username and password."
              : "An administrator is already registered. Staff accounts are created by the administrator."}
          </p>
          <a className="login-submit login-submit-link" href="/login">Go to sign in</a>
        </div>
      </div>
    );
  } else {
    content = (
      <div className="login-panel-content is-wide">

        <div className="login-heading">
          <p className="login-eyebrow">ADMINISTRATOR</p>
          <h1>Create your account</h1>
          <p>Register the hospital administrator. Other staff accounts are created by the administrator.</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit} noValidate>

          {/* Names */}
          <div className="login-grid-3">
            <Field label="First name" name="first_name" value={form.first_name} onChange={set("first_name")} error={errors.first_name} autoComplete="given-name" />
            <Field label="Middle name" name="middle_name" value={form.middle_name} onChange={set("middle_name")} error={errors.middle_name} optional />
            <Field label="Last name" name="last_name" value={form.last_name} onChange={set("last_name")} error={errors.last_name} autoComplete="family-name" />
          </div>

          {/* Email */}
          <Field label="Email address" name="email" type="email" icon={Mail} value={form.email} onChange={set("email")} error={errors.email} placeholder="Eg. johndoe@gmail.com" autoComplete="email" />

          {/* Username + phone */}
          <div className="login-grid-2">
            <Field label="Username" name="username" icon={AtSign} value={form.username} onChange={set("username")} error={errors.username} placeholder="Eg. abdi.hassen" autoComplete="username" maxLength={50} />
            <Field label="Phone" name="phone" type="tel" icon={Phone} value={form.phone} onChange={set("phone")} error={errors.phone} placeholder="Eg. 0911 22 33 44" autoComplete="tel" />
          </div>

          {/* Role (locked) */}
          <div className="login-field">
            <label className="login-label">Role</label>
            <div className="login-input-wrap is-locked">
              <ShieldCheck className="login-input-icon" aria-hidden="true" size={17} />
              <input value="Administrator" disabled readOnly />
            </div>
          </div>

          {/* Passwords */}
          <div className="login-grid-2">
            <PasswordField label="Password" name="password" value={form.password} onChange={set("password")} error={errors.password} placeholder="At least 8 characters" autoComplete="new-password" />
            <PasswordField label="Confirm password" name="password_confirmation" value={form.password_confirmation} onChange={set("password_confirmation")} error={errors.password_confirmation} placeholder="Repeat the password" autoComplete="new-password" />
          </div>

          {/* Server message */}
          {formError && (
            <div className="login-error" role="alert">
              <AlertCircle aria-hidden="true" size={17} />
              <p>{formError}</p>
            </div>
          )}

          {/* Submit */}
          <button className="login-submit" type="submit" disabled={isSubmitting || open === null} aria-busy={isSubmitting}>
            {isSubmitting
              ? <LoaderCircle className="login-spinner" aria-hidden="true" size={18} />
              : <UserPlus aria-hidden="true" size={18} />}
            <span>{isSubmitting ? "Creating account..." : "Create account"}</span>
          </button>

        </form>

        <p className="login-account-link">
          Already have an account? <a href="/login">Sign in</a>
        </p>

      </div>
    );
  }

  return (
    <main className="login-page">
      <div className="login-shell">

        <section className="login-panel" aria-label="DDU Hospital administrator sign up">

          {/* Brand */}
          <a className="login-brand" href="/login" aria-label="DDU Hospital home">
            <span className="login-brand-mark">
              <img src="/ddu-logo.png" alt="" />
            </span>

            <span className="login-brand-copy">
              <span className="login-brand-name">DDU <strong>HOSPITAL</strong></span>
              <span className="login-brand-subtitle">CARE MANAGEMENT SYSTEM</span>
            </span>
          </a>

          {content}

          <footer className="login-panel-footer">
            <span className="login-footer-pulse" aria-hidden="true"><HeartPulse size={14} /></span>
            <span>Secure access for the DDU Hospital care team</span>
          </footer>

        </section>

        <CareCarousel />

      </div>
    </main>
  );
}
