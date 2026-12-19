import { useEffect, useState } from "react";
import { FlaskConical, Lock, Receipt, Search, Send } from "lucide-react";

import "../styles/lab-workspace.css";

import { labApi } from "../services/labApi";
import { labStatus } from "../data/labStatus";
import { money } from "../data/medicineStatus";

const STAGES = [
  ["tobill",  "To bill"],
  ["waiting", "Awaiting payment"],
  ["paid",    "Paid"],
];

const COUNT_KEY = { tobill: "to_bill", waiting: "awaiting_payment" };

const PAYMENT = {
  unbilled:      { label: "Not billed",         tone: "warn" },
  bill_rejected: { label: "Bill rejected",      tone: "bad" },
  billed:        { label: "Sent to accountant", tone: "warn" },
  paid:          { label: "Paid",               tone: "good" },
};

// ============================================================
// One patient's tests: send the bill, or see where it is
// ============================================================
function BillingDetail({ consultationId, onClose, onChanged, onMessage, onNavigate }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;

    labApi
      .billingDetail(consultationId)
      .then((result) => { if (!cancelled) { setData(result); setErrors({}); } })
      .catch((e) => { if (!cancelled) setError(e.message); });

    return () => { cancelled = true; };
  }, [consultationId, reload]);

  if (error) return <div className="notice" role="alert">{error} <button className="icon-button" onClick={onClose}>Close</button></div>;
  if (!data) return <div className="notice" role="status">Opening the tests...</div>;

  const requests = data.lab_requests;
  const has = (...s) => requests.some((r) => s.includes(r.payment_status));
  const stage = has("unbilled", "bill_rejected") ? "tobill" : has("billed") ? "waiting" : "paid";

  const name = data.patient?.name ?? data.visit?.emergency_name ?? "Unknown patient";
  const emergency = data.visit?.priority === "emergency";
  const bill = data.bill;
  const rejectedReason = requests.find((r) => r.payment_status === "bill_rejected")?.bill_rejection_reason;

  // The bill covers the tests that are not billed yet
  const billable = requests.filter((r) => ["unbilled", "bill_rejected"].includes(r.payment_status));
  const unpriced = billable.filter((r) => !(r.lab_test?.price > 0));
  const total = billable.reduce((sum, r) => sum + (r.lab_test?.price ?? 0), 0);

  async function sendBill() {
    setBusy(true);

    try {
      const result = await labApi.sendBill(consultationId);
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

  return (
    <section className="panel consultation-panel admin-form-panel">
      <div className="consultation-form">

        <div className="form-heading">
          <Receipt size={19} />
          <h2>Tests for {name}</h2>
        </div>

        <div className="lw-strip">
          <div className="grow">
            <h3>{name}</h3>
            <p>
              {data.patient
                ? `${data.patient.card_number} · ${data.patient.gender === "female" ? "Female" : "Male"}${data.patient.age !== null ? ` · ${data.patient.age} years` : ""}`
                : "Unregistered patient"}
            </p>
          </div>

          <div>
            <small className="muted">Ordered by</small>
            <p style={{ margin: "2px 0 0", color: "#26394d" }}>Dr. {data.doctor?.name ?? "-"}</p>
          </div>
        </div>

        {/* Messages */}
        {emergency && (
          <div className="lw-banner bad">
            <b>Emergency patient.</b> The tests can be collected without waiting for the payment. Send the bill afterwards.
          </div>
        )}

        {stage === "tobill" && rejectedReason && (
          <div className="lw-banner bad" role="alert">
            <b>The accountant rejected the bill:</b> {rejectedReason}. Check the prices and send it again.
          </div>
        )}

        {stage === "waiting" && (
          <div className="lw-banner warn">
            <b>Sent to the accountant.</b> Waiting for the payment to be verified. Specimens are collected after that.
          </div>
        )}

        {stage === "paid" && (
          <div className="lw-banner good">
            <b>Payment verified.</b> Collect the specimens in the Worklist.
          </div>
        )}

        {/* Tests */}
        <div className="table-scroll">
          <table className="patient-table">
            <thead>
              <tr>
                <th>Test</th>
                <th>Price (Birr)</th>
                <th>Laboratory</th>
                <th>Payment</th>
              </tr>
            </thead>

            <tbody>
              {requests.map((r) => {
                const status = labStatus(r);
                const pay = PAYMENT[r.payment_status];
                const price = ["unbilled", "bill_rejected"].includes(r.payment_status) ? r.lab_test?.price : r.unit_price;

                return (
                  <tr key={r.id}>
                    <td>
                      {r.lab_test?.name}
                      <br />
                      <small className="muted">{r.lab_test?.category}</small>
                    </td>

                    <td>{price > 0 ? money(price) : <span className="lw-chip bad">No price</span>}</td>
                    <td><span className={`status ${status.className}`}>{status.label}</span></td>
                    <td><span className={`lw-chip ${pay.tone}`}>{pay.label}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {errors.lines && <small className="field-error">{errors.lines}</small>}

        {stage === "tobill" && unpriced.length > 0 && (
          <div className="lw-banner warn">
            No price for: {unpriced.map((r) => r.lab_test?.name).join(", ")}.{" "}
            <button type="button" className="text-button" onClick={() => onNavigate("Test prices")}>Set the prices →</button>
          </div>
        )}

        {stage === "tobill" && (
          <div className="lw-total">Total to bill <strong>{money(total)} Birr</strong></div>
        )}

        {stage !== "tobill" && bill && (
          <div className="lw-total">Bill <strong>{money(bill.amount)} Birr</strong></div>
        )}

        <div className="form-footer">
          <button type="button" className="button button-light" onClick={onClose}>Close</button>

          {stage === "tobill" && (
            <button type="button" className="button button-primary" onClick={sendBill} disabled={busy || unpriced.length > 0}>
              <Send size={16} /> {busy ? "Sending..." : "Send bill to accountant"}
            </button>
          )}

          {stage === "waiting" && (
            <button type="button" className="button button-light" disabled>
              <Lock size={15} /> Specimens locked: waiting for payment
            </button>
          )}

          {stage === "paid" && (
            <button type="button" className="button button-primary" onClick={() => onNavigate("Worklist")}>
              <FlaskConical size={16} /> Go to the Worklist
            </button>
          )}
        </div>

      </div>

    </section>
  );
}

// ============================================================
// The list
// ============================================================
export default function LabBilling({ target, onTargetClosed, onMessage, onNavigate }) {
  const [stage, setStage] = useState("tobill");
  const [openId, setOpenId] = useState(null);
  const [search, setSearch] = useState("");
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const activeOpenId = target ?? openId;

  function closeDetail() {
    setOpenId(null);
    onTargetClosed?.();
  }

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(async () => {
      setLoading(true);

      try {
        const [list, summary] = await Promise.all([labApi.billing(stage, search.trim()), labApi.summary()]);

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
      {activeOpenId && (
        <BillingDetail
          key={activeOpenId}
          consultationId={activeOpenId}
          onClose={closeDetail}
          onChanged={() => setReload((k) => k + 1)}
          onMessage={onMessage}
          onNavigate={onNavigate}
        />
      )}

      <section className="panel">

        <div className="panel-heading">
          <div>
            <h2>Billing</h2>
            <p>Send each patient's tests to the accountant. Specimens are collected after the payment is verified.</p>
          </div>
        </div>

        <div className="lw-tabs" role="group" aria-label="Stage">
          {STAGES.map(([value, label]) => (
            <button key={value} className={stage === value ? "on" : ""} onClick={() => setStage(value)}>
              {label}
              {COUNT_KEY[value] && <span className="lw-count">{counts[COUNT_KEY[value]] ?? 0}</span>}
            </button>
          ))}
        </div>

        <div className="table-tools">
          <div className="search-box">
            <Search size={17} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient name or card number..."
              aria-label="Search billing"
            />
          </div>
        </div>

        {error && <div className="empty-table" role="alert">{error}</div>}
        {loading && items.length === 0 && !error && <div className="empty-table">Loading...</div>}
        {!loading && !error && items.length === 0 && <div className="empty-table">Nothing in this tab.</div>}

        {!error && items.length > 0 && (
          <div className="table-scroll">
            <table className="patient-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Tests</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {items.map((c) => (
                  <tr key={c.id} className={c.visit?.priority === "emergency" ? "lw-urgent" : ""}>

                    <td>
                      <strong>{c.patient?.name ?? c.visit?.emergency_name ?? "Unknown patient"}</strong>
                      <br />
                      <small className="muted">{c.patient?.card_number}</small>
                      {c.visit?.priority === "emergency" && <><br /><span className="lw-chip bad">Emergency</span></>}
                    </td>

                    <td>Dr. {c.doctor?.name}</td>

                    <td>
                      {c.lab_requests.length} test{c.lab_requests.length === 1 ? "" : "s"}
                      <br />
                      <small className="muted">{c.lab_requests.map((r) => r.lab_test?.name).slice(0, 2).join(", ")}{c.lab_requests.length > 2 ? "..." : ""}</small>
                    </td>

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
