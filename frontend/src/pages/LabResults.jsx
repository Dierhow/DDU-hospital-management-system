import { useState } from "react";
import { ChevronDown, FileText, Search } from "lucide-react";
import { demoLabs } from "../data/labs";
import { initials } from "../utils/format";

function Summary({ title, value, tone = "" }) {
  return (
    <article className={`lab-summary-card ${tone}`}>
      <span>{title}</span>
      <strong>{value}</strong>
    </article>
  );
}

export default function LabResults({ onView }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");

  const countOf = (status) => demoLabs.filter((r) => r.status === status).length;

  const results = demoLabs.filter((r) => {
    const q = query.trim().toLowerCase();
    const matchesSearch =
      !q ||
      r.patient.toLowerCase().includes(q) ||
      r.number.toLowerCase().includes(q) ||
      r.test.toLowerCase().includes(q);

    return matchesSearch && (filter === "All" || r.status === filter);
  });

  return (
    <div className="lab-page">

      {/* Summary cards */}
      <div className="lab-summary">
        <Summary title="All demo results"  value={demoLabs.length} />
        <Summary title="Pending"           value={countOf("Pending")}   tone="pending-summary" />
        <Summary title="Flagged abnormal"  value={countOf("Abnormal")}  tone="abnormal-summary" />
        <Summary title="Completed"         value={countOf("Completed")} tone="completed-summary" />
      </div>

      <section className="panel">

        <div className="panel-heading">
          <div>
            <h2>Laboratory results</h2>
            <p>Review laboratory results associated with your patients.</p>
          </div>

          <div className="lab-live-label"><span /> Demo data</div>
        </div>

        {/* Search and filter */}
        <div className="table-tools">
          <div className="search-box">
            <Search size={17} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search patient, OPD number, or test..."
              aria-label="Search lab results"
            />
          </div>

          <div className="select-wrap">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              aria-label="Filter lab status"
            >
              <option>All</option>
              <option>Pending</option>
              <option>Completed</option>
              <option>Abnormal</option>
            </select>
            <ChevronDown size={15} />
          </div>
        </div>

        {/* Table */}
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
              {results.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div className="table-patient">
                      <div className="mini-avatar">{initials(r.patient)}</div>
                      <div>
                        <strong>{r.patient}</strong>
                        <small>{r.number}</small>
                      </div>
                    </div>
                  </td>

                  <td>{r.test}</td>

                  <td>
                    <strong className={r.status === "Abnormal" ? "result-abnormal" : ""}>
                      {r.result} {r.units}
                    </strong>
                  </td>

                  <td>{r.reference}</td>

                  <td>
                    <span className={`status status-${r.status.toLowerCase()}`}>{r.status}</span>
                  </td>

                  <td>
                    <button className="button button-small" onClick={() => onView(r)}>
                      <FileText size={14} /> View report
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>

          </table>
        </div>

        {!results.length && (
          <div className="empty-table">No laboratory results match your search.</div>
        )}

        <div className="lab-disclaimer">
          Demo data only. Verify actual reports, units, reference ranges, and laboratory verification before clinical decisions.
        </div>

      </section>
    </div>
  );
}
