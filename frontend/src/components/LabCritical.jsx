import { useEffect, useState } from "react";
import { AlertTriangle, Phone } from "lucide-react";

import "../styles/lab-workspace.css";

import FormDialog from "./FormDialog";
import { labApi } from "../services/labApi";
import { labPatientName } from "../data/labStatus";

const when = (value) => (value ? new Date(value).toLocaleString([], { dateStyle: "short", timeStyle: "short" }) : "-");

// Critical results must reach the doctor quickly. Record who was told.
export default function LabCritical({ onMessage }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const [target, setTarget] = useState(null);   // result the lab is recording
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");

  useEffect(() => {
    let cancelled = false;

    labApi
      .critical()
      .then((data) => { if (!cancelled) { setItems(data); setError(""); } })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [reload]);

  // Refresh every 20 seconds
  useEffect(() => {
    const timer = setInterval(() => setReload((k) => k + 1), 20000);
    return () => clearInterval(timer);
  }, []);

  function open(item) {
    setTarget(item);
    setTo(item.requester?.name ? `Dr. ${item.requester.name}` : "");
    setDialogError("");
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setDialogError("");

    try {
      const response = await labApi.communicate(target.id, to.trim());
      onMessage(response.message);
      setTarget(null);
      setReload((k) => k + 1);
    } catch (e) {
      setDialogError(e.fields?.to || e.message);
    } finally {
      setBusy(false);
    }
  }

  const waiting = items.filter((i) => !i.critical_communicated_at).length;

  return (
    <>
      {waiting > 0 && (
        <div className="lw-alert" role="alert">
          <b>{waiting} critical result{waiting > 1 ? "s" : ""} to communicate.</b> Call the doctor now, then record it here.
        </div>
      )}

      <section className="panel">

        <div className="panel-heading">
          <div>
            <h2>Critical results</h2>
            <p>Released results marked critical. The doctor must be told directly.</p>
          </div>
        </div>

        {error && <div className="empty-table" role="alert">{error}</div>}
        {loading && !error && <div className="empty-table">Loading critical results...</div>}
        {!loading && !error && items.length === 0 && <div className="empty-table">No critical results.</div>}

        {!loading && !error && items.length > 0 && (
          <div className="table-scroll">
            <table className="patient-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Test and result</th>
                  <th>Doctor to inform</th>
                  <th>Released</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {items.map((r) => (
                  <tr key={r.id} className={r.critical_communicated_at ? "" : "lw-urgent"}>

                    <td>
                      <strong>{labPatientName(r)}</strong>
                      <br />
                      <small className="muted">{r.patient?.card_number}</small>
                    </td>

                    <td>
                      {r.lab_test?.name}
                      <br />
                      <strong className="result-abnormal">{r.result} {r.unit}</strong>
                    </td>

                    <td>
                      Dr. {r.requester?.name ?? "-"}
                      {r.requester?.phone && (
                        <>
                          <br />
                          <small className="muted"><Phone size={11} /> {r.requester.phone}</small>
                        </>
                      )}
                    </td>

                    <td>{when(r.completed_at)}</td>

                    <td>
                      {r.critical_communicated_at ? (
                        <>
                          <span className="lw-tag good">Doctor informed</span>
                          <br />
                          <small className="muted">{r.critical_communicated_to} · {when(r.critical_communicated_at)}</small>
                        </>
                      ) : (
                        <button className="button button-small lw-danger" onClick={() => open(r)}>
                          <AlertTriangle size={13} /> Record: doctor informed
                        </button>
                      )}
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </section>

      {target && (
        <FormDialog
          icon={AlertTriangle}
          tone="danger"
          title="Doctor informed?"
          message={`${labPatientName(target)}: ${target.lab_test?.name} = ${target.result} ${target.unit ?? ""}.`}
          submitLabel="Save"
          busyLabel="Saving..."
          busy={busy}
          error={dialogError}
          onSubmit={submit}
          onCancel={() => setTarget(null)}
        >
          <label className="dialog-field">
            Who was told, and how?
            <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="eg. Dr. Selam, by phone" maxLength={120} autoFocus required />
          </label>
        </FormDialog>
      )}
    </>
  );
}
