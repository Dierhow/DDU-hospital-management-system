import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Bell, Check, FlaskConical } from "lucide-react";

import "../styles/doctor-workspace.css";

import { labApi } from "../services/labApi";

const KINDS = {
  doctor_order: { icon: FlaskConical, page: "Billing" },
  accountant_verified: { icon: Check, page: "Worklist" },
  accountant_rejected: { icon: AlertTriangle, page: "Billing" },
};

function when(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString([], { dateStyle: "short", timeStyle: "short" });
}

export default function LabNotificationBell({ onNavigate, viewedIds, onViewNotification }) {
  const [data, setData] = useState({ count: 0, items: [] });
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const box = useRef(null);
  const items = data.items.filter((item) => !viewedIds.has(item.id));
  const count = Math.max(0, data.count - data.items.filter((item) => viewedIds.has(item.id)).length);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const result = await labApi.notifications();
        if (!cancelled) {
          setData(result);
          setError("");
        }
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    }

    load();
    const timer = setInterval(load, 15000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    function close(event) {
      if (box.current && !box.current.contains(event.target)) setOpen(false);
    }

    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div className="bell" ref={box}>
      <button
        type="button"
        className="bell-button"
        onClick={() => setOpen((value) => !value)}
        aria-label={`Laboratory notifications, ${count} need attention`}
        aria-expanded={open}
      >
        <Bell size={18} />
        {count > 0 && <span className="bell-count">{count > 99 ? "99+" : count}</span>}
      </button>

      {open && (
        <div className="bell-panel" role="dialog" aria-label="Laboratory notifications">
          <h3>Laboratory notifications</h3>
          {error && <div className="bell-empty" role="alert">{error}</div>}
          {!error && items.length === 0 && <div className="bell-empty">No new laboratory alerts.</div>}
          {!error && items.map((item) => {
            const kind = KINDS[item.type];
            const Icon = kind?.icon ?? Bell;

            return (
              <button
                type="button"
                key={item.id}
                className={`bell-item ${item.type}`}
                onClick={() => {
                  onViewNotification(item);
                  setOpen(false);
                  onNavigate(kind?.page ?? "Dashboard", item);
                }}
              >
                <span className="bell-icon"><Icon size={16} /></span>
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.text}{item.time ? ` · ${when(item.time)}` : ""}</small>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
