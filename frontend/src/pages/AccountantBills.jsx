import { useEffect, useState } from "react";
import { Check, ChevronDown, Printer, Receipt, Search, X } from "lucide-react";

import "../styles/accountant-workspace.css";

import FormDialog from "../components/FormDialog";
import Receipt_ from "../components/Receipt";
import { accountantApi } from "../services/accountantApi";
import { BILL_TYPE, METHOD, billPatient, whenText } from "../data/billing";
import { money } from "../data/medicineStatus";

const TABS = [
  ["sent",     "Awaiting verification"],
  ["verified", "Verified"],
  ["rejected", "Rejected"],
];

const TYPES = [
  ["", "All bills"],
  ["pharmacy", "Pharmacy"],
  ["lab", "Laboratory"],
];

// ============================================================
// One bill: verify the payment, reject it, or read the receipt
// ============================================================
function BillDetail({ billId, onClose, onChanged, onMessage }) {
  const [bill, setBill] = useState(null);
  const [error, setError] = useState("");
  const [method, setMethod] = useState("cash");
  const [reference, setReference] = useState("");
  const [reload, setReload] = useState(0);

  // Pop-ups: "verify" | "reject"
  const [dialog, setDialog] = useState(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");

  useEffect(() => {
    let cancelled = false;

    accountantApi
      .bill(billId)
      .then((result) => { if (!cancelled) setBill(result); })
      .catch((e) => { if (!cancelled) setError(e.message); });

    return () => { cancelled = true; };
  }, [billId, reload]);

  if (error) return <div className="notice" role="alert">{error} <button className="icon-button" onClick={onClose}>Close</button></div>;
  if (!bill) return <div className="notice" role="status">Opening the bill...</div>;

  const name = billPatient(bill);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setDialogError("");

    try {
      const result = dialog === "verify"
        ? await accountantApi.verify(billId, { payment_method: method, payment_reference: reference.trim() || null })
        : await accountantApi.reject(billId, reason.trim());

      onMessage(result.message);
      setDialog(null);
      setReason("");
      onChanged();
      setReload((k) => k + 1);
    } catch (e) {
      setDialogError(e.fields?.reason || e.fields?.payment_method || e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel consultation-panel admin-form-panel">
      <div className="consultation-form">

        <div className="form-heading">
          <Receipt size={19} />
          <h2>Bill {bill.id} for {name}</h2>
        </div>

        <div className="ac-strip">
          <div className="grow">
            <h3>{name}</h3>
            <p>{bill.patient?.card_number ?? "Unregistered patient"}</p>
          </div>

          <div>
            <small className="muted">Sent by</small>
            <p style={{ margin: "2px 0 0", color: "#26394d" }}>
              <span className={`ac-chip ${bill.type}`}>{BILL_TYPE[bill.type]}</span>{" "}
              {bill.sender?.name} · {whenText(bill.sent_at)}
            </p>
          </div>
        </div>

        {bill.status === "rejected" && (
          <div className="ac-banner bad">
            <b>Rejected.</b> Reason: {bill.rejection_reason}. It went back to {bill.sender?.name ?? "the sender"} to be corrected.
          </div>
        )}

        {bill.status === "verified" && (
          <div className="ac-banner good">
            <b>Payment verified</b> with receipt {bill.receipt_number}.
          </div>
        )}

        {/* Items */}
        <div className="table-scroll">
          <table className="patient-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Unit price (Birr)</th>
                <th>Total (Birr)</th>
              </tr>
            </thead>

            <tbody>
              {bill.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.description}</td>
                  <td>{item.quantity}</td>
                  <td>{money(item.unit_price)}</td>
                  <td>{money(item.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ac-total">Total <strong>{money(bill.amount)} Birr</strong></div>

        {/* Verify: how did the patient pay? */}
        {bill.status === "sent" && (
          <div className="form-grid">
            <label>
              <span>How did the patient pay?</span>
              <select value={method} onChange={(e) => setMethod(e.target.value)}>
                <option value="cash">Cash</option>
                <option value="bank">Bank transfer</option>
                <option value="mobile">Mobile money</option>
              </select>
            </label>

            <label>
              <span>Reference number <span className="optional">(optional)</span></span>
              <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Bank or mobile transaction number" maxLength={80} />
            </label>
          </div>
        )}

        {/* Receipt */}
        {bill.status === "verified" && <Receipt_ bill={bill} />}

        <div className="form-footer">
          <button type="button" className="button button-light" onClick={onClose}>Close</button>

          {bill.status === "sent" && (
            <>
              <button type="button" className="button button-small ac-danger" style={{ padding: "10px 14px" }} onClick={() => { setDialog("reject"); setDialogError(""); }}>
                <X size={15} /> Reject bill
              </button>

              <button type="button" className="button button-primary" onClick={() => { setDialog("verify"); setDialogError(""); }}>
                <Check size={16} /> Verify payment
              </button>
            </>
          )}

          {bill.status === "verified" && (
            <button type="button" className="button button-primary" onClick={() => window.print()}>
              <Printer size={16} /> Print receipt
            </button>
          )}
        </div>

      </div>

      {dialog && (
        <FormDialog
          icon={dialog === "verify" ? Check : X}
          tone={dialog === "verify" ? "primary" : "danger"}
          title={dialog === "verify" ? "Verify this payment?" : "Reject this bill?"}
          message={
            dialog === "verify"
              ? `Confirm that ${name} paid ${money(bill.amount)} Birr (${METHOD[method]}). ${bill.type === "lab" ? "The laboratory" : "The pharmacist"} can then continue.`
              : `It goes back to ${bill.sender?.name ?? "the sender"} with your reason.`
          }
          submitLabel={dialog === "verify" ? "Yes, payment received" : "Reject bill"}
          busyLabel="Saving..."
          busy={busy}
          error={dialogError}
          onSubmit={submit}
          onCancel={() => setDialog(null)}
        >
          {dialog === "reject" && (
            <label className="dialog-field">
              Reason
              <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="eg. Wrong amount" maxLength={255} autoFocus required />
            </label>
          )}
        </FormDialog>
      )}
    </section>
  );
}

// ============================================================
// The list of bills
// ============================================================
export default function AccountantBills({ target, onMessage, onChanged }) {
  const [status, setStatus] = useState("sent");
  const [type, setType] = useState("");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState(target ?? null);
  const [items, setItems] = useState([]);
  const [waiting, setWaiting] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  // Arrived from the dashboard or the header with a bill already chosen
  useEffect(() => {
    if (target) setOpenId(target);
  }, [target]);

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(async () => {
      setLoading(true);

      try {
        const [list, summary] = await Promise.all([
          accountantApi.bills({ status, type, search: search.trim() }),
          accountantApi.summary(),
        ]);

        if (!cancelled) {
          setItems(list);
          setWaiting(summary.stats.waiting_count);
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
  }, [status, type, search, reload]);

  // Refresh every 20 seconds so new bills appear
  useEffect(() => {
    const timer = setInterval(() => setReload((k) => k + 1), 20000);
    return () => clearInterval(timer);
  }, []);

  return (
    <>
      {openId && (
        <BillDetail
          key={openId}
          billId={openId}
          onClose={() => setOpenId(null)}
          onChanged={() => { setReload((k) => k + 1); onChanged(); }}
          onMessage={onMessage}
        />
      )}

      <section className="panel">

        <div className="panel-heading">
          <div>
            <h2>Bills</h2>
            <p>Verify the payment, and the pharmacy or laboratory can continue.</p>
          </div>
        </div>

        <div className="ac-tabs" role="group" aria-label="Bill status">
          {TABS.map(([value, label]) => (
            <button key={value} className={status === value ? "on" : ""} onClick={() => setStatus(value)}>
              {label}
              {value === "sent" && <span className="ac-count">{waiting}</span>}
            </button>
          ))}
        </div>

        <div className="table-tools">
          <div className="search-box">
            <Search size={17} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient, card number, bill or receipt number..."
              aria-label="Search bills"
            />
          </div>

          <div className="select-wrap">
            <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by service">
              {TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <ChevronDown size={15} />
          </div>
        </div>

        {error && <div className="empty-table" role="alert">{error}</div>}
        {loading && items.length === 0 && !error && <div className="empty-table">Loading bills...</div>}
        {!loading && !error && items.length === 0 && <div className="empty-table">No bills in this tab.</div>}

        {!error && items.length > 0 && (
          <div className="table-scroll">
            <table className="patient-table">
              <thead>
                <tr>
                  <th>Bill</th>
                  <th>Patient</th>
                  <th>From</th>
                  <th>Amount (Birr)</th>
                  <th>{status === "verified" ? "Paid" : "Sent"}</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {items.map((b) => (
                  <tr key={b.id}>
                    <td>#{b.id}{b.receipt_number && <><br /><small className="muted">{b.receipt_number}</small></>}</td>

                    <td>
                      <strong>{billPatient(b)}</strong>
                      <br />
                      <small className="muted">{b.patient?.card_number}</small>
                    </td>

                    <td>
                      <span className={`ac-chip ${b.type}`}>{BILL_TYPE[b.type]}</span>
                      <br />
                      <small className="muted">{b.sender?.name}</small>
                    </td>

                    <td><strong>{money(b.amount)}</strong></td>
                    <td>{whenText(status === "verified" ? b.paid_at : b.sent_at)}</td>

                    <td>
                      <button className="button button-small" onClick={() => { setOpenId(b.id); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                        {b.status === "sent" ? "Open and verify" : "Open"}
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
