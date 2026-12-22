import { useEffect, useState } from "react";
import { AlertTriangle, Bell } from "lucide-react";

import "../styles/pharmacy-workspace.css";

import { PHARMACY_KINDS } from "../services/pharmacyKinds";
import { pharmacyApi } from "../services/pharmacyApi";

const GROUPS = ["All", "Medicines", "Prescriptions", "Bills"];

function when(value) {
  if (!value) return "Just now";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

export default function PharmacyNotifications({ onNavigate, viewedIds, onViewNotification }) {
  const [data, setData] = useState({ count: 0, items: [] });
  const [group, setGroup] = useState("All");
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;

    pharmacyApi.notifications()
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError("");
        }
      })
      .catch((e) => { if (!cancelled) setError(e.message); });

    return () => { cancelled = true; };
  }, [reload]);

  const items = data.items.filter((item) => (
    !viewedIds.has(item.id) &&
    (group === "All" || PHARMACY_KINDS[item.type]?.group === group)
  ));
  const viewedActionCount = data.items.filter((item) => viewedIds.has(item.id) && !item.info).length;
  const count = Math.max(0, data.count - viewedActionCount);

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Notifications</h2>
          <p>{count} item{count === 1 ? "" : "s"} need attention.</p>
        </div>
        <button className="text-button" onClick={() => setReload((key) => key + 1)}>Refresh</button>
      </div>

      <div className="ph-tabs" role="group" aria-label="Notification category">
        {GROUPS.map((item) => (
          <button key={item} className={group === item ? "on" : ""} onClick={() => setGroup(item)}>{item}</button>
        ))}
      </div>

      {error && (
        <div className="empty-table" role="alert">
          <AlertTriangle size={16} /> {error}
          <button className="text-button" onClick={() => setReload((key) => key + 1)}>Retry</button>
        </div>
      )}

      {!error && items.length === 0 && (
        <div className="empty-table">
          <Bell size={18} /> No notifications in this category.
        </div>
      )}

      {!error && items.map((item) => {
        const kind = PHARMACY_KINDS[item.type];
        const Icon = kind?.icon ?? Bell;
        const target = kind?.target ?? "Notifications";
        return (
          <button
            type="button"
            className={`ph-note ${item.type}`}
            key={item.id}
            onClick={() => {
              onViewNotification(item);
              onNavigate(target, item);
            }}
          >
            <span className="ph-note-icon"><Icon size={17} /></span>
            <span className="ph-note-body">
              <strong>{item.title}{item.info ? " · Information" : ""}</strong>
              <small>{item.text} · {when(item.time)}</small>
            </span>
            <span className="text-button">Open</span>
          </button>
        );
      })}
    </section>
  );
}
