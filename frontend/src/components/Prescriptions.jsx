import { useEffect, useState } from "react";

import "../styles/doctor-workspace.css";
import { doctorApi } from "../services/doctorApi";

export default function Prescriptions({ refreshKey }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    doctorApi.prescriptions()
      .then((data) => {
        if (!cancelled) {
          setItems(data);
          setError("");
        }
      })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [refreshKey]);

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Prescriptions</h2>
          <p>Prescriptions issued from your consultations.</p>
        </div>
      </div>

      {error && <div className="notice" role="alert">{error}</div>}
      {loading && <div className="empty-table" role="status">Loading prescriptions...</div>}
      {!loading && !error && items.length === 0 && (
        <div className="empty-table">No prescriptions have been issued yet.</div>
      )}

      {!loading && items.length > 0 && (
        <div className="table-scroll">
          <table className="patient-table">
            <thead>
              <tr><th>Patient</th><th>Medication</th><th>Instructions</th><th>Quantity</th><th>Issued</th></tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.patient?.name ?? item.visit?.emergency_name ?? "Unknown patient"}</strong>
                    <br />
                    <small className="muted">{item.patient?.card_number ?? ""}</small>
                  </td>
                  <td>{item.drug}</td>
                  <td>{item.instructions || "-"}</td>
                  <td>{item.quantity ?? "-"}</td>
                  <td>{item.created_at ? new Date(item.created_at).toLocaleDateString() : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
