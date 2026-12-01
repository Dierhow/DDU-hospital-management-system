import { X } from "lucide-react";

export default function LabReport({ result, onClose }) {
  return (
    <section className="panel report-panel">

      <div className="report-heading">
        <div>
          <span className="eyebrow">LABORATORY REPORT</span>
          <h2>{result.test}</h2>
          <p>Report for {result.patient}</p>
        </div>

        <button className="button button-light" onClick={onClose}>
          <X size={16} /> Close report
        </button>
      </div>

      <div className="report-details">
        <div><span>Patient</span><strong>{result.patient}</strong></div>
        <div><span>Patient number</span><strong>{result.number}</strong></div>
        <div><span>Test date</span><strong>{result.date}</strong></div>
        <div><span>Result status</span><strong>{result.status}</strong></div>
        <div><span>Reported result</span><strong>{result.result} {result.units}</strong></div>
        <div><span>Reference range</span><strong>{result.reference}</strong></div>
      </div>

      <div className="report-notes">
        <strong>Laboratory notes</strong>
        <p>{result.notes}</p>
      </div>

      <div className="report-disclaimer">
        Sample report for interface demonstration, not a verified clinical record.
      </div>

    </section>
  );
}
