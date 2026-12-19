// How a visit's status and priority look on screen.
export const VISIT_STATUS = {
  waiting_triage:  { label: "Waiting for triage", className: "status-waiting" },
  in_queue:        { label: "In OPD queue",       className: "status-in-consultation" },
  in_consultation: { label: "With doctor",        className: "status-in-consultation" },
  awaiting_results: { label: "Waiting for lab results", className: "status-waiting" },
  completed:       { label: "Completed",          className: "status-completed" },
  cancelled:       { label: "Cancelled",          className: "status-deactivated" },
};

export const PRIORITY_LABEL = { emergency: "Emergency", urgent: "Urgent", routine: "Routine" };
export const PRIORITY_CLASS = { emergency: "priority-emergency", urgent: "priority-urgent", routine: "priority-normal" };

// Registered patient, or the name typed for an emergency.
export function visitName(visit) {
  return visit.patient?.name ?? visit.emergency_name ?? "Unknown patient";
}

export function waitingMinutes(value) {
  return Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 60000));
}

export function timeOf(value) {
  return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
