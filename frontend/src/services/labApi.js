import { request, withQuery } from "./http";

// Every call the laboratory screens make to Laravel.
export const labApi = {
  me:          ()                  => request("GET", "/user"),
  summary:     ()                  => request("GET", "/lab/summary"),
  notifications: ()                => request("GET", "/lab/notifications"),

  // stage = "collect" | "processing" | "verify" | "released"
  requests:    (stage, search)     => request("GET", withQuery("/lab/requests", { stage, search })),
  critical:    ()                  => request("GET", "/lab/critical"),

  collect:     (id, specimens)     => request("POST", `/lab/requests/${id}/collect`, { specimens }),
  reject:      (id, reason)        => request("POST", `/lab/requests/${id}/reject`, { reason }),
  saveResult:  (id, form)          => request("POST", `/lab/requests/${id}/result`, form),
  verify:      (id)                => request("POST", `/lab/requests/${id}/verify`),
  communicate: (id, to)            => request("POST", `/lab/requests/${id}/communicate`, { to }),

  // Billing: the laboratory bills the tests through the accountant
  billing:       (stage, search)   => request("GET", withQuery("/lab/billing", { stage, search })),
  billingDetail: (id)              => request("GET", `/lab/billing/${id}`),
  sendBill:      (id)              => request("POST", `/lab/billing/${id}/bill`),

  // Price list
  tests:         ()                => request("GET", "/lab/tests"),
  saveTestPrice: (id, price)       => request("PUT", `/lab/tests/${id}`, { price }),
};
