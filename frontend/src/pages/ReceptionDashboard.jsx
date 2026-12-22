import { useEffect, useState } from "react";
import { AlertTriangle, CalendarDays, ClipboardList, Clock, Stethoscope, Users } from "lucide-react";

import StatCard from "../components/StatCard";
import { receptionApi } from "../services/receptionApi";
import { timeOf, visitName, waitingMinutes } from "../data/visitStatus";

export default function ReceptionDashboard({ firstName, refreshKey, onNavigate, onMessage }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [arrivingId, setArrivingId] = useState(null);

  // Load the numbers (and again after an emergency, a new arrival, or every 30 seconds)
  useEffect(() => {
    let cancelled = false;

    receptionApi
      .summary()
      .then((result) => { if (!cancelled) { setData(result); setError(""); } })
      .catch((e) => { if (!cancelled) setError(e.message); });

    return () => { cancelled = true; };
  }, [refreshKey, reload]);

  useEffect(() => {
    const timer = setInterval(() => setReload((k) => k + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  async function markArrived(appointment) {
    setArrivingId(appointment.id);
    try {
      const result = await receptionApi.markArrived(appointment.id);
      onMessage(result.message);
      setReload((k) => k + 1);
    } catch (e) {
      onMessage(e.message);
    } finally {
      setArrivingId(null);
    }
  }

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
    return <div className="notice" role="status">Loading the front desk from the hospital database...</div>;
  }

  const { stats } = data;

  return (
    <>
      {/* Welcome banner */}
      <div className="welcome-panel">
        <div>
          <span className="welcome-label">FRONT DESK</span>
          <h2>Good day, {firstName} 👋</h2>
          <p>Register patients and record arrivals. Assigned doctor appointments go directly to their queue; other patients go to triage.</p>
        </div>

        <div className="welcome-icon">
          <Stethoscope size={40} />
        </div>
      </div>

      {/* Numbers */}
      <div className="stats-grid">
        <StatCard icon={Users}        tone="blue"   label="Registered today"    value={stats.registered_today}   note="New patients" />
        <StatCard icon={ClipboardList} tone="purple" label="Arrivals today"      value={stats.arrivals_today}     note={`${stats.emergencies_today} emergency`} />
        <StatCard icon={Clock}        tone="orange" label="Waiting for triage"  value={stats.waiting_triage}     note="Nurse will see them" />
        <StatCard icon={CalendarDays} tone="green"  label="Appointments today"  value={stats.appointments_today} note="Still to arrive" />
      </div>

      <div className="content-grid">

        {/* Waiting for triage */}
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Waiting for triage</h2>
              <p>Oldest arrival first.</p>
            </div>

            <button className="text-button" onClick={() => onNavigate("Arrivals")}>All arrivals →</button>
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
                    <th>Arrived</th>
                    <th>Waiting</th>
                  </tr>
                </thead>

                <tbody>
                  {data.waiting.map((v) => (
                    <tr key={v.id}>
                      <td>
                        <strong>{visitName(v)}</strong>
                        <br />
                        <small className="muted">{v.patient?.card_number}</small>
                      </td>
                      <td>{v.complaint}</td>
                      <td>{timeOf(v.arrived_at)}</td>
                      <td>
                        <span className={`wait-badge ${waitingMinutes(v.arrived_at) > 20 ? "is-late" : ""}`}>
                          {waitingMinutes(v.arrived_at)} min
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Today's appointments */}
        <section className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h2>Appointments today</h2>
              <p>Record arrivals and route assigned appointments to their doctor.</p>
            </div>

            <button className="text-button" onClick={() => onNavigate("Appointments")}>All →</button>
          </div>

          {data.appointments.length === 0 ? (
            <div className="empty-table">No appointments waiting today.</div>
          ) : (
            <div className="appointment-list">
              {data.appointments.map((a) => (
                <div className="appointment-row" key={a.id}>
                  <div>
                    <strong>{a.patient?.name}</strong>
                    <small>{timeOf(a.scheduled_at)}{a.doctor ? ` · Dr. ${a.doctor.name}` : ""}</small>
                  </div>

                  {a.status === "scheduled" ? (
                    <button
                      className="button button-small"
                      onClick={() => markArrived(a)}
                      disabled={arrivingId === a.id}
                    >
                      {arrivingId === a.id ? "Marking..." : "Mark arrived"}
                    </button>
                  ) : (
                    <span className="muted">
                      {a.doctor ? `Sent to Dr. ${a.doctor.name}` : "Arrived · waiting for triage"}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </>
  );
}
