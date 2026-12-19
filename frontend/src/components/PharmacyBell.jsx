import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";

import "../styles/pharmacy-workspace.css";

import { PHARMACY_KINDS } from "../services/pharmacyKinds";
import { pharmacyApi } from "../services/pharmacyApi";

function when(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString([], { dateStyle: "short", timeStyle: "short" });
}

export default function PharmacyBell({ onNavigate }) {
  const [data, setData] = useState({ count: 0, items: [] });
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const box = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const result = await pharmacyApi.notifications();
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
        className="bell-button"
        onClick={() => setOpen((value) => !value)}
        aria-label={`Notifications, ${data.count} need attention`}
        aria-expanded={open}
      >
        <Bell size={18} />
        {data.count > 0 && <span className="bell-count">{data.count > 99 ? "99+" : data.count}</span>}
      </button>

      {open && (
        <div className="bell-panel" role="dialog" aria-label="Pharmacy notifications">
          <h3>Pharmacy notifications</h3>
          {error && <div className="bell-empty" role="alert">{error}</div>}
          {!error && data.items.length === 0 && <div className="bell-empty">No new pharmacy alerts.</div>}
          {!error && data.items.map((item) => {
            const kind = PHARMACY_KINDS[item.type];
            const Icon = kind?.icon ?? Bell;
            return (
              <button
                type="button"
                key={item.id}
                className={`bell-item ${item.type}`}
                onClick={() => {
                  setOpen(false);
                  onNavigate(kind?.target ?? "Notifications", item);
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
          <button type="button" className="bell-empty text-button" onClick={() => { setOpen(false); onNavigate("Notifications"); }}>
            View all notifications
          </button>
        </div>
      )}
    </div>
  );
}
