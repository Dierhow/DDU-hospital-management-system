import { Activity, AlertTriangle, Check, ClipboardList, Clock, FlaskConical, Stethoscope, Users } from "lucide-react";
import StatCard from "../components/StatCard";
import Reminder from "../components/Reminder";
import PatientTable from "../components/PatientTable";

export default function Dashboard({ patients, counts, onConsult, onViewAll }) {
  const activePatients = patients.filter((p) => p.status !== "Completed").slice(0, 4);

  return (
    <>
      {/* Welcome banner */}
      <div className="welcome-panel">
        <div>
          <span className="welcome-label">YOUR DAILY OVERVIEW</span>
          <h2>Good day, Doctor 👋</h2>
          <p>Review your patient queue and prioritize urgent clinical needs.</p>
        </div>

        <div className="welcome-icon">
          <Stethoscope size={40} />
        </div>
      </div>

      {/* Statistics */}
      <div className="stats-grid">
        <StatCard icon={Users}         tone="blue"   label="Waiting patients"  value={counts.waiting}    note="Awaiting consultation" />
        <StatCard icon={Activity}      tone="purple" label="In consultation"   value={counts.consulting} note="Active encounters" />
        <StatCard icon={Check}         tone="green"  label="Completed today"   value={counts.completed}  note="Demo records" />
        <StatCard icon={AlertTriangle} tone="orange" label="Priority cases"    value={counts.urgent}     note="Urgent or emergency" />
      </div>

      <div className="content-grid">

        {/* Queue preview */}
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>OPD patient queue</h2>
              <p>Review triage priority and patient status.</p>
            </div>

            <button className="text-button" onClick={onViewAll}>View all →</button>
          </div>

          <PatientTable patients={activePatients} onConsult={onConsult} />
        </section>

        {/* Reminders */}
        <section className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h2>Clinical reminders</h2>
              <p>Items requiring attention.</p>
            </div>
          </div>

          <Reminder icon={AlertTriangle} tone="red"   title="Emergency assessment"   text="Emergency cases need immediate clinical escalation." />
          <Reminder icon={FlaskConical}  tone="blue"  title="Laboratory follow-up"   text="Review verified results and follow up pending tests." />
          <Reminder icon={ClipboardList} tone="green" title="Clinical documentation" text="Record diagnosis, treatment, and follow-up plans." />

          <div className="safety-note">
            <Clock size={16} /> Demo data only — not live medical records.
          </div>
        </section>

      </div>
    </>
  );
}
