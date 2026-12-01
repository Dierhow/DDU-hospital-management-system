import { useEffect, useState } from "react";

import "../styles/reception.css";

import { receptionApi } from "../services/receptionApi";
import {
  PRIORITY_CLASS,
  PRIORITY_LABEL,
  VISIT_STATUS,
  timeOf,
  visitName,
} from "../data/visitStatus";

// Everyone who arrived today, and where they are now.
export default function Arrivals({ refreshKey }) {
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;

    receptionApi
      .visits()
      .then((data) => { if (!cancelled) { setVisits(data); setError(""); } })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [refreshKey, reload]);

  // Refresh every 20 seconds
  useEffect(() => {
    const timer = setInterval(() => setReload((k) => k + 1), 20000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="panel">

      <div className="panel-heading">
        <div>
          <h2>Today's arrivals</h2>
          <p>The status updates when the nurse and doctor work on the patient.</p>
        </div>
      </div>

      {error && <div className="empty-table" role="alert">{error}</div>}
      {loading && !error && <div className="empty-table">Loading arrivals...</div>}
      {!loading && !error && visits.length === 0 && <div className="empty-table">No one has arrived yet today.</div>}

      {!loading && !error && visits.length > 0 && (
        <div className="table-scroll">
          <table className="patient-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Patient</th>
                <th>Complaint</th>
                <th>Priority</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {visits.map((v) => (
                <tr key={v.id}>
                  <td>{timeOf(v.arrived_at)}</td>

                  <td>
                    <strong>{visitName(v)}</strong>
                    <br />
                    {v.patient ? (
                      <small className="muted">{v.patient.card_number}</small>
                    ) : (
                      <small className="tag-waiting">Register details later</small>
                    )}
                  </td>

                  <td>{v.complaint}</td>

                  <td>
                    {v.priority ? (
                      <span className={`priority ${PRIORITY_CLASS[v.priority]}`}>{PRIORITY_LABEL[v.priority]}</span>
                    ) : (
                      <span className="muted">Not triaged</span>
                    )}
                  </td>

                  <td>
                    <span className={`status ${VISIT_STATUS[v.status].className}`}>{VISIT_STATUS[v.status].label}</span>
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
