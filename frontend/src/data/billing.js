// Words and helpers for bills, used by the accountant screens.

export const BILL_TYPE = { pharmacy: "Pharmacy", lab: "Laboratory" };
export const METHOD = { cash: "Cash", bank: "Bank transfer", mobile: "Mobile money", other: "Other" };

// Registered patient, or the name typed for an unregistered emergency.
export function billPatient(bill) {
  return bill.patient?.name ?? bill.visit?.emergency_name ?? "Unknown patient";
}

export function whenText(value) {
  return value ? new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "-";
}
