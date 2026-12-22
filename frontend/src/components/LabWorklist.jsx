import { useEffect, useState } from "react";
import { Check, FlaskConical, Search, ShieldCheck, Droplet } from "lucide-react";

import "../styles/lab-workspace.css";

import FormDialog from "../components/FormDialog";
import FormField from "./FormField";
import { labApi } from "../services/labApi";
import { labPatientName } from "../data/labStatus";
import {
  PRIORITY_CLASS,
  PRIORITY_LABEL,
  waitingMinutes,
} from "../data/visitStatus";

const STAGES = [
  ["collect",    "To collect"],
  ["processing", "In processing"],
  ["verify",     "To verify"],
  ["released",   "Released"],
];

// Which number of the summary belongs to which tab
const COUNT_KEY = {
  collect:    "to_collect",
  processing: "processing",
  verify:     "to_verify",
  released:   "released_today",
};

const SPECIMENS = ["Blood", "Serum", "Urine", "Stool", "Sputum", "Swab", "Other"];

// A sensible starting specimen for each kind of test
const DEFAULT_SPECIMEN = {
  Blood: "Blood", Chemistry: "Serum", Urine: "Urine",
  Stool: "Stool", Microbiology: "Swab", Serology: "Serum",
};

const FLAGS = [
  ["normal",   "Normal",   "Within the reference range"],
  ["abnormal", "Abnormal", "Outside the range"],
  ["critical", "Critical", "Tell the doctor now"],
];

const EMPTY_RESULT = { result: "", unit: "", reference_range: "", flag: "", lab_notes: "" };

const when = (value) => (value ? new Date(value).toLocaleString([], { dateStyle: "short", timeStyle: "short" }) : "-");

export default function LabWorklist({ refreshKey, onMessage }) {
  const [stage, setStage] = useState("collect");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  // Result entry (a panel at the top)
  const [entering, setEntering] = useState(null);
  const [resultForm, setResultForm] = useState(EMPTY_RESULT);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Pop-ups: { type: "collect" | "reject" | "verify", item }
  const [dialog, setDialog] = useState(null);
  const [dialogText, setDialogText] = useState("");
  const [selectedSpecimens, setSelectedSpecimens] = useState([]);
  const [dialogBusy, setDialogBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");

  // Load the tests of this tab and the numbers on the tabs
  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(async () => {
      setLoading(true);

      try {
        const [list, summary] = await Promise.all([
          labApi.requests(stage, search.trim()),
          labApi.summary(),
        ]);

        if (!cancelled) {
          setItems(list);
          setCounts(summary.stats);
          setError("");
        }
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, search ? 300 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [stage, search, reload, refreshKey]);

  // Refresh every 20 seconds
  useEffect(() => {
    const timer = setInterval(() => setReload((k) => k + 1), 20000);
    return () => clearInterval(timer);
  }, []);

  const setField = (field) => (e) => setResultForm({ ...resultForm, [field]: e.target.value });

  // ----- Result entry -----
  function openResult(item) {
    setEntering(item);
    setErrors({});

    // when editing a result that was already typed, start from it
    setResultForm({
      result: item.result ?? "",
      unit: item.unit ?? "",
      reference_range: item.reference_range ?? "",
      flag: item.result ? (item.is_critical ? "critical" : item.is_abnormal ? "abnormal" : "normal") : "",
      lab_notes: item.lab_notes ?? "",
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeResult() {
    setEntering(null);
    setResultForm(EMPTY_RESULT);
    setErrors({});
  }

  // release = true: save, verify and release in one step
  async function saveResult(release) {
    const found = {};
    if (!resultForm.result.trim()) found.result = "Enter the result.";
    if (!resultForm.flag) found.flag = "Choose normal, abnormal or critical.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const response = await labApi.saveResult(entering.id, { ...resultForm, release });
      onMessage(response.message);
      closeResult();
      setReload((k) => k + 1);
    } catch (e) {
      setErrors(e.fields ?? {});
      onMessage(e.message);
    } finally {
      setSaving(false);
    }
  }

  // ----- Pop-ups -----
  function openDialog(type, item) {
    setDialog({ type, item });
    setDialogError("");
    setDialogText("");
    setSelectedSpecimens(
      type === "collect" ? [DEFAULT_SPECIMEN[item.lab_test?.category] ?? "Blood"] : []
    );
  }

  async function submitDialog(event) {
    event.preventDefault();

    if (dialog.type === "collect" && selectedSpecimens.length === 0) {
      setDialogError("Select at least one specimen type.");
      return;
    }

    setDialogBusy(true);
    setDialogError("");

    try {
      const { type, item } = dialog;
      let response;

      if (type === "collect") response = await labApi.collect(item.id, selectedSpecimens);
      if (type === "reject") response = await labApi.reject(item.id, dialogText.trim());
      if (type === "verify") response = await labApi.verify(item.id);

      onMessage(response.message);
      setDialog(null);
      setReload((k) => k + 1);
    } catch (e) {
      const specimenError = Object.entries(e.fields ?? {})
        .find(([field]) => field === "specimens" || field.startsWith("specimens."))?.[1];
      setDialogError(e.fields?.reason || e.fields?.specimen || specimenError || e.message);
    } finally {
      setDialogBusy(false);
    }
  }

  const type = dialog?.type;
  const dialogName = dialog ? labPatientName(dialog.item) : "";

  return (
    <>
      {/* Result entry panel */}
      {entering && (
        <section className="panel consultation-panel admin-form-panel">
          <form
            className="consultation-form admin-form"
            onSubmit={(e) => { e.preventDefault(); saveResult(false); }}
            noValidate
          >

            <div className="form-heading">
              <FlaskConical size={19} />
              <h2>Enter result</h2>
            </div>

            {/* Whose test it is */}
            <div className="lw-strip">
              <div className="grow">
                <h3>{labPatientName(entering)}</h3>
                <p>
                  {entering.patient
                    ? `${entering.patient.card_number} · ${entering.patient.gender === "female" ? "Female" : "Male"}${entering.patient.age !== null ? ` · ${entering.patient.age} years` : ""}`
                    : "Unregistered emergency patient"}
                </p>
              </div>

              <div>
                <small className="muted">Test</small>
                <p style={{ margin: "2px 0 0", color: "#26394d" }}>
                  <b>{entering.lab_test?.name}</b> · {entering.specimen ?? "specimen"}
                </p>
              </div>

              <div>
                <small className="muted">Ordered by</small>
                <p style={{ margin: "2px 0 0", color: "#26394d" }}>Dr. {entering.requester?.name ?? "-"}</p>
              </div>
            </div>

            <div className="form-grid-3">
              <FormField label="Result" error={errors.result}>
                <input value={resultForm.result} onChange={setField("result")} placeholder="eg. 10.2 or Positive" autoFocus />
              </FormField>

              <FormField label="Unit" optional error={errors.unit}>
                <input value={resultForm.unit} onChange={setField("unit")} list="lab-units" placeholder="eg. g/dL" />
                <datalist id="lab-units">
                  {["g/dL", "mg/dL", "mmol/L", "cells/µL", "%", "IU/L", "mm/hr", "positive / negative"].map((u) => (
                    <option key={u} value={u} />
                  ))}
                </datalist>
              </FormField>

              <FormField label="Reference range" optional error={errors.reference_range}>
                <input value={resultForm.reference_range} onChange={setField("reference_range")} placeholder="eg. 12.0 to 15.5" />
              </FormField>
            </div>

            {/* Normal / abnormal / critical */}
            <div>
              <div className="lw-flags" role="radiogroup" aria-label="Result flag">
                {FLAGS.map(([value, label, hint]) => (
                  <label key={value} className={`lw-flag ${resultForm.flag === value ? `on ${value}` : ""}`}>
                    <input
                      type="radio"
                      name="flag"
                      value={value}
                      checked={resultForm.flag === value}
                      onChange={setField("flag")}
                    />
                    <strong>{label}</strong>
                    <small>{hint}</small>
                  </label>
                ))}
              </div>

              {errors.flag && <small className="field-error">{errors.flag}</small>}
            </div>

            <FormField label="Laboratory notes" optional error={errors.lab_notes}>
              <textarea rows="2" value={resultForm.lab_notes} onChange={setField("lab_notes")} placeholder="Anything the doctor should know about this sample" />
            </FormField>

            <div className="form-footer">
              <span className="form-hint">The doctor sees the result only after it is released.</span>

              <button type="button" className="button button-light" onClick={closeResult}>Cancel</button>

              <button type="submit" className="button button-light" disabled={saving}>
                {saving ? "Saving..." : "Save, verify later"}
              </button>

              <button type="button" className="button button-primary" onClick={() => saveResult(true)} disabled={saving}>
                <ShieldCheck size={17} /> Verify and release
              </button>
            </div>

          </form>
        </section>
      )}

      {/* Worklist */}
      <section className="panel">

        <div className="panel-heading">
          <div>
            <h2>Worklist</h2>
            <p>Emergency patients first. Move each test from collection to release.</p>
          </div>
        </div>

        <div className="lw-tabs" role="group" aria-label="Stage">
          {STAGES.map(([value, label]) => (
            <button key={value} className={stage === value ? "on" : ""} onClick={() => setStage(value)}>
              {label}
              <span className="lw-count">{counts[COUNT_KEY[value]] ?? 0}</span>
            </button>
          ))}
        </div>

        {stage === "collect" && (
          <p className="muted" style={{ padding: "10px 20px 0", margin: 0 }}>
            Only tests with a verified payment appear here. Emergency tests never wait. Bill new tests in <b>Billing</b>.
          </p>
        )}

        <div className="table-tools">
          <div className="search-box">
            <Search size={17} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient name, card number or test..."
              aria-label="Search the worklist"
            />
          </div>
        </div>

        {error && <div className="empty-table" role="alert">{error}</div>}
        {loading && !error && items.length === 0 && <div className="empty-table">Loading tests...</div>}
        {!loading && !error && items.length === 0 && <div className="empty-table">No tests in this stage.</div>}

        {!error && items.length > 0 && (
          <div className="table-scroll">
            <table className="patient-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Test</th>
                  <th>Ordered by</th>
                  <th>{stage === "released" ? "Released" : "Waiting"}</th>
                  {stage !== "collect" && <th>Result</th>}
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {items.map((r) => (
                  <tr key={r.id} className={r.visit?.priority === "emergency" && stage !== "released" ? "lw-urgent" : ""}>

                    <td>
                      <strong>{labPatientName(r)}</strong>
                      <br />
                      <small className="muted">
                        {r.patient ? r.patient.card_number : "Unregistered"}
                        {r.patient?.age !== null && r.patient?.age !== undefined ? ` · ${r.patient.age} y` : ""}
                      </small>
                      {r.visit?.priority && (
                        <>
                          <br />
                          <span className={`priority ${PRIORITY_CLASS[r.visit.priority]}`}>{PRIORITY_LABEL[r.visit.priority]}</span>
                        </>
                      )}
                    </td>

                    <td>
                      {r.lab_test?.name}
                      <br />
                      <small className="muted">{r.lab_test?.category}{r.specimen ? ` · ${r.specimen}` : ""}</small>

                      {r.status === "rejected" && (
                        <>
                          <br />
                          <span className="lw-tag bad">Rejected: {r.rejection_reason}</span>
                        </>
                      )}
                    </td>

                    <td>Dr. {r.requester?.name ?? "-"}</td>

                    <td>{stage === "released" ? when(r.completed_at) : `${waitingMinutes(r.created_at)} min`}</td>

                    {stage !== "collect" && (
                      <td>
                        {r.result ? (
                          <>
                            <strong className={r.is_abnormal || r.is_critical ? "result-abnormal" : ""}>
                              {r.result} {r.unit}
                            </strong>
                            <br />
                            <small className="muted">{r.reference_range ? `Range ${r.reference_range}` : ""}</small>
                            {r.is_critical && <><br /><span className="lw-tag bad">Critical</span></>}
                          </>
                        ) : (
                          <span className="muted">Not entered</span>
                        )}
                      </td>
                    )}

                    <td>
                      <div className="lw-actions">

                        {stage === "collect" && (
                          <button className="button button-small" onClick={() => openDialog("collect", r)}>
                            <Droplet size={13} /> Collect specimen(s)
                          </button>
                        )}

                        {stage === "processing" && (
                          <>
                            <button className="button button-small" onClick={() => openResult(r)}>
                              <FlaskConical size={13} /> Enter result
                            </button>

                            <button className="button button-small lw-danger" onClick={() => openDialog("reject", r)}>
                              Reject specimen
                            </button>
                          </>
                        )}

                        {stage === "verify" && (
                          <>
                            <button className="button button-small" onClick={() => openResult(r)}>Edit result</button>

                            <button className="button button-small" onClick={() => openDialog("verify", r)}>
                              <Check size={13} /> Verify and release
                            </button>
                          </>
                        )}

                        {stage === "released" && (
                          r.is_critical
                            ? <span className={`lw-tag ${r.critical_communicated_at ? "good" : "bad"}`}>
                                {r.critical_communicated_at ? "Doctor informed" : "Doctor not informed"}
                              </span>
                            : <span className="muted">Released</span>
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

      {/* Pop-ups */}
      {dialog && (
        <FormDialog
          icon={type === "reject" ? FlaskConical : type === "verify" ? ShieldCheck : Droplet}
          tone={type === "reject" ? "danger" : "primary"}
          title={type === "collect" ? "Collect specimen(s)" : type === "reject" ? "Reject this specimen?" : "Verify and release?"}
          message={
            type === "collect"
              ? `Select one or more specimen types for ${dialogName}'s ${dialog.item.lab_test?.name} test.`
              : type === "reject"
                ? `${dialogName}'s sample for ${dialog.item.lab_test?.name} goes back to be collected again.`
                : `${dialogName}: ${dialog.item.lab_test?.name} = ${dialog.item.result} ${dialog.item.unit ?? ""}. The doctor will see it.`
          }
          submitLabel={type === "collect" ? "Collect selected specimens" : type === "reject" ? "Reject specimen" : "Verify and release"}
          busyLabel="Saving..."
          busy={dialogBusy}
          error={dialogError}
          onSubmit={submitDialog}
          onCancel={() => setDialog(null)}
        >
          {type === "collect" && (
            <fieldset className="lw-specimen-field">
              <legend>Specimen types (select one or more)</legend>
              <div className="lw-specimen-options">
                {SPECIMENS.map((specimen) => (
                  <label className="lw-specimen-option" key={specimen}>
                    <input
                      type="checkbox"
                      checked={selectedSpecimens.includes(specimen)}
                      onChange={() => setSelectedSpecimens((current) => (
                        current.includes(specimen)
                          ? current.filter((value) => value !== specimen)
                          : [...current, specimen]
                      ))}
                    />
                    <span>{specimen}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {type === "reject" && (
            <label className="dialog-field">
              Why is the specimen rejected?
              <input value={dialogText} onChange={(e) => setDialogText(e.target.value)} placeholder="eg. Hemolysed sample" maxLength={255} autoFocus required />
            </label>
          )}
        </FormDialog>
      )}
    </>
  );
}
