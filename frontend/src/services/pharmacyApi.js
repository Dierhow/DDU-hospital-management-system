import { request, withQuery } from "./http";

// Every call the pharmacist screens make to Laravel.
export const pharmacyApi = {
  me:             ()                 => request("GET", "/user"),
  summary:        ()                 => request("GET", "/pharmacy/summary"),
  notifications:  ()                 => request("GET", "/pharmacy/notifications"),

  // stage = "new" | "waiting" | "ready" | "dispensed" | "rejected"
  prescriptions:  (stage, search)    => request("GET", withQuery("/pharmacy/prescriptions", { stage, search })),
  prescription:   (id)               => request("GET", `/pharmacy/prescriptions/${id}`),
  sendBill:       (id, lines)        => request("POST", `/pharmacy/prescriptions/${id}/bill`, { lines }),
  reject:         (id, reason)       => request("POST", `/pharmacy/prescriptions/${id}/reject`, { reason }),
  dispense:       (id)               => request("POST", `/pharmacy/prescriptions/${id}/dispense`),

  // filter = "low" | "expiring" | "expired"
  medicines:      (params = {})      => request("GET", withQuery("/pharmacy/medicines", params)),
  addMedicine:    (form)             => request("POST", "/pharmacy/medicines", form),
  updateMedicine: (id, form)         => request("PUT", `/pharmacy/medicines/${id}`, form),
  deleteMedicine: (id)               => request("DELETE", `/pharmacy/medicines/${id}`),
};
