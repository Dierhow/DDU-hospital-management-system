// One labelled input with an icon and an error message.
export default function TextField({
  label,
  name,
  value,
  onChange,
  icon: Icon,
  error,
  optional = false,
  disabled = false,
  type = "text",
  placeholder,
  autoComplete,
}) {
  return (
    <div className="auth-field">
      <label htmlFor={name}>
        {label}
        {optional && <span className="auth-optional"> (optional)</span>}
      </label>

      <div className={`auth-input ${error ? "has-error" : ""}`}>
        {Icon && <Icon size={17} />}

        <input
          id={name}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
        />
      </div>

      {error && <p className="auth-error">{error}</p>}
    </div>
  );
}
