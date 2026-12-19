import { request, withQuery } from "./http";

// Every call the receptionist screens make to Laravel.
export const receptionApi = {
  me:                 ()                => request("GET", "/user"),
  summary:            ()                => request("GET", "/reception/summary"),
  departments:        ()                => request("GET", "/reception/departments"),
  doctors:            ()                => request("GET", "/reception/doctors"),

  patients:           (search)          => request("GET", withQuery("/reception/patients", { search })),
  registerPatient:    (form)            => request("POST", "/reception/patients", form),
  updatePatient:      (id, form)        => request("PUT", `/reception/patients/${id}`, form),
  deletePatient:      (id)              => request("DELETE", `/reception/patients/${id}`),
  recordArrival:      (id, complaint, departmentId) => request("POST", `/reception/patients/${id}/arrival`, { complaint, department_id: departmentId }),

  appointments:       (range)           => request("GET", withQuery("/reception/appointments", { range })),
  bookAppointment:    (form)            => request("POST", "/reception/appointments", form),
  markArrived:        (id)              => request("PATCH", `/reception/appointments/${id}/arrive`),
  cancelAppointment:  (id)              => request("PATCH", `/reception/appointments/${id}/cancel`),

  visits:             ()                => request("GET", "/reception/visits"),
  emergency:          (form)            => request("POST", "/reception/emergencies", form),
};
