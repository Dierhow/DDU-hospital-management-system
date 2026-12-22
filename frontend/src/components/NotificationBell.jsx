import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Bell, CalendarDays, FlaskConical, Pill, Stethoscope } from "lucide-react";

import "../styles/doctor-workspace.css";

import { doctorApi } from "../services/doctorApi";
import { timeOf } from "../data/visitStatus";

// Where each kind of notification takes the doctor.
const KINDS = {
  emergency:    { icon: AlertTriangle, page: "Patient Queue" },
  queue_patient: { icon: Stethoscope,   page: "Patient Queue" },
  appointment_arrived: { icon: CalendarDays, page: "Appointments" },
  appointment_scheduled: { icon: CalendarDays, page: "Appointments" },
  lab_critical: { icon: FlaskConical,  page: "Lab Results" },
  lab_ready:    { icon: FlaskConical,  page: "Lab Results" },
  rx_rejected:  { icon: Pill,          page: "Prescriptions" },
};

// The bell in the header: department queue, appointments, lab results and prescriptions.
export default function NotificationBell({ onNavigate, viewedIds, onViewNotification }) {
  const [data, setData] = useState({ count: 0, items: [] });
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const items = data.items.filter((item) => !viewedIds.has(item.id));
  const viewedActionCount = data.items.filter((item) => viewedIds.has(item.id)).length;
  const count = Math.max(0, data.count - viewedActionCount);

  // Ask Laravel every 15 seconds
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const result = await doctorApi.notifications();
        if (!cancelled) setData(result);
      } catch {
        // the bell just keeps the last answer
      }
    }

    load();
    const timer = setInterval(load, 15000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  // Close when the doctor clicks somewhere else
  useEffect(() => {
    function close(event) {
      if (box.current && !box.current.contains(event.target)) setOpen(false);
    }

    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const hasEmergency = items.some((item) => item.type === "emergency");

  function go(item) {
    onViewNotification(item);
    setOpen(false);
    onNavigate(KINDS[item.type].page, item);
  }

  return (
    <div className={`bell ${hasEmergency ? "has-emergency" : ""}`} ref={box}>

      <button
        className="bell-button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications, ${count} new`}
        aria-expanded={open}
      >
        <Bell size={18} />
        {count > 0 && <span className="bell-count">{count > 99 ? "99+" : count}</span>}
      </button>

      {open && (
        <div className="bell-panel" role="dialog" aria-label="Notifications">
          <h3>Notifications</h3>

          {items.length === 0 ? (
            <div className="bell-empty">Nothing new. Queue alerts, appointments, lab results and prescription alerts appear here.</div>
          ) : (
            items.map((item) => {
              const Icon = KINDS[item.type].icon;

              return (
                <button key={item.id} className={`bell-item ${item.type}`} onClick={() => go(item)}>
                  <span className="bell-icon"><Icon size={16} /></span>

                  <span>
                    <strong>{item.title}</strong>
                    <small>{item.text}{item.time ? ` · ${timeOf(item.time)}` : ""}</small>
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}

    </div>
  );
}
