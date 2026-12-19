import { AlertTriangle, CheckCircle2, Clock, Package, Pill, Receipt } from "lucide-react";

// Every kind of pharmacy notification: its icon, its group and where it leads.
//   group  = tab on the Notifications page
//   target = "Inventory" or "Prescriptions"
export const PHARMACY_KINDS = {
  med_expired:   { icon: AlertTriangle, group: "Medicines",     target: "Inventory" },
  med_expiring:  { icon: Clock,         group: "Medicines",     target: "Inventory" },
  med_low:       { icon: Package,       group: "Medicines",     target: "Inventory" },
  rx_new:        { icon: Pill,          group: "Prescriptions", target: "Prescriptions" },
  bill_verified: { icon: CheckCircle2,  group: "Bills",         target: "Prescriptions" },
  bill_rejected: { icon: AlertTriangle, group: "Bills",         target: "Prescriptions" },
  bill_waiting:  { icon: Receipt,       group: "Bills",         target: "Prescriptions" },
};
