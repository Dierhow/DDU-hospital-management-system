import { Check, Stethoscope, UserRound } from "lucide-react";

export default function Consultation({ patient, onSubmit, onCancel }) {
  return (
    <section className="panel consultation-panel">

      {/* Patient banner */}
      <div className="patient-banner">
        <div className="patient-large-avatar">
          <UserRound size={27} />
        </div>

        <div className="patient-banner-info">
          <h2>{patient.name}</h2>
          <p>{patient.number} · {patient.age} years · {patient.gender}</p>
        </div>

        <span className="status status-in-consultation">In Consultation</span>
      </div>

      {/* Summary */}
      <div className="clinical-summary">
        <div><span>Reported symptoms</span><strong>{patient.symptoms}</strong></div>
        <div><span>OPD time</span><strong>{patient.time}</strong></div>
        <div><span>Priority</span><strong>{patient.priority}</strong></div>
      </div>

      {/* Form */}
      <form className="consultation-form" onSubmit={onSubmit}>

        <div className="form-heading">
          <Stethoscope size={19} />
          <h2>Clinical notes</h2>
        </div>

        <label>
          Diagnosis <span className="required">*</span>
          <input name="diagnosis" placeholder="Enter clinical diagnosis" required />
        </label>

        <label>
          Treatment and care plan
          <textarea name="treatment" rows="3" placeholder="Treatment, advice, and nursing instructions" />
        </label>

        <div className="form-grid">
          <label>
            Prescription
            <textarea name="prescription" rows="3" placeholder="Medicine, dose, route, frequency, duration" />
          </label>

          <label>
            Laboratory request
            <textarea name="labRequest" rows="3" placeholder="Test requested and clinical reason" />
          </label>
        </div>

        <label>
          Follow-up and additional notes
          <textarea name="notes" rows="2" placeholder="Follow-up date, referrals, or additional notes" />
        </label>

        <div className="form-footer">
          <span className="form-hint">Required fields are marked with *</span>

          <button type="button" className="button button-light" onClick={onCancel}>
            Cancel
          </button>

          <button type="submit" className="button button-primary">
            <Check size={17} /> Complete consultation
          </button>
        </div>

      </form>
    </section>
  );
}
