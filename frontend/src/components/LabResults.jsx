import { useEffect, useMemo, useState } from "react";
import { ChevronDown, FileText, Search } from "lucide-react";

import { doctorApi } from "../services/doctorApi";
import { labPatientName, labStatus } from "../data/labStatus";

const FILTERS = ["All", "Pending", "To review", "Critical", "Reviewed"];

function Summary({ title, value, tone = "" }) {
  return (
    <article className={`lab-summary-card ${tone}`}>
      <span>{title}</span>
      <strong>{value}</strong>
    </article>
  );
}

// The tests this doctor ordered, with the patient's name and the result.
export default function LabResults({ refreshKey, onView }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;

    doctorApi
      .labRequests()
      .then((data) => { if (!cancelled) { setItems(data); setError(""); } })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [refreshKey, reload]);

  // Refresh every 30 seconds
  useEffect(() => {
    const timer = setInterval(() => setReload((k) => k + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  const counts = useMemo(() => ({
    pending:  items.filter((r) => r.status !== "completed").length,
    toReview: items.filter((r) => r.status === "completed" && !r.reviewed_at).length,
    critical: items.filter((r) => r.is_critical).length,
    reviewed: items.filter((r) => r.reviewed_at).length,
  }), [items]);

  const results = items.filter((r) => {
    const q = query.trim().toLowerCase();

    const matchesSearch =
      !q ||
      labPatientName(r).toLowerCase().includes(q) ||
      (r.patient?.card_number ?? "").toLowerCase().includes(q) ||
      (r.lab_test?.name ?? "").toLowerCase().includes(q);

    const matchesFilter =
      filter === "All" ||
      (filter === "Pending" && r.status !== "completed") ||
      (filter === "To review" && r.status === "completed" && !r.reviewed_at) ||
      (filter === "Critical" && r.is_critical) ||
      (filter === "Reviewed" && r.reviewed_at);

    return matchesSearch && matchesFilter;
  });

  if (error && items.length === 0) return <div className="notice" role="alert">{error}</div>;
  if (loading) return <div className="notice" role="status">Loading laboratory requests...</div>;

  return (
    <div className="lab-page">

      {/* Summary cards */}
      <div className="lab-summary">
        <Summary title="All requests"  value={items.length} />
        <Summary title="Waiting for the lab" value={counts.pending}  tone="pending-summary" />
        <Summary title="To review"      value={counts.toReview} tone="completed-summary" />
        <Summary title="Critical"       value={counts.critical} tone="abnormal-summary" />
      </div>

      <section className="panel">

        <div className="panel-heading">
          <div>
            <h2>Laboratory results</h2>
            <p>The tests you ordered, with the patient's name.</p>
          </div>
        </div>

        {/* Search and filter */}
        <div className="table-tools">
          <div className="search-box">
            <Search size={17} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search patient name, card number or test..."
              aria-label="Search lab results"
            />
          </div>

          <div className="select-wrap">
            <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter lab status">
              {FILTERS.map((f) => <option key={f}>{f}</option>)}
            </select>
            <ChevronDown size={15} />
          </div>
        </div>

        {results.length === 0 ? (
          <div className="empty-table">No laboratory requests match. Order tests from a consultation.</div>
        ) : (
          <div className="table-scroll">
            <table className="patient-table lab-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Test</th>
                  <th>Result</th>
                  <th>Reference range</th>
                  <th>Status</th>
                  <th>Report</th>
                </tr>
              </thead>

              <tbody>
                {results.map((r) => {
                  const status = labStatus(r);

                  return (
                    <tr key={r.id}>
                      <td>
                        <strong>{labPatientName(r)}</strong>
                        <br />
                        <small className="muted">{r.patient?.card_number}</small>
                      </td>

                      <td>
                        {r.lab_test?.name}
                        <br />
                        <small className="muted">{r.lab_test?.category}</small>
                      </td>

                      <td>
                        {r.status === "completed" ? (
                          <strong className={r.is_abnormal || r.is_critical ? "result-abnormal" : ""}>
                            {r.result} {r.unit}
                          </strong>
                        ) : (
                          <span className="muted">Waiting for the laboratory</span>
                        )}
                      </td>

                      <td>{r.reference_range ?? "-"}</td>

                      <td><span className={`status ${status.className}`}>{status.label}</span></td>

                      <td>
                        <button className="button button-small" onClick={() => onView(r)}>
                          <FileText size={14} /> View report
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      </section>
    </div>
  );
}
