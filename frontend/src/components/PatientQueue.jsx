import { useEffect, useState } from "react";
import { Stethoscope } from "lucide-react";

import "../styles/doctor-workspace.css";

import { doctorApi } from "../services/doctorApi";
import { vitalsSummary } from "../utils/triage";
import {
  PRIORITY_CLASS,
  PRIORITY_LABEL,
  timeOf,
  visitName,
  waitingMinutes,
} from "../data/visitStatus";

// Patients waiting for this doctor: their department plus every emergency.
export default function PatientQueue({ onMessage, onOpenConsultation }) {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    doctorApi
      .queue()
      .then((data) => { if (!cancelled) { setQueue(data); setError(""); } })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [reload]);

  // Refresh every 15 seconds so new emergencies appear
  useEffect(() => {
    const timer = setInterval(() => setReload((k) => k + 1), 15000);
    return () => clearInterval(timer);
  }, []);

  async function call(visit) {
    setBusyId(visit.id);

    try {
      const result = await doctorApi.callPatient(visit.id);
      onMessage(result.message);
      onOpenConsultation(result.consultation_id);   // goes straight to the consultation
    } catch (e) {
      onMessage(e.message);                         // for example: another doctor took the patient
      setReload((k) => k + 1);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="panel">

      <div className="panel-heading">
        <div>
          <h2>Patient queue</h2>
          <p>Emergency first, then urgent, then routine. Emergencies from every department are shown.</p>
        </div>
      </div>

      {error && <div className="empty-table" role="alert">{error}</div>}
      {loading && !error && <div className="empty-table">Loading the queue...</div>}
      {!loading && !error && queue.length === 0 && <div className="empty-table">No patients are waiting.</div>}

      {!loading && !error && queue.length > 0 && (
        <div className="table-scroll">
          <table className="patient-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Priority</th>
                <th>Complaint and vital signs</th>
                <th>Waiting</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {queue.map((v) => (
                <tr key={v.id} className={v.priority === "emergency" ? "emergency-row" : ""}>
                  <td>
                    <strong>{visitName(v)}</strong>
                    <br />
                    <small className="muted">
                      {v.patient
                        ? `${v.patient.card_number} · ${v.patient.gender === "female" ? "Female" : "Male"}${v.patient.age !== null ? ` · ${v.patient.age} y` : ""}`
                        : "Unregistered emergency"}
                    </small>
                  </td>

                  <td>
                    <span className={`priority ${PRIORITY_CLASS[v.priority]}`}>{PRIORITY_LABEL[v.priority]}</span>
                  </td>

                  <td>
                    {v.latest_triage?.symptoms || v.complaint}
                    <br />
                    <small className="muted">{vitalsSummary(v.latest_triage)}</small>

                    {v.latest_referral && (
                      <>
                        <br />
                        <span className="referral-tag">
                          Referred from {v.latest_referral.from_department?.name}: {v.latest_referral.reason}
                        </span>
                      </>
                    )}
                  </td>

                  <td>
                    {waitingMinutes(v.arrived_at)} min
                    <br />
                    <small className="muted">since {timeOf(v.arrived_at)}</small>
                  </td>

                  <td>
                    <button className="button button-small" onClick={() => call(v)} disabled={busyId === v.id}>
                      <Stethoscope size={13} /> {busyId === v.id ? "Calling..." : "Call patient"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

    </section>
  );
}
