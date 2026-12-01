import "../styles/reception.css";

export default function FormField({ label, error, optional = false, children }) {
  return (
    <label>
      <span>
        {label}
        {optional ? <span className="optional"> (optional)</span> : <span className="required"> *</span>}
      </span>

      {children}

      {error && <small className="field-error">{error}</small>}
    </label>
  );
}
