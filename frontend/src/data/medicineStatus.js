// Money, expiry dates and stock status, used by every pharmacy screen.

export const money = (value) =>
  Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Days until a "YYYY-MM-DD" date. Negative = already past.
export function daysLeft(expiry) {
  if (!expiry) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Math.round((new Date(`${expiry}T00:00:00`) - today) / 86400000);
}

// Flags shown in the stock table: Expired, "X days left", Low, Out of stock.
export function medicineFlags(medicine) {
  const flags = [];
  const days = daysLeft(medicine.expiry_date);

  if (days !== null && days < 0) flags.push({ label: "Expired", tone: "bad" });
  else if (days !== null && days <= 30) flags.push({ label: days === 0 ? "Expires today" : `${days} days left`, tone: "warn" });

  if (medicine.stock === 0) flags.push({ label: "Out of stock", tone: "bad" });
  else if (medicine.stock <= medicine.low_stock_level) flags.push({ label: "Low", tone: "warn" });

  return flags;
}

// Stock status of ONE prescribed medicine: in stock, short, expired or not stocked.
export function lineStock(medicine, quantity) {
  if (!medicine) return { label: "Not stocked", tone: "bad" };

  const days = daysLeft(medicine.expiry_date);

  if (days !== null && days < 0) return { label: "Expired", tone: "bad" };
  if (medicine.stock <= 0) return { label: "Out of stock", tone: "bad" };
  if (medicine.stock < quantity) return { label: `Short: only ${medicine.stock}`, tone: "warn" };

  return { label: `In stock (${medicine.stock})`, tone: "good" };
}

// What a prescription line is doing, in plain words.
export const LINE_STATUS = {
  pending:       { label: "New",                  tone: "warn" },
  bill_rejected: { label: "Bill rejected",        tone: "bad" },
  billed:        { label: "Sent to accountant",   tone: "warn" },
  paid:          { label: "Paid, ready",          tone: "good" },
  dispensed:     { label: "Dispensed",            tone: "good" },
  rejected:      { label: "Rejected",             tone: "bad" },
  unavailable:   { label: "Not available",        tone: "bad" },
};
