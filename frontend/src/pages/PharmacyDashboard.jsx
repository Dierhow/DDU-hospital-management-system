import { useEffect, useState } from "react";
import { AlertTriangle, Check, Clock, Package, Pill, Receipt } from "lucide-react";

import "../styles/pharmacy-workspace.css";

import StatCard from "../components/StatCard";
import { pharmacyApi } from "../services/pharmacyApi";

const patientName = (item) => item.patient?.name ?? item.visit?.emergency_name ?? "Unknown patient";

function when(value) {
  return value ? new Date(value).toLocaleString([], { dateStyle: "short", timeStyle: "short" }) : "-";
}

export default function PharmacyDashboard({ firstName, refreshKey, onNavigate }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;

    pharmacyApi.summary()
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError("");
        }
      })
      .catch((e) => { if (!cancelled) setError(e.message); });

    return () => { cancelled = true; };
  }, [refreshKey, reload]);

  useEffect(() => {
    const timer = setInterval(() => setReload((key) => key + 1), 20000);
    return () => clearInterval(timer);
  }, []);

  if (error && !data) {
    return (
      <div className="notice" role="alert">
        <AlertTriangle size={18} />
        <span>{error}</span>
        <button className="icon-button" onClick={() => setReload((key) => key + 1)}>Retry</button>
      </div>
    );
  }

  if (!data) {
    return <div className="notice" role="status">Loading the pharmacy from the hospital database...</div>;
  }

  const { stats } = data;

  return (
    <>
      {error && <div className="notice" role="alert"><AlertTriangle size={18} />{error}</div>}

      {(stats.expired > 0 || stats.expiring > 0) && (
        <div className="ph-alert" role="alert">
          <b>{stats.expired} expired</b> and <b>{stats.expiring} expiring soon</b> medicine items need attention.{" "}
          <button className="text-button" onClick={() => onNavigate("Inventory")}>Review stock</button>
        </div>
      )}

      {stats.low > 0 && (
        <div className="ph-alert warn" role="status">
          <b>{stats.low} medicine{stats.low === 1 ? "" : "s"}</b> {stats.low === 1 ? "is" : "are"} below the low-stock level.{" "}
          <button className="text-button" onClick={() => onNavigate("Inventory")}>Review stock</button>
        </div>
      )}

      <div className="welcome-panel">
        <div>
          <span className="welcome-label">PHARMACY</span>
          <h2>Good day, {firstName} 👋</h2>
          <p>Review incoming prescriptions, track payments and keep medicine stock safe.</p>
        </div>
        <div className="welcome-icon"><Pill size={40} /></div>
      </div>

      <div className="stats-grid">
        <StatCard icon={Pill} label="New prescriptions" value={stats.new} note="Need pricing or review" tone="blue" />
        <StatCard icon={Receipt} label="Awaiting payment" value={stats.waiting} note="Sent to the accountant" tone="orange" />
        <StatCard icon={Check} label="Ready to dispense" value={stats.ready} note="Payment verified" tone="green" />
        <StatCard icon={Package} label="Dispensed today" value={stats.dispensed_today} note="Completed prescriptions" tone="purple" />
      </div>

      <div className="content-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>New prescriptions</h2>
              <p>Price and send these prescriptions to the accountant.</p>
            </div>
            <button className="text-button" onClick={() => onNavigate("Prescriptions")}>Open prescriptions →</button>
          </div>

          {data.new.length === 0 ? (
            <div className="empty-table">No new prescriptions. You are all caught up.</div>
          ) : (
            <div className="table-scroll">
              <table className="patient-table">
                <thead>
                  <tr><th>Patient</th><th>Doctor</th><th>Updated</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {data.new.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{patientName(item)}</strong></td>
                      <td>Dr. {item.doctor?.name ?? "-"}</td>
                      <td>{when(item.updated_at)}</td>
                      <td>
                        <button className="button button-small" onClick={() => onNavigate("Prescriptions", { consultation_id: item.id, stage: "new" })}>
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h2>Ready to dispense</h2>
              <p>Payment has been verified for these prescriptions.</p>
            </div>
            <button className="text-button" onClick={() => onNavigate("Prescriptions", { stage: "ready" })}>Open →</button>
          </div>

          {data.ready.length === 0 ? (
            <div className="empty-table">Nothing is waiting to be dispensed.</div>
          ) : (
            <div className="appointment-list">
              {data.ready.map((item) => (
                <div className="appointment-row" key={item.id}>
                  <div>
                    <strong>{patientName(item)}</strong>
                    <small>Dr. {item.doctor?.name ?? "-"} · {when(item.updated_at)}</small>
                  </div>
                  <button className="button button-small" onClick={() => onNavigate("Prescriptions", { consultation_id: item.id, stage: "ready" })}>
                    Open
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="panel" style={{ marginTop: 16 }}>
        <div className="panel-heading">
          <div>
            <h2>Medicine alerts</h2>
            <p>Expiry and stock warnings for medicines on the shelf.</p>
          </div>
          <button className="text-button" onClick={() => onNavigate("Inventory")}>Open inventory →</button>
        </div>

        {data.alerts.length === 0 ? (
          <div className="empty-table">No medicine alerts.</div>
        ) : (
          <div className="appointment-list">
            {data.alerts.map((alert) => (
              <div className="appointment-row" key={alert.id}>
                <div>
                  <strong>{alert.title}</strong>
                  <small>{alert.text}</small>
                </div>
                {alert.type === "med_expired" ? (
                  <span className="ph-chip bad"><AlertTriangle size={12} /> Expired</span>
                ) : alert.type === "med_expiring" ? (
                  <span className="ph-chip warn"><Clock size={12} /> Expiring</span>
                ) : (
                  <span className="ph-chip warn">Low stock</span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
