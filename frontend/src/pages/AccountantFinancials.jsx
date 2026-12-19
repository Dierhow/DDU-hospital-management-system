import { useEffect, useState } from "react";
import { AlertTriangle, Receipt, Wallet, X } from "lucide-react";

import "../styles/accountant-workspace.css";

import StatCard from "../components/StatCard";
import { accountantApi } from "../services/accountantApi";
import { BILL_TYPE, METHOD } from "../data/billing";
import { money } from "../data/medicineStatus";

const RANGES = [
  ["today", "Today"],
  ["7d", "Last 7 days"],
  ["30d", "Last 30 days"],
  ["all", "All time"],
];

// Money collected, by service, by payment method and by day. Read only.
export default function AccountantFinancials() {
  const [range, setRange] = useState("30d");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    accountantApi
      .financials(range)
      .then((result) => { if (!cancelled) { setData(result); setError(""); } })
      .catch((e) => { if (!cancelled) setError(e.message); });

    return () => { cancelled = true; };
  }, [range]);

  if (error && !data) {
    return (
      <div className="notice" role="alert">
        <AlertTriangle size={18} /> <span>{error}</span>
      </div>
    );
  }

  if (!data) return <div className="notice" role="status">Loading the financial summary...</div>;

  const amountOf = (type) => Number(data.by_type.find((t) => t.type === type)?.amount ?? 0);
  const biggestDay = Math.max(...data.daily.map((d) => Number(d.amount)), 1);

  return (
    <>
      {/* Period */}
      <section className="panel" style={{ marginBottom: 18 }}>
        <div className="ac-tabs" role="group" aria-label="Period" style={{ paddingBottom: 14 }}>
          {RANGES.map(([value, label]) => (
            <button key={value} className={range === value ? "on" : ""} onClick={() => setRange(value)}>{label}</button>
          ))}
        </div>
      </section>

      {/* Numbers */}
      <div className="stats-grid">
        <StatCard icon={Wallet}  tone="green"  label="Collected"        value={money(data.collected.amount)} note={`${data.collected.count} payments`} />
        <StatCard icon={Receipt} tone="blue"   label="Pharmacy"         value={money(amountOf("pharmacy"))}  note="Birr" />
        <StatCard icon={Receipt} tone="purple" label="Laboratory"       value={money(amountOf("lab"))}       note="Birr" />
        <StatCard icon={X}       tone="orange" label="Outstanding"      value={money(data.outstanding.amount)} note={`${data.outstanding.count} bills not verified yet`} />
      </div>

      <div className="content-grid">

        {/* By day */}
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Collected by day</h2>
              <p>Verified payments, newest day first.</p>
            </div>
          </div>

          {data.daily.length === 0 ? (
            <div className="empty-table">No payments in this period.</div>
          ) : (
            <div className="table-scroll">
              <table className="patient-table">
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Payments</th>
                    <th>Amount (Birr)</th>
                    <th></th>
                  </tr>
                </thead>

                <tbody>
                  {data.daily.map((d) => (
                    <tr key={d.day}>
                      <td>{new Date(`${d.day}T00:00:00`).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })}</td>
                      <td>{d.count}</td>
                      <td><strong>{money(d.amount)}</strong></td>
                      <td><div className="ac-bar"><span style={{ width: `${(Number(d.amount) / biggestDay) * 100}%` }} /></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* By method and rejected */}
        <section className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h2>By payment method</h2>
              <p>How patients paid.</p>
            </div>
          </div>

          {data.by_method.length === 0 ? (
            <div className="empty-table">No payments in this period.</div>
          ) : (
            <div className="appointment-list">
              {data.by_method.map((m) => (
                <div className="appointment-row" key={m.method}>
                  <div>
                    <strong>{METHOD[m.method] ?? m.method}</strong>
                    <small>{m.count} payment{Number(m.count) === 1 ? "" : "s"}</small>
                  </div>

                  <strong>{money(m.amount)}</strong>
                </div>
              ))}

              <div className="appointment-row">
                <div>
                  <strong>Rejected bills</strong>
                  <small>Sent back to fix in this period</small>
                </div>

                <strong>{data.rejected}</strong>
              </div>
            </div>
          )}
        </section>

      </div>
    </>
  );
}
