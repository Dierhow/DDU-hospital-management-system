import { X } from "lucide-react";

export default function PageHeading({ title, subtitle, onClose, eyebrow }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>

      {onClose && (
        <button className="button button-light" onClick={onClose}>
          <X size={16} /> Close
        </button>
      )}
    </div>
  );
}
