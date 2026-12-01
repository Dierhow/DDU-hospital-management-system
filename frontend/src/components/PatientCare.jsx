import { useEffect, useState } from "react";
import { AlertTriangle, ClipboardList } from "lucide-react";

import FormDialog from "../components/FormDialog";
import { nurseApi } from "../services/nurseApi";
import { vitalsSummary } from "../utils/triage";
import {
  PRIORITY_CLASS,
  PRIORITY_LABEL,
  VISIT_STATUS,
  timeOf,
  visitName,
} from "../data/visitStatus";

// Everyone in the OPD queue or with a doctor: add observations, escalate, re-triage.
export default function PatientCare({ onMessage, onRetriage }) {
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  // Which pop-up is open: { type: "note" | "escalate", visit }
  const [dialog, setDialog] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");

  useEffect(() => {
    let cancelled = false;

    nurseApi
      .visits("care")
      .then((data) => { if (!cancelled) { setVisits(data); setError(""); } })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [reload]);

  // Refresh every 20 seconds
  useEffect(() => {
    const timer = setInterval(() => setReload((k) => k + 1), 20000);
    return () => clearInterval(timer);
  }, []);

  function openDialog(type, visit) {
    setDialog({ type, visit });
    setText("");
    setDialogError("");
  }

  async function submitDialog(event) {
    event.preventDefault();
    setBusy(true);
    setDialogError("");

    try {
      const { type, visit } = dialog;

      const result = type === "note"
        ? await nurseApi.addNote(visit.id, text.trim())
        : await nurseApi.escalate(visit.id, text.trim());

      onMessage(result.message);
      setDialog(null);
      setReload((k) => k + 1);
    } catch (e) {
      setDialogError(e.fields?.note || e.fields?.reason || e.message);
    } finally {
      setBusy(false);
    }
  }

  const isEscalation = dialog?.type === "escalate";

  return (
    <>
      <section className="panel">

        <div className="panel-heading">
          <div>
            <h2>Patients in care</h2>
            <p>Highest priority first. Write observations, or raise a patient to emergency if they get worse.</p>
          </div>
        </div>

        {error && <div className="empty-table" role="alert">{error}</div>}
        {loading && !error && <div className="empty-table">Loading patients...</div>}
        {!loading && !error && visits.length === 0 && <div className="empty-table">No patients are in the queue right now.</div>}

        {!loading && !error && visits.length > 0 && (
          <div className="table-scroll">
            <table className="patient-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Priority</th>
                  <th>Vital signs</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {visits.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <strong>{visitName(v)}</strong>
                      <br />
                      <small className="muted">
                        {v.patient ? v.patient.card_number : "Details to be registered"} · arrived {timeOf(v.arrived_at)}
                      </small>
                      <br />
                      <small className="muted">{v.complaint}</small>
                    </td>

                    <td>
                      <span className={`priority ${PRIORITY_CLASS[v.priority]}`}>{PRIORITY_LABEL[v.priority]}</span>
                    </td>

                    <td>
                      <span className="vitals-line">{vitalsSummary(v.latest_triage)}</span>

                      {v.latest_note && (
                        <>
                          <br />
                          <small className="muted">Note: {v.latest_note.note}</small>
                        </>
                      )}
                    </td>

                    <td>
                      <span className={`status ${VISIT_STATUS[v.status].className}`}>{VISIT_STATUS[v.status].label}</span>
                    </td>

                    <td>
                      <div className="nurse-actions">
                        <button className="button button-small" onClick={() => openDialog("note", v)}>
                          <ClipboardList size={13} /> Add note
                        </button>

                        {v.status === "in_queue" && v.patient && (
                          <button className="button button-small" onClick={() => onRetriage(v)}>Re-triage</button>
                        )}

                        {v.priority !== "emergency" && (
                          <button className="button button-small nurse-danger" onClick={() => openDialog("escalate", v)}>
                            <AlertTriangle size={13} /> Escalate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </section>

      {/* Add note / escalate pop-up */}
      {dialog && (
        <FormDialog
          icon={isEscalation ? AlertTriangle : ClipboardList}
          tone={isEscalation ? "danger" : "primary"}
          title={isEscalation ? "Escalate to emergency?" : "Add an observation"}
          message={
            isEscalation
              ? `${visitName(dialog.visit)} will move to the front of the queue as an emergency. Tell the doctor now.`
              : `Observation for ${visitName(dialog.visit)}.`
          }
          submitLabel={isEscalation ? "Yes, escalate" : "Save observation"}
          busyLabel="Saving..."
          busy={busy}
          error={dialogError}
          onSubmit={submitDialog}
          onCancel={() => setDialog(null)}
        >
          <label className="dialog-field">
            {isEscalation ? "Why is the patient getting worse?" : "Observation"}

            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={isEscalation ? "eg. Oxygen dropped to 88%" : "eg. Pain reduced after rest"}
              maxLength={isEscalation ? 500 : 1000}
              autoFocus
              required
            />
          </label>
        </FormDialog>
      )}
    </>
  );
}
