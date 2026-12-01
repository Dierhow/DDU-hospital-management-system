// ==========================================================
// TRIAGE HELP
// These limits are a simple aid for ADULT patients. The nurse always
// decides the priority and follows the hospital's own triage protocol.
// Change the numbers here to match that protocol.
// ==========================================================

// The vital sign boxes on the triage form.
export const VITAL_FIELDS = [
  { key: "temperature",      label: "Temperature (°C)",        step: "0.1", min: 30,  max: 45 },
  { key: "systolic",         label: "Blood pressure, upper",   step: "1",   min: 50,  max: 260 },
  { key: "diastolic",        label: "Blood pressure, lower",   step: "1",   min: 30,  max: 160 },
  { key: "pulse",            label: "Pulse (beats / min)",     step: "1",   min: 20,  max: 250 },
  { key: "respiratory_rate", label: "Breathing (per min)",     step: "1",   min: 5,   max: 80 },
  { key: "spo2",             label: "Oxygen SpO₂ (%)",         step: "1",   min: 50,  max: 100 },
  { key: "weight_kg",        label: "Weight (kg)",             step: "0.1", min: 1,   max: 400 },
  { key: "pain_score",       label: "Pain (0 to 10)",          step: "1",   min: 0,   max: 10 },
];

// "danger" = could need emergency care, "warn" = needs attention soon.
const LIMITS = {
  temperature:      { danger: (v) => v >= 40 || v < 35,    warn: (v) => v >= 38 },
  systolic:         { danger: (v) => v >= 180 || v < 90,   warn: (v) => v >= 160 || v < 100 },
  pulse:            { danger: (v) => v > 130 || v < 40,    warn: (v) => v > 110 || v < 50 },
  respiratory_rate: { danger: (v) => v > 30 || v < 8,      warn: (v) => v > 22 || v < 10 },
  spo2:             { danger: (v) => v < 90,               warn: (v) => v < 94 },
  pain_score:       { danger: (v) => v >= 9,               warn: (v) => v >= 7 },
};

// "danger", "warn" or null for one vital sign.
export function vitalFlag(key, rawValue) {
  if (rawValue === "" || rawValue === null || rawValue === undefined) return null;

  const value = Number(rawValue);
  const limit = LIMITS[key];

  if (!limit || Number.isNaN(value)) return null;
  if (limit.danger(value)) return "danger";
  if (limit.warn(value)) return "warn";
  return null;
}

// Suggested priority from the vital signs, or null when no suggestion is made.
// No suggestion for children (use the pediatric protocol) or when nothing is measured.
export function suggestPriority(vitals, age) {
  if (age !== null && age !== undefined && age < 15) return null;

  // only the vital signs the nurse actually entered
  const entered = Object.keys(LIMITS).filter(
    (key) => vitals[key] !== "" && vitals[key] !== null && vitals[key] !== undefined
  );

  if (entered.length === 0) return null;

  const flags = entered.map((key) => vitalFlag(key, vitals[key]));

  if (flags.includes("danger")) return "emergency";
  if (flags.includes("warn")) return "urgent";
  return "routine";
}

// "BP 150/95 · Pulse 98 · SpO₂ 95%"  from a saved triage row.
export function vitalsSummary(triage) {
  if (!triage) return "Not triaged yet";

  const parts = [];
  if (triage.temperature !== null) parts.push(`Temp ${triage.temperature}`);
  if (triage.systolic !== null) parts.push(`BP ${triage.systolic}/${triage.diastolic}`);
  if (triage.pulse !== null) parts.push(`Pulse ${triage.pulse}`);
  if (triage.spo2 !== null) parts.push(`SpO₂ ${triage.spo2}%`);

  return parts.length ? parts.join(" · ") : "No vital signs recorded";
}
