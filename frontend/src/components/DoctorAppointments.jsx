import { useEffect, useState } from "react";
import { Clock3, Stethoscope } from "lucide-react";

import "../styles/doctor-workspace.css";

import { doctorApi } from "../services/doctorApi";

function visitStatus(visit, appointment) {
  if (!visit) return appointment.status === "scheduled" ? "Pending arrival" : "Arrival not recorded";

  return {
    waiting_triage: "Arrived · waiting for triage",
    in_queue: "Working · awaiting doctor confirmation",
    in_consultation: "In consultation",
    awaiting_results: "Waiting for lab results",
    completed: "Completed",
    cancelled: "Cancelled",
  }[visit.status] ?? visit.status;
}

export default function DoctorAppointments({ refreshKey, onVisit }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [visitingId, setVisitingId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    doctorApi.appointments()
      .then((data) => {
        if (!cancelled) {
          setAppointments(data);
          setError("");
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [refreshKey, reload]);

  useEffect(() => {
    const timer = setInterval(() => setReload((value) => value + 1), 15000);
    return () => clearInterval(timer);
  }, []);

  async function startVisit(appointment) {
    setVisitingId(appointment.id);

    try {
      await onVisit(appointment);
    } finally {
      setVisitingId(null);
    }
  }

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Appointments</h2>
          <p>Reception records the arrival. Confirm an arrived patient to begin their consultation.</p>
        </div>
      </div>

      {error && <div className="empty-table" role="alert">{error}</div>}
      {loading && !error && <div className="empty-table">Loading appointments...</div>}
      {!loading && !error && appointments.length === 0 && (
        <div className="empty-table">No upcoming appointments or arrivals for your department.</div>
      )}

      {!loading && !error && appointments.length > 0 && (
        <div className="table-scroll">
          <table className="patient-table">
            <thead>
              <tr>
                <th>Appointment</th>
                <th>Patient</th>
                <th>Department</th>
                <th>Visit from reception</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appointment) => {
                const visitRecord = appointment.visit;
                const actionLabel = visitingId === appointment.id
                  ? "Opening..."
                  : ({
                    in_queue: "Approve & start consultation",
                    awaiting_results: "View lab results",
                  }[visitRecord?.status] ?? "Open consultation");

                return (
                  <tr key={appointment.id}>
                    <td>
                      <strong>{new Date(appointment.scheduled_at).toLocaleString([], {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}</strong>
                      <br />
                      <small className="muted">
                        {{
                          scheduled: "Pending",
                          arrived: "Arrived",
                          in_consultation: "In consultation",
                        }[appointment.status] ?? appointment.status}
                      </small>
                    </td>

                    <td>
                      <strong>{appointment.patient?.name ?? "Unknown patient"}</strong>
                      <br />
                      <small className="muted">
                        {appointment.patient?.card_number ?? ""}
                        {appointment.patient?.age !== null && appointment.patient?.age !== undefined
                          ? ` · ${appointment.patient.age} y`
                          : ""}
                        {appointment.patient?.gender ? ` · ${appointment.patient.gender}` : ""}
                      </small>
                    </td>

                    <td>{appointment.department?.name ?? "Unassigned department"}</td>

                    <td>
                      {visitRecord ? (
                        <>
                          <strong>Visit #{visitRecord.id} · {visitStatus(visitRecord, appointment)}</strong>
                          <br />
                          <small className="muted">
                            {visitRecord.latest_triage?.symptoms || visitRecord.complaint || "No complaint recorded"}
                            {visitRecord.priority ? ` · ${visitRecord.priority}` : ""}
                          </small>
                        </>
                      ) : (
                        <span className="muted">{visitStatus(null, appointment)}</span>
                      )}
                    </td>

                    <td>
                      {["in_queue", "in_consultation", "awaiting_results"].includes(visitRecord?.status) ? (
                        <button
                          className="button button-small"
                          onClick={() => startVisit(appointment)}
                          disabled={visitingId === appointment.id}
                          title={visitRecord.status === "in_queue"
                            ? "Start a consultation for this arrived patient"
                            : "Open this patient's consultation"}
                        >
                          <Stethoscope size={13} />
                          {actionLabel}
                        </button>
                      ) : appointment.status === "scheduled" ? (
                        <span className="muted"><Clock3 size={13} /> Pending arrival</span>
                      ) : visitRecord?.status === "waiting_triage" ? (
                        <span className="muted"><Clock3 size={13} /> Waiting for triage</span>
                      ) : (
                        <span className="muted">{visitStatus(visitRecord, appointment)}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
