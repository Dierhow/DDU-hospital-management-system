// How a laboratory request looks on screen.
export function labStatus(request) {
  if (request.status !== "completed") {
    if (request.status === "requested" && request.payment_status !== "paid") {
      return { label: "Waiting for payment", className: "status-waiting" };
    }
    if (request.status === "rejected") return { label: "Specimen rejected, collecting again", className: "status-abnormal" };
    if (request.status === "resulted") return { label: "Result being verified", className: "status-waiting" };
    if (request.status === "collected") return { label: "Specimen collected", className: "status-in-consultation" };
    return { label: "Requested", className: "status-waiting" };
  }

  if (request.is_critical) return { label: "Critical", className: "status-abnormal" };
  if (request.is_abnormal) return { label: "Abnormal", className: "status-abnormal" };
  return { label: "Normal", className: "status-completed" };
}

// The registered patient's name, or the name typed for an unregistered emergency.
export function labPatientName(request) {
  return request.patient?.name ?? request.visit?.emergency_name ?? "Unknown patient";
}
