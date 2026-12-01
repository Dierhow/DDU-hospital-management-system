import { request, withQuery } from "./http";

// Every call the nurse screens make to Laravel.
export const nurseApi = {
  me:         ()              => request("GET", "/user"),
  summary:    ()              => request("GET", "/nurse/summary"),

  // scope = "waiting" (to be triaged) or "care" (in the OPD queue / with a doctor)
  visits:     (scope)         => request("GET", withQuery("/nurse/visits", { scope })),

  saveTriage: (id, form)      => request("POST", `/nurse/visits/${id}/triage`, form),
  addNote:    (id, note)      => request("POST", `/nurse/visits/${id}/notes`, { note }),
  escalate:   (id, reason)    => request("POST", `/nurse/visits/${id}/escalate`, { reason }),
};
