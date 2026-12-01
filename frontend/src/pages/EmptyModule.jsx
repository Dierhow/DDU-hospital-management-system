import { ClipboardList } from "lucide-react";

export default function EmptyModule({ title, onReturn }) {
  return (
    <section className="panel empty-module">

      <div className="empty-icon">
        <ClipboardList size={28} />
      </div>

      <h3>{title} module</h3>

      <p>
        This module needs its own Laravel API, validation, permissions, and
        database records before it can be used with real patient information.
      </p>

      <button className="button button-primary" onClick={onReturn}>
        Return to dashboard
      </button>

    </section>
  );
}
