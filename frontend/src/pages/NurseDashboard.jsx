import { useEffect, useState } from "react";
import { Activity, AlertTriangle, Check, Clock, Stethoscope } from "lucide-react";

import StatCard from "../components/StatCard";
import { nurseApi } from "../services/nurseApi";
import {
  PRIORITY_CLASS,
  PRIORITY_LABEL,
  timeOf,
  visitName,
  waitingMinutes,
} from "../data/visitStatus";

export default function NurseDashboard({ firstName, refreshKey, onNavigate, onStartTriage }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  // Load the numbers (and again every 20 seconds)
  useEffect(() => {
    let cancelled = false;

    nurseApi
      .summary()
      .then((result) => { if (!cancelled) { setData(result); setError(""); } })
      .catch((e) => { if (!cancelled) setError(e.message); });

    return () => { cancelled = true; };
  }, [refreshKey, reload]);

  useEffect(() => {
    const timer = setInterval(() => setReload((k) => k + 1), 20000);
    return () => clearInterval(timer);
  }, []);

  if (error && !data) {
    return (
      <div className="notice" role="alert">
        <AlertTriangle size={18} />
        <span>{error}</span>
        <button className="icon-button" onClick={() => setReload((k) => k + 1)}>Retry</button>
      </div>
    );
  }

  if (!data) {
    return <div className="notice" role="status">Loading the nursing station from the hospital database...</div>;
  }

  const { stats } = data;

  return (
    <>
      {/* Emergency warning */}
      {stats.emergencies_waiting > 0 && (
        <div className="nurse-alert" role="alert">
          <b>{stats.emergencies_waiting} emergency patient{stats.emergencies_waiting > 1 ? "s" : ""} in the queue.</b>{" "}
          Make sure a doctor knows.
        </div>
      )}

      {/* Welcome banner */}
      <div className="welcome-panel">
        <div>
          <span className="welcome-label">NURSING STATION</span>
          <h2>Good day, {firstName} 👋</h2>
          <p>Triage every arriving patient and keep watch on everyone in the queue.</p>
        </div>

        <div className="welcome-icon">
          <Stethoscope size={40} />
        </div>
      </div>

      {/* Numbers */}
      <div className="stats-grid">
        <StatCard icon={Clock}         tone="orange" label="Waiting for triage"  value={stats.waiting_triage}      note="Oldest arrival first" />
        <StatCard icon={Check}         tone="green"  label="Triaged by me today" value={stats.my_triage_today}     note="Assessments saved" />
        <StatCard icon={AlertTriangle} tone="purple" label="Emergencies waiting" value={stats.emergencies_waiting} note="In the OPD queue" />
        <StatCard icon={Activity}      tone="blue"   label="Escalations today"   value={stats.escalations_today}   note="Raised to emergency" />
      </div>

      <div className="content-grid">

        {/* Next to triage */}
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Next to triage</h2>
              <p>Everyone must be assessed before the OPD queue.</p>
            </div>

            <button className="text-button" onClick={() => onNavigate("Triage")}>Open triage →</button>
          </div>

          {data.waiting.length === 0 ? (
            <div className="empty-table">No one is waiting for triage.</div>
          ) : (
            <div className="table-scroll">
              <table className="patient-table">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Complaint</th>
                    <th>Waiting</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {data.waiting.map((v) => (
                    <tr key={v.id}>
                      <td>
                        <strong>{visitName(v)}</strong>
                        <br />
                        <small className="muted">{v.patient?.card_number} · arrived {timeOf(v.arrived_at)}</small>
                      </td>

                      <td>{v.complaint}</td>

                      <td>
                        <span className={`nurse-wait ${waitingMinutes(v.arrived_at) > 20 ? "is-late" : ""}`}>
                          {waitingMinutes(v.arrived_at)} min
                        </span>
                      </td>

                      <td>
                        <button className="button button-small" onClick={() => onStartTriage(v)}>Start triage</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* OPD queue */}
        <section className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h2>OPD queue</h2>
              <p>Highest priority first.</p>
            </div>

            <button className="text-button" onClick={() => onNavigate("Patients in care")}>All →</button>
          </div>

          {data.queue.length === 0 ? (
            <div className="empty-table">The OPD queue is empty.</div>
          ) : (
            <div className="nurse-list">
              {data.queue.map((v) => (
                <div className="nurse-row" key={v.id}>
                  <div>
                    <strong>{visitName(v)}</strong>
                    <small>{v.complaint}</small>
                  </div>

                  <span className={`priority ${PRIORITY_CLASS[v.priority]}`}>{PRIORITY_LABEL[v.priority]}</span>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </>
  );
}
