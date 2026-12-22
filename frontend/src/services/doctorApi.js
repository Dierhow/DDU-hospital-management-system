import { request, withQuery } from "./http";

function appointmentId(id) {
  const value = String(id ?? "");
  if (!/^[1-9]\d*$/.test(value)) {
    throw new Error("This appointment has no valid ID. Refresh the appointment list and try again.");
  }
  return value;
}

// Every call the doctor screens make to Laravel.
export const doctorApi = {
  me:             ()          => request("GET", "/user"),
  summary:        ()          => request("GET", "/doctor/summary"),
  notifications:  ()          => request("GET", "/doctor/notifications"),

  queue:          ()          => request("GET", "/doctor/queue"),
  callPatient:    (visitId)   => request("POST", `/doctor/queue/${visitId}/call`),
  appointments:   ()          => request("GET", "/doctor/appointments"),
  viewAppointment: (id)       => request("POST", `/doctor/appointments/${appointmentId(id)}/view`),

  labTests:       ()          => request("GET", "/doctor/lab-tests"),
  departments:    ()          => request("GET", "/doctor/departments"),

  // Awaiting laboratory requests are shown in the Lab Results workspace.
  consultations:  (status)    => request("GET", withQuery("/doctor/consultations", { status })),
  consultation:   (id)        => request("GET", `/doctor/consultations/${id}`),
  saveConsultation: (id, body) => request("PUT", `/doctor/consultations/${id}`, body),
  resume:         (id)        => request("POST", `/doctor/consultations/${id}/resume`),
  revisePrescription: (id, prescriptions) => request("PUT", `/doctor/consultations/${id}/prescriptions`, { prescriptions }),

  labRequests:    ()          => request("GET", "/doctor/lab-requests"),
  reviewLab:      (id)        => request("POST", `/doctor/lab-requests/${id}/review`),
  createLabPrescription: (id, body) => request("POST", `/doctor/lab-requests/${id}/prescriptions`, body),
  prescriptions:  ()          => request("GET", "/doctor/prescriptions"),
  medicalRecords: (search)    => request("GET", withQuery("/doctor/medical-records", { search })),
  medicalRecord:  (patientId) => request("GET", `/doctor/medical-records/${patientId}`),
};
