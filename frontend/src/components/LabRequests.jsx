import { useEffect, useMemo, useState } from "react";
import { FileText, Search } from "lucide-react";

import "../styles/doctor-workspace.css";
import { doctorApi } from "../services/doctorApi";
import { labPatientName, labStatus } from "../data/labStatus";

export default function LabRequests({ refreshKey, onView }) {
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    doctorApi.labRequests()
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

  const filteredItems = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return items;

    return items.filter((item) =>
      labPatientName(item).toLowerCase().includes(term)
      || (item.patient?.card_number ?? "").toLowerCase().includes(term)
      || (item.lab_test?.name ?? "").toLowerCase().includes(term)
    );
  }, [items, query]);

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Laboratory requests</h2>
          <p>Track the tests you requested and open completed reports.</p>
        </div>
      </div>

      <div className="table-tools">
        <div className="search-box">
          <Search size={17} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search patient, card number or test..."
            aria-label="Search laboratory requests"
          />
        </div>
      </div>

      {error && <div className="notice" role="alert">{error}</div>}
      {loading && <div className="empty-table" role="status">Loading laboratory requests...</div>}
      {!loading && !error && filteredItems.length === 0 && (
        <div className="empty-table">No laboratory requests found.</div>
      )}

      {!loading && filteredItems.length > 0 && (
        <div className="table-scroll">
          <table className="patient-table">
            <thead>
              <tr><th>Patient</th><th>Test</th><th>Requested</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => {
                const status = labStatus(item);
                return (
                  <tr key={item.id}>
                    <td>
                      <strong>{labPatientName(item)}</strong>
                      <br />
                      <small className="muted">{item.patient?.card_number ?? "Emergency patient"}</small>
                    </td>
                    <td>{item.lab_test?.name ?? "Laboratory test"}</td>
                    <td>{item.created_at ? new Date(item.created_at).toLocaleDateString() : "-"}</td>
                    <td><span className={`status ${status.className}`}>{status.label}</span></td>
                    <td>
                      {item.status === "completed" ? (
                        <button className="button button-small" onClick={() => onView(item)}>
                          <FileText size={14} /> Open report
                        </button>
                      ) : <span className="muted">Awaiting result</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
