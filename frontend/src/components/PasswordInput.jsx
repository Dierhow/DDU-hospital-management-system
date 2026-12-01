import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

// Password box with a show / hide eye. Used inside <FormField>.
export default function PasswordInput({ value, onChange, autoComplete = "new-password" }) {
  const [visible, setVisible] = useState(false);

  return (
    <span className="password-input">
      <input
        type={visible ? "text" : "password"}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        required
      />

      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
      >
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </span>
  );
}
