import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Printer, Search } from "lucide-react";

import "../styles/accountant-workspace.css";

import Receipt from "../components/Receipt";
import { accountantApi } from "../services/accountantApi";
import { BILL_TYPE, METHOD, billPatient, whenText } from "../data/billing";
import { money } from "../data/medicineStatus";

const RANGES = [
  ["today", "Today"],
  ["7d", "Last 7 days"],
  ["30d", "Last 30 days"],
  ["all", "All time"],
];

// Every verified payment, with its receipt.
export default function AccountantPayments() {
  const [range, setRange] = useState("today");
  const [method, setMethod] = useState("");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(async () => {
      setLoading(true);

      try {
        const data = await accountantApi.bills({ status: "verified", range, search: search.trim() });
        if (!cancelled) { setItems(data); setError(""); }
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
  }, [range, search]);

  const shown = useMemo(() => items.filter((b) => !method || b.payment_method === method), [items, method]);
  const total = shown.reduce((sum, b) => sum + b.amount, 0);

  return (
    <>
      {/* Receipt */}
      {receipt && (
        <section className="panel consultation-panel admin-form-panel">
          <Receipt bill={receipt} />

          <div className="form-footer" style={{ marginTop: 16 }}>
            <button className="button button-light" onClick={() => setReceipt(null)}>Close</button>

            <button className="button button-primary" onClick={() => window.print()}>
              <Printer size={16} /> Print receipt
            </button>
          </div>
        </section>
      )}

      <section className="panel">

        <div className="panel-heading">
          <div>
            <h2>Payments</h2>
            <p>Verified payments and their receipts.</p>
          </div>

          <div style={{ textAlign: "right" }}>
            <small className="muted">{shown.length} payment{shown.length === 1 ? "" : "s"}</small>
            <div style={{ fontSize: 20, fontWeight: 700, color: "#26394d" }}>{money(total)} Birr</div>
          </div>
        </div>

        <div className="ac-tabs" role="group" aria-label="Period">
          {RANGES.map(([value, label]) => (
            <button key={value} className={range === value ? "on" : ""} onClick={() => setRange(value)}>{label}</button>
          ))}
        </div>

        <div className="table-tools">
          <div className="search-box">
            <Search size={17} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient, card number or receipt number..."
              aria-label="Search payments"
            />
          </div>

          <div className="select-wrap">
            <select value={method} onChange={(e) => setMethod(e.target.value)} aria-label="Filter by payment method">
              <option value="">All methods</option>
              <option value="cash">Cash</option>
              <option value="bank">Bank transfer</option>
              <option value="mobile">Mobile money</option>
            </select>
            <ChevronDown size={15} />
          </div>
        </div>

        {error && <div className="empty-table" role="alert">{error}</div>}
        {loading && items.length === 0 && !error && <div className="empty-table">Loading payments...</div>}
        {!loading && !error && shown.length === 0 && <div className="empty-table">No payments in this period.</div>}

        {!error && shown.length > 0 && (
          <div className="table-scroll">
            <table className="patient-table">
              <thead>
                <tr>
                  <th>Receipt</th>
                  <th>Patient</th>
                  <th>Service</th>
                  <th>Method</th>
                  <th>Amount (Birr)</th>
                  <th>Paid</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {shown.map((b) => (
                  <tr key={b.id}>
                    <td>{b.receipt_number}</td>

                    <td>
                      <strong>{billPatient(b)}</strong>
                      <br />
                      <small className="muted">{b.patient?.card_number}</small>
                    </td>

                    <td><span className={`ac-chip ${b.type}`}>{BILL_TYPE[b.type]}</span></td>
                    <td>{METHOD[b.payment_method] ?? "-"}</td>
                    <td><strong>{money(b.amount)}</strong></td>

                    <td>
                      {whenText(b.paid_at)}
                      <br />
                      <small className="muted">{b.recorder?.name}</small>
                    </td>

                    <td>
                      <button className="button button-small" onClick={() => { setReceipt(b); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                        <Printer size={13} /> Receipt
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
