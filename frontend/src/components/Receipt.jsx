import "../styles/accountant-workspace.css";

import { BILL_TYPE, METHOD, billPatient, whenText } from "../data/billing";
import { money } from "../data/medicineStatus";

// A payment receipt. The Print button (outside this component) prints only this.
export default function Receipt({ bill }) {
  return (
    <div className="ac-receipt">

      <header>
        <h3>DIRE DAWA UNIVERSITY GENERAL HOSPITAL</h3>
        <h4>PAYMENT RECEIPT</h4>
      </header>

      <dl>
        <dt>Receipt number</dt>   <dd>{bill.receipt_number}</dd>
        <dt>Date paid</dt>        <dd>{whenText(bill.paid_at)}</dd>
        <dt>Patient</dt>          <dd>{billPatient(bill)}{bill.patient?.card_number ? ` (${bill.patient.card_number})` : ""}</dd>
        <dt>Service</dt>          <dd>{BILL_TYPE[bill.type] ?? bill.type}</dd>
        <dt>Payment method</dt>   <dd>{METHOD[bill.payment_method] ?? "-"}{bill.payment_reference ? ` · ${bill.payment_reference}` : ""}</dd>
      </dl>

      <table>
        <thead>
          <tr>
            <th>Item</th>
            <th className="right">Qty</th>
            <th className="right">Price</th>
            <th className="right">Total</th>
          </tr>
        </thead>

        <tbody>
          {bill.items.map((item) => (
            <tr key={item.id}>
              <td>{item.description}</td>
              <td className="right">{item.quantity}</td>
              <td className="right">{money(item.unit_price)}</td>
              <td className="right">{money(item.line_total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="sum">
        <span>Total paid</span>
        <span>{money(bill.amount)} Birr</span>
      </div>

      <footer>
        Received by {bill.recorder?.name ?? "the hospital cashier"}. Thank you.
      </footer>

    </div>
  );
}
