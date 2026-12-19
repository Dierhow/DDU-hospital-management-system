import { request, withQuery } from "./http";

// Every call the accountant screens make to Laravel.
export const accountantApi = {
  me:         ()            => request("GET", "/user"),
  summary:    ()            => request("GET", "/accountant/summary"),
  financials: (range)       => request("GET", withQuery("/accountant/financials", { range })),

  // params: { status: "sent" | "verified" | "rejected", type, search, range }
  bills:      (params = {}) => request("GET", withQuery("/accountant/bills", params)),
  bill:       (id)          => request("GET", `/accountant/bills/${id}`),

  // form: { payment_method: "cash" | "bank" | "mobile", payment_reference }
  verify:     (id, form)    => request("POST", `/accountant/bills/${id}/verify`, form),
  reject:     (id, reason)  => request("POST", `/accountant/bills/${id}/reject`, { reason }),
};
