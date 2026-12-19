import { useEffect, useState } from "react";
import { AlertTriangle, Check, FlaskConical, Stethoscope, Users } from "lucide-react";

import "../styles/doctor-workspace.css";

import StatCard from "../components/StatCard";
import { doctorApi } from "../services/doctorApi";
import { labPatientName } from "../data/labStatus";
import {
  PRIORITY_CLASS,
  PRIORITY_LABEL,
  timeOf,
  visitName,
  waitingMinutes,
} from "../data/visitStatus";

// The doctor's dashboard. All numbers come from the hospital database.
export default function Dashboard({
  firstName,
  refreshKey,
  onNavigate,
  onOpenConsultation,
  onCall,
  onOpenLab,
}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;

    doctorApi
      .summary()
      .then((result) => { if (!cancelled) { setData(result); setError(""); } })
      .catch((e) => { if (!cancelled) setError(e.message); });

    return () => { cancelled = true; };
  }, [refreshKey, reload]);

  // Refresh every 20 seconds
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
    return <div className="notice" role="status">Loading your dashboard from the hospital database...</div>;
  }

  const { stats, department } = data;

  return (
    <>
      {/* Warnings */}
      {!department && (
        <div className="doc-alert" role="alert">
          <b>Your account has no department.</b> You only see emergencies. Ask the administrator to assign your department.
        </div>
      )}

      {stats.emergencies > 0 && (
        <div className="doc-alert" role="alert">
          <b>{stats.emergencies} emergency patient{stats.emergencies > 1 ? "s" : ""} waiting.</b>{" "}
          <button className="text-button" onClick={() => onNavigate("Patient Queue")}>Open the queue →</button>
        </div>
      )}

      {/* Welcome banner */}
      <div className="welcome-panel">
        <div>
          <span className="welcome-label">YOUR DAILY OVERVIEW</span>
          <h2>Good day, Dr. {firstName} 👋</h2>
          <p>Your patients, your lab results and every emergency in one place.</p>
          {department && <span className="dept-chip">Department: {department.name}</span>}
        </div>

        <div className="welcome-icon">
          <Stethoscope size={40} />
        </div>
      </div>

      {/* Numbers */}
      <div className="stats-grid">
        <StatCard icon={Users}         tone="blue"   label="Waiting patients"   value={stats.waiting}       note="Your department and emergencies" />
        <StatCard icon={AlertTriangle} tone="orange" label="Emergencies"        value={stats.emergencies}   note="Every doctor is alerted" />
        <StatCard icon={Check}         tone="green"  label="Seen today"         value={stats.seen_today}    note="Completed consultations" />
        <StatCard icon={FlaskConical}  tone="purple" label="Results to review"  value={stats.lab_to_review} note="From your lab requests" />
      </div>

      {/* Patients with the doctor now */}
      {data.active.length > 0 && (
        <section className="panel" style={{ marginBottom: 20 }}>
          <div className="panel-heading">
            <div>
              <h2>With you now</h2>
              <p>Open a consultation to continue.</p>
            </div>
          </div>

          <div className="table-scroll">
            <table className="patient-table">
              <tbody>
                {data.active.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.patient?.name ?? c.visit?.emergency_name ?? "Unknown patient"}</strong>
                      <br />
                      <small className="muted">{c.patient?.card_number} · {c.visit?.complaint}</small>
                    </td>

                    <td>
                      <span className={`status ${c.status === "in_progress" ? "status-in-consultation" : "status-waiting"}`}>
                        {c.status === "in_progress" ? "In consultation" : "Waiting for lab results"}
                      </span>
                    </td>

                    <td>
                      <button className="button button-small" onClick={() => onOpenConsultation(c.id)}>Open</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="content-grid">

        {/* Next in the queue */}
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Next in the queue</h2>
              <p>Emergency first, then urgent, then routine.</p>
            </div>

            <button className="text-button" onClick={() => onNavigate("Patient Queue")}>View all →</button>
          </div>

          {data.queue.length === 0 ? (
            <div className="empty-table">No patients are waiting.</div>
          ) : (
            <div className="table-scroll">
              <table className="patient-table">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Priority</th>
                    <th>Waiting</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {data.queue.map((v) => (
                    <tr key={v.id} className={v.priority === "emergency" ? "emergency-row" : ""}>
                      <td>
                        <strong>{visitName(v)}</strong>
                        <br />
                        <small className="muted">{v.complaint} · arrived {timeOf(v.arrived_at)}</small>
                      </td>

                      <td>
                        <span className={`priority ${PRIORITY_CLASS[v.priority]}`}>{PRIORITY_LABEL[v.priority]}</span>
                      </td>

                      <td>{waitingMinutes(v.arrived_at)} min</td>

                      <td>
                        <button className="button button-small" onClick={() => onCall(v)}>Call patient</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Lab results */}
        <section className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h2>Lab results to review</h2>
              <p>Tests you ordered.</p>
            </div>

            <button className="text-button" onClick={() => onNavigate("Lab Results")}>All →</button>
          </div>

          {data.labs.length === 0 ? (
            <div className="empty-table">No new results.</div>
          ) : (
            <div className="doc-lab-list">
              {data.labs.map((lab) => (
                <div className="appointment-row" key={lab.id}>
                  <div>
                    <strong>{labPatientName(lab)}</strong>
                    <small>
                      {lab.lab_test?.name}
                      {lab.is_critical ? " · CRITICAL" : lab.is_abnormal ? " · Abnormal" : ""}
                    </small>
                  </div>

                  <button className="button button-small" onClick={() => onOpenLab(lab)}>View</button>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </>
  );
}
