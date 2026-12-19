import { useEffect, useState } from "react";
import { AlertTriangle, Check, FlaskConical, Hourglass, ShieldCheck, Droplet } from "lucide-react";

import "../styles/lab-workspace.css";

import StatCard from "../components/StatCard";
import { labApi } from "../services/labApi";
import { labPatientName } from "../data/labStatus";
import { PRIORITY_CLASS, PRIORITY_LABEL, waitingMinutes } from "../data/visitStatus";

// What to do with each open test, in plain words.
const STEP = {
  requested: "Collect specimen",
  rejected:  "Collect again",
  collected: "Enter result",
};

export default function LabDashboard({ firstName, refreshKey, onNavigate }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;

    labApi
      .summary()
      .then((result) => { if (!cancelled) { setData(result); setError(""); } })
      .catch((e) => { if (!cancelled) setError(e.message); });

    return () => { cancelled = true; };
  }, [refreshKey, reload]);

  // Refresh every 20 seconds so new requests appear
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
    return <div className="notice" role="status">Loading the laboratory from the hospital database...</div>;
  }

  const { stats } = data;

  return (
    <>
      {/* Warnings */}
      {stats.critical_open > 0 && (
        <div className="lw-alert" role="alert">
          <b>{stats.critical_open} critical result{stats.critical_open > 1 ? "s" : ""} not yet communicated to the doctor.</b>{" "}
          <button className="text-button" onClick={() => onNavigate("Critical results")}>Open critical results →</button>
        </div>
      )}

      {stats.emergency_open > 0 && (
        <div className="lw-alert" role="alert">
          <b>{stats.emergency_open} test{stats.emergency_open > 1 ? "s" : ""} for emergency patients still open.</b>{" "}
          They are at the top of the worklist.
        </div>
      )}

      {stats.bill_rejected > 0 && (
        <div className="lw-alert" role="alert">
          <b>{stats.bill_rejected} bill{stats.bill_rejected > 1 ? "s" : ""} rejected by the accountant.</b>{" "}
          <button className="text-button" onClick={() => onNavigate("Billing")}>Fix and send again →</button>
        </div>
      )}

      {stats.to_bill > 0 && (
        <div className="lw-alert warn" role="status">
          <b>{stats.to_bill} patient{stats.to_bill > 1 ? "s" : ""} with tests to bill.</b>{" "}
          Specimens are collected after the payment is verified.{" "}
          <button className="text-button" onClick={() => onNavigate("Billing")}>Open billing →</button>
        </div>
      )}

      {/* Welcome banner */}
      <div className="welcome-panel">
        <div>
          <span className="welcome-label">LABORATORY</span>
          <h2>Good day, {firstName} 👋</h2>
          <p>Collect specimens, enter results, verify and release them to the doctors.</p>
        </div>

        <div className="welcome-icon">
          <FlaskConical size={40} />
        </div>
      </div>

      {/* Numbers */}
      <div className="stats-grid">
        <StatCard icon={Droplet}   tone="orange" label="To collect"      value={stats.to_collect}     note="Waiting for a specimen" />
        <StatCard icon={Hourglass}   tone="blue"   label="In processing"   value={stats.processing}     note="Result not entered yet" />
        <StatCard icon={ShieldCheck} tone="purple" label="To verify"       value={stats.to_verify}      note="Entered, not released" />
        <StatCard icon={Check}       tone="green"  label="Released today"  value={stats.released_today} note={`${stats.my_results} entered by me`} />
      </div>

      <div className="content-grid">

        {/* Next tests */}
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Next tests</h2>
              <p>Emergency patients first, then urgent, then the oldest request.</p>
            </div>

            <button className="text-button" onClick={() => onNavigate("Worklist")}>Open worklist →</button>
          </div>

          {data.next.length === 0 ? (
            <div className="empty-table">No open tests. Well done.</div>
          ) : (
            <div className="table-scroll">
              <table className="patient-table">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Test</th>
                    <th>Priority</th>
                    <th>Waiting</th>
                    <th>Next step</th>
                  </tr>
                </thead>

                <tbody>
                  {data.next.map((r) => (
                    <tr key={r.id} className={r.visit?.priority === "emergency" ? "lw-urgent" : ""}>
                      <td>
                        <strong>{labPatientName(r)}</strong>
                        <br />
                        <small className="muted">{r.patient?.card_number}</small>
                      </td>

                      <td>{r.lab_test?.name}</td>

                      <td>
                        {r.visit?.priority
                          ? <span className={`priority ${PRIORITY_CLASS[r.visit.priority]}`}>{PRIORITY_LABEL[r.visit.priority]}</span>
                          : <span className="muted">-</span>}
                      </td>

                      <td>{waitingMinutes(r.created_at)} min</td>
                      <td>{STEP[r.status]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Waiting for verification */}
        <section className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h2>Waiting for verification</h2>
              <p>Check these, then release them.</p>
            </div>

            <button className="text-button" onClick={() => onNavigate("Worklist")}>Open →</button>
          </div>

          {data.verify.length === 0 ? (
            <div className="empty-table">Nothing waits for verification.</div>
          ) : (
            <div className="appointment-list">
              {data.verify.map((r) => (
                <div className="appointment-row" key={r.id}>
                  <div>
                    <strong>{labPatientName(r)}</strong>
                    <small>
                      {r.lab_test?.name}: {r.result} {r.unit}
                      {r.is_critical ? " · CRITICAL" : r.is_abnormal ? " · Abnormal" : ""}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </>
  );
}
