import { useEffect, useState } from "react";
import { Check, Lock, Pill, Search, Send, X } from "lucide-react";

import "../styles/pharmacy-workspace.css";

import FormDialog from "../components/FormDialog";
import { pharmacyApi } from "../services/pharmacyApi";
import { LINE_STATUS, lineStock, money } from "../data/medicineStatus";

const STAGES = [
  ["new",       "New"],
  ["waiting",   "Awaiting payment"],
  ["ready",     "Ready to dispense"],
  ["dispensed", "Dispensed"],
  ["rejected",  "Rejected"],
];

// Which number of the summary belongs to which tab
const COUNT_KEY = { new: "new", waiting: "waiting", ready: "ready", dispensed: "dispensed_today" };

const when = (value) => (value ? new Date(value).toLocaleString([], { dateStyle: "short", timeStyle: "short" }) : "-");

// The rows the pharmacist can edit: line id -> { medicine_id, quantity, unit_price }
function startingRows(consultation, medicines) {
  const rows = {};

  consultation.prescriptions
    .filter((l) => ["pending", "bill_rejected"].includes(l.status))
    .forEach((line) => {
      const medicineId = line.medicine_id ?? line.suggestion_id ?? "";
      const medicine = medicines.find((m) => m.id === medicineId);

      rows[line.id] = {
        medicine_id: medicineId,
        quantity: line.quantity ?? 1,
        unit_price: line.unit_price ?? (medicine && medicine.unit_price > 0 ? medicine.unit_price : ""),
      };
    });

  return rows;
}

// ============================================================
// One prescription: price it, send the bill, dispense or reject
// ============================================================
function PrescriptionDetail({ consultationId, onClose, onChanged, onMessage }) {
  const [data, setData] = useState(null);
  const [medicines, setMedicines] = useState([]);
  const [rows, setRows] = useState({});
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  // Pop-ups: "reject" | "dispense"
  const [dialog, setDialog] = useState(null);
  const [dialogText, setDialogText] = useState("");
  const [dialogBusy, setDialogBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");

  useEffect(() => {
    let cancelled = false;

    Promise.all([pharmacyApi.prescription(consultationId), pharmacyApi.medicines({})])
      .then(([consultation, stock]) => {
        if (cancelled) return;
        setData(consultation);
        setMedicines(stock);
        setRows(startingRows(consultation, stock));
        setErrors({});
      })
      .catch((e) => { if (!cancelled) setError(e.message); });

    return () => { cancelled = true; };
  }, [consultationId, reload]);

  if (error) return <div className="notice" role="alert">{error} <button className="icon-button" onClick={onClose}>Close</button></div>;
  if (!data) return <div className="notice" role="status">Opening the prescription...</div>;

  // ----- What state is this prescription in? -----
  const lines = data.prescriptions;
  const has = (...statuses) => lines.some((l) => statuses.includes(l.status));

  const stage = has("paid") ? "ready"
    : has("billed") ? "waiting"
    : has("pending", "bill_rejected") ? "new"
    : has("dispensed") ? "dispensed"
    : has("rejected") ? "rejected"
    : "done";

  const editableLines = lines.filter((l) => ["pending", "bill_rejected"].includes(l.status));
  const patientName = data.patient?.name ?? data.visit?.emergency_name ?? "Unknown patient";
  const bill = data.latest_bill;
  const rejectedBillReason = lines.find((l) => l.status === "bill_rejected")?.rejection_reason;
  const rejectedReason = lines.find((l) => l.status === "rejected")?.rejection_reason;

  const setRow = (lineId, patch) => setRows({ ...rows, [lineId]: { ...rows[lineId], ...patch } });

  // Choosing a medicine fills in its price from the stock list (the pharmacist can change it)
  function choose(lineId, value) {
    const id = value === "" ? "" : Number(value);
    const medicine = medicines.find((m) => m.id === id);

    setRow(lineId, { medicine_id: id, unit_price: medicine && medicine.unit_price > 0 ? medicine.unit_price : "" });
  }

  // The total updates as the pharmacist types
  const total = editableLines.reduce((sum, l) => {
    const r = rows[l.id];
    return r?.medicine_id ? sum + (Number(r.quantity) || 0) * (Number(r.unit_price) || 0) : sum;
  }, 0);

  // ----- Send the bill to the accountant -----
  async function sendBill() {
    const found = {};

    editableLines.forEach((l, i) => {
      const r = rows[l.id];
      if (!r.medicine_id) return;

      if (!(Number(r.unit_price) > 0)) found[`lines.${i}.unit_price`] = "Enter the price.";
      if (!(Number(r.quantity) >= 1)) found[`lines.${i}.quantity`] = "Enter the quantity.";
    });

    if (!editableLines.some((l) => rows[l.id]?.medicine_id)) {
      found.lines = "Choose at least one medicine from the stock, or reject the prescription.";
    }

    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const result = await pharmacyApi.sendBill(
        consultationId,
        editableLines.map((l) => {
          const r = rows[l.id];

          return {
            id: l.id,
            medicine_id: r.medicine_id || null,
            quantity: Number(r.quantity) || 1,
            unit_price: r.medicine_id ? Number(r.unit_price) : null,
          };
        })
      );

      onMessage(result.message);
      onChanged();
      setReload((k) => k + 1);
    } catch (e) {
      setErrors(e.fields ?? {});
      onMessage(e.message);
    } finally {
      setBusy(false);
    }
  }

  // ----- Pop-ups -----
  function openDialog(type) {
    setDialog(type);
    setDialogText("");
    setDialogError("");
  }

  async function submitDialog(event) {
    event.preventDefault();
    setDialogBusy(true);
    setDialogError("");

    try {
      let result;

      if (dialog === "reject") result = await pharmacyApi.reject(consultationId, dialogText.trim());
      if (dialog === "dispense") result = await pharmacyApi.dispense(consultationId);
      onMessage(result.message);
      setDialog(null);
      onChanged();

      if (dialog === "reject") onClose();
      else setReload((k) => k + 1);
    } catch (e) {
      setDialogError(e.fields?.reason || e.message);
    } finally {
      setDialogBusy(false);
    }
  }

  return (
    <section className="panel consultation-panel admin-form-panel">
      <div className="consultation-form">

        <div className="form-heading">
          <Pill size={19} />
          <h2>Prescription for {patientName}</h2>
        </div>

        {/* Patient and doctor */}
        <div className="ph-strip">
          <div className="grow">
            <h3>{patientName}</h3>
            <p>
              {data.patient
                ? `${data.patient.card_number} · ${data.patient.gender === "female" ? "Female" : "Male"}${data.patient.age !== null ? ` · ${data.patient.age} years` : ""}`
                : "Unregistered patient"}
            </p>
          </div>

          <div>
            <small className="muted">Prescribed by</small>
            <p style={{ margin: "2px 0 0", color: "#26394d" }}>Dr. {data.doctor?.name}{data.department ? `, ${data.department.name}` : ""}</p>
          </div>
        </div>

        {/* Messages for the pharmacist */}
        {stage === "new" && rejectedBillReason && (
          <div className="ph-banner bad" role="alert">
            <b>The accountant rejected the bill:</b> {rejectedBillReason}. Fix the prices and send it again.
          </div>
        )}

        {stage === "waiting" && (
          <div className="ph-banner warn">
            <b>Sent to the accountant.</b> Waiting for the payment to be verified. Dispensing is locked until then.
          </div>
        )}

        {stage === "ready" && (
          <div className="ph-banner good">
            <b>Payment verified</b>{bill ? ` (${money(bill.amount)} Birr, ${when(bill.paid_at)})` : ""}. You can dispense the medicines now.
          </div>
        )}

        {stage === "rejected" && (
          <div className="ph-banner bad">
            <b>Sent back to the doctor.</b> Reason: {rejectedReason}
          </div>
        )}

        {/* Medicines */}
        <div className="table-scroll">
          <table className="patient-table ph-lines">
            <thead>
              <tr>
                <th>Prescribed</th>
                <th>{stage === "new" ? "Medicine from the stock" : "Medicine"}</th>
                {stage === "new" && <th>Stock</th>}
                <th>Qty</th>
                <th>Unit price (Birr)</th>
                <th>Total</th>
                {stage !== "new" && <th>Status</th>}
              </tr>
            </thead>

            <tbody>
              {(stage === "new" ? editableLines : lines).map((line, i) => {
                const r = rows[line.id];
                const medicine = stage === "new" ? medicines.find((m) => m.id === r?.medicine_id) : line.medicine;
                const stock = lineStock(medicine, Number(r?.quantity) || 1);
                const status = LINE_STATUS[line.status];

                return (
                  <tr key={line.id}>

                    <td>
                      <strong>{line.drug}</strong>
                      <br />
                      <small className="muted">
                        {line.instructions || "No instructions"}
                        {line.quantity ? ` · prescribed ${line.quantity}` : ""}
                      </small>
                    </td>

                    {stage === "new" ? (
                      <>
                        <td>
                          <select value={r.medicine_id} onChange={(e) => choose(line.id, e.target.value)}>
                            <option value="">Not stocked</option>
                            {medicines.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name}{m.expiry_date ? ` (exp ${m.expiry_date})` : ""}
                              </option>
                            ))}
                          </select>
                          {errors[`lines.${i}.medicine_id`] && <small className="field-error">{errors[`lines.${i}.medicine_id`]}</small>}
                        </td>

                        <td><span className={`ph-chip ${stock.tone}`}>{stock.label}</span></td>

                        <td>
                          <input className="num" type="number" min="1" value={r.quantity} disabled={!r.medicine_id}
                                 onChange={(e) => setRow(line.id, { quantity: e.target.value })} />
                          {errors[`lines.${i}.quantity`] && <small className="field-error">{errors[`lines.${i}.quantity`]}</small>}
                        </td>

                        <td>
                          <input className="num" type="number" min="0" step="0.01" value={r.unit_price} disabled={!r.medicine_id}
                                 onChange={(e) => setRow(line.id, { unit_price: e.target.value })} />
                          {errors[`lines.${i}.unit_price`] && <small className="field-error">{errors[`lines.${i}.unit_price`]}</small>}
                        </td>

                        <td>{r.medicine_id ? money((Number(r.quantity) || 0) * (Number(r.unit_price) || 0)) : "-"}</td>
                      </>
                    ) : (
                      <>
                        <td>{line.medicine?.name ?? "-"}</td>
                        <td>{line.quantity ?? "-"}</td>
                        <td>{line.unit_price ? money(line.unit_price) : "-"}</td>
                        <td>{line.unit_price ? money(line.unit_price * line.quantity) : "-"}</td>
                        <td><span className={`ph-chip ${status.tone}`}>{status.label}</span></td>
                      </>
                    )}

                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {errors.lines && <small className="field-error">{errors.lines}</small>}

        {/* Total */}
        {stage === "new" && (
          <div className="ph-total">
            Total to bill <strong>{money(total)} Birr</strong>
          </div>
        )}

        {stage !== "new" && bill && (
          <div className="ph-total">
            Bill <strong>{money(bill.amount)} Birr</strong>
          </div>
        )}

        {/* Buttons */}
        <div className="form-footer">
          <button type="button" className="button button-light" onClick={onClose}>Close</button>

          {stage === "new" && (
            <>
              <button type="button" className="button button-small ph-danger" style={{ padding: "10px 14px" }} onClick={() => openDialog("reject")}>
                <X size={15} /> Reject prescription
              </button>

              <button type="button" className="button button-primary" onClick={sendBill} disabled={busy}>
                <Send size={16} /> {busy ? "Sending..." : "Send bill to accountant"}
              </button>
            </>
          )}

          {stage === "waiting" && (
            <button type="button" className="button button-light" disabled title="Locked until the payment is verified">
              <Lock size={15} /> Dispense locked: waiting for payment
            </button>
          )}

          {stage === "ready" && (
            <button type="button" className="button button-primary" onClick={() => openDialog("dispense")}>
              <Check size={16} /> Dispense medicines
            </button>
          )}
        </div>

      </div>

      {/* Pop-ups */}
      {dialog && (
        <FormDialog
          icon={dialog === "dispense" ? Check : X}
          tone={dialog === "dispense" ? "primary" : "danger"}
          title={dialog === "dispense" ? "Dispense the medicines?" : "Reject this prescription?"}
          message={
            dialog === "dispense"
              ? `Give the medicines to ${patientName}. The quantities are taken out of the stock.`
              : "It goes back to the doctor with your reason."
          }
          submitLabel={dialog === "dispense" ? "Dispense" : "Reject"}
          busyLabel="Saving..."
          busy={dialogBusy}
          error={dialogError}
          onSubmit={submitDialog}
          onCancel={() => setDialog(null)}
        >
          {dialog !== "dispense" && (
            <label className="dialog-field">
              Reason
              <input value={dialogText} onChange={(e) => setDialogText(e.target.value)} placeholder="eg. Dose is not clear" maxLength={255} autoFocus required />
            </label>
          )}
        </FormDialog>
      )}
    </section>
  );
}

// ============================================================
// The list of prescriptions
// ============================================================
export default function PharmacyPrescriptions({ target, onMessage }) {
  const [stage, setStage] = useState(target?.stage ?? "new");
  const [openId, setOpenId] = useState(target?.consultationId ?? null);
  const [search, setSearch] = useState("");
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  // Arrived from the dashboard or a notification with a prescription already chosen
  useEffect(() => {
    if (target) {
      setStage(target.stage ?? "new");
      setOpenId(target.consultationId ?? null);
    }
  }, [target?.consultationId, target?.stage]);

  // The prescriptions of this tab and the numbers on the tabs
  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(async () => {
      setLoading(true);

      try {
        const [list, summary] = await Promise.all([
          pharmacyApi.prescriptions(stage, search.trim()),
          pharmacyApi.summary(),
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
  }, [stage, search, reload]);

  // Refresh every 20 seconds
  useEffect(() => {
    const timer = setInterval(() => setReload((k) => k + 1), 20000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      {openId && (
        <PrescriptionDetail
          key={openId}
          consultationId={openId}
          onClose={() => setOpenId(null)}
          onChanged={() => setReload((k) => k + 1)}
          onMessage={onMessage}
        />
      )}

      <section className="panel">

        <div className="panel-heading">
          <div>
            <h2>Prescriptions</h2>
            <p>From the doctors. Price them, send the bill, and dispense after the payment is verified.</p>
          </div>
        </div>

        <div className="ph-tabs" role="group" aria-label="Stage">
          {STAGES.map(([value, label]) => (
            <button key={value} className={stage === value ? "on" : ""} onClick={() => setStage(value)}>
              {label}
              {COUNT_KEY[value] && <span className="ph-count">{counts[COUNT_KEY[value]] ?? 0}</span>}
            </button>
          ))}
        </div>

        <div className="table-tools">
          <div className="search-box">
            <Search size={17} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient name, card number or doctor..."
              aria-label="Search prescriptions"
            />
          </div>
        </div>

        {error && <div className="empty-table" role="alert">{error}</div>}
        {loading && items.length === 0 && !error && <div className="empty-table">Loading prescriptions...</div>}
        {!loading && !error && items.length === 0 && <div className="empty-table">No prescriptions in this tab.</div>}

        {!error && items.length > 0 && (
          <div className="table-scroll">
            <table className="patient-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Medicines</th>
                  <th>Time</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {items.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.patient?.name ?? c.visit?.emergency_name ?? "Unknown patient"}</strong>
                      <br />
                      <small className="muted">{c.patient?.card_number}</small>
                    </td>

                    <td>Dr. {c.doctor?.name}</td>

                    <td>
                      {c.prescriptions.length} medicine{c.prescriptions.length === 1 ? "" : "s"}
                      <br />
                      <small className="muted">{c.prescriptions.map((l) => l.drug).slice(0, 2).join(", ")}{c.prescriptions.length > 2 ? "..." : ""}</small>

                      {stage === "rejected" && (
                        <>
                          <br />
                          <small className="muted">Reason: {c.prescriptions.find((l) => l.status === "rejected")?.rejection_reason}</small>
                        </>
                      )}
                    </td>

                    <td>{when(c.updated_at)}</td>

                    <td>
                      <button className="button button-small" onClick={() => { setOpenId(c.id); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                        Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </section>
    </>
  );
}
