import { useEffect, useState } from "react";
import { AlertTriangle, Check, Receipt, Wallet, X } from "lucide-react";

import "../styles/accountant-workspace.css";

import StatCard from "../components/StatCard";
import { accountantApi } from "../services/accountantApi";
import { BILL_TYPE, billPatient, whenText } from "../data/billing";
import { money } from "../data/medicineStatus";

export default function AccountantDashboard({ firstName, refreshKey, onNavigate, onOpen }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;

    accountantApi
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
    return <div className="notice" role="status">Loading the cashier desk from the hospital database...</div>;
  }

  const { stats } = data;

  return (
    <>
      {stats.waiting_count > 0 && (
        <div className="ac-alert" role="alert">
          <b>{stats.waiting_count} bill{stats.waiting_count > 1 ? "s" : ""} waiting for verification</b>
          {" "}({money(stats.waiting_amount)} Birr). The pharmacy and the laboratory are waiting for you.{" "}
          <button className="text-button" onClick={() => onNavigate("Bills")}>Open bills →</button>
        </div>
      )}

      {/* Welcome banner */}
      <div className="welcome-panel">
        <div>
          <span className="welcome-label">CASHIER DESK</span>
          <h2>Good day, {firstName} 👋</h2>
          <p>Verify the payments of the pharmacy and laboratory bills, and keep the receipts.</p>
        </div>

        <div className="welcome-icon">
          <Wallet size={40} />
        </div>
      </div>

      {/* Numbers */}
      <div className="stats-grid">
        <StatCard icon={Receipt} tone="orange" label="Waiting for verification" value={stats.waiting_count}  note={`${money(stats.waiting_amount)} Birr outstanding`} />
        <StatCard icon={Wallet}  tone="green"  label="Collected today"          value={money(stats.collected_today)} note="Birr, verified payments" />
        <StatCard icon={Check}   tone="blue"   label="Verified today"           value={stats.verified_today} note="Bills paid" />
        <StatCard icon={X}       tone="purple" label="Rejected today"           value={stats.rejected_today} note="Sent back to fix" />
      </div>

      <div className="content-grid">

        {/* Bills to verify */}
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Bills to verify</h2>
              <p>Oldest first. {stats.pharmacy_waiting} from the pharmacy, {stats.lab_waiting} from the laboratory.</p>
            </div>

            <button className="text-button" onClick={() => onNavigate("Bills")}>View all →</button>
          </div>

          {data.waiting.length === 0 ? (
            <div className="empty-table">No bills are waiting.</div>
          ) : (
            <div className="table-scroll">
              <table className="patient-table">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>From</th>
                    <th>Amount (Birr)</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {data.waiting.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <strong>{billPatient(b)}</strong>
                        <br />
                        <small className="muted">{b.patient?.card_number} · sent {whenText(b.sent_at)}</small>
                      </td>

                      <td>
                        <span className={`ac-chip ${b.type}`}>{BILL_TYPE[b.type]}</span>
                        <br />
                        <small className="muted">{b.sender?.name}</small>
                      </td>

                      <td><strong>{money(b.amount)}</strong></td>

                      <td>
                        <button className="button button-small" onClick={() => onOpen(b.id)}>Open</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent payments */}
        <section className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h2>Recent payments</h2>
              <p>The last verified bills.</p>
            </div>

            <button className="text-button" onClick={() => onNavigate("Payments")}>All →</button>
          </div>

          {data.recent.length === 0 ? (
            <div className="empty-table">No payments yet.</div>
          ) : (
            <div className="appointment-list">
              {data.recent.map((b) => (
                <div className="appointment-row" key={b.id}>
                  <div>
                    <strong>{billPatient(b)}</strong>
                    <small>{b.receipt_number} · {BILL_TYPE[b.type]}</small>
                  </div>

                  <strong>{money(b.amount)}</strong>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </>
  );
}
