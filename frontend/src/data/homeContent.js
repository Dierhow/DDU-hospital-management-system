import {
  Activity,
  CalendarCheck,
  FlaskConical,
  HeartPulse,
  Pill,
  Repeat,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";

// ==========================================================
// HOME PAGE CONTENT
// Change the words here. The page updates by itself.
// Lines marked  REPLACE  are examples: put your real details.
// ==========================================================

export const HOSPITAL = {
  name: "Dire Dawa University General Hospital",
  short: "DDU Hospital",
  line: "Compassionate care for Dire Dawa and the region",

  // Dire Dawa University logo stored in the public folder.
  logo: "/ddu-logo.png",

  phone: "+251 00 000 0000",            // REPLACE
  emergencyPhone: "+251 911 671 216",   // REPLACE
  email: "DireDawahospital@gmail.com",            // REPLACE
  address: "Dire Dawa, Ethiopia",       // REPLACE with the street and the area

  hours: [                              // REPLACE with the real hours
    ["Emergency", "Open 24 hours, every day"],
    ["Outpatient clinics (OPD)", "Monday to Friday, 8:00 to 17:00"],
    ["Laboratory and pharmacy", "Monday to Saturday, 8:00 to 17:00"],
  ],
};

// ---------- The links in the header ----------
export const NAV = [
  ["Home", "#home"],
  ["About", "#about"],
  ["Services", "#services"],
  ["Departments", "#departments"],
  ["Contact", "#contact"],
];

// ---------- The three big slides ----------
// Hospital photos are served from the public folder.
export const SLIDES = [
  {
    image: "/ddu-nurse-patient.png",
    badge: "Welcome to DDU Hospital",
    title: "We Provide the Best Medical and Health Care Services",
    text: "Skilled doctors, nurses and laboratory staff working together for every patient in Dire Dawa.",
  },
  {
    image: "/ddu-doctor-consultation.png",
    badge: "Emergency care that never waits",
    title: "Every Emergency Is Seen Immediately",
    text: "Our triage puts the sickest patients first, before registration and paperwork.",
  },
  {
    image: "/ddu-care-team.png",
    badge: "Your care, connected",
    title: "One Connected Team, From the Front Desk to the Pharmacy",
    text: "Your records, tests and medicines are linked, so you never have to repeat yourself.",
  },
];

// ---------- Numbers under the About text ----------
export const HIGHLIGHTS = [
  { value: "10", label: "Departments" },
  { value: "24/7", label: "Emergency care" },       // REPLACE if different
  { value: "On site", label: "Laboratory and pharmacy" },
  { value: "Digital", label: "Patient records" },
];

export const ABOUT = {
  eyebrow: "About us",
  title: "A hospital built around the patient",
  text: [
    "Dire Dawa University General Hospital serves the people of Dire Dawa and the surrounding region with outpatient, emergency, laboratory and pharmacy services.",
    "Every department works from one connected system. When you arrive, you are registered, assessed by a nurse, seen by a doctor, and your tests and medicines follow you through the hospital.",
  ],
  points: [
    "Triage first: the most urgent patients are seen first",
    "Doctors work in their own departments and refer you when you need a specialist",
    "Laboratory results and prescriptions reach your doctor directly",
    "Clear bills and printed receipts for every payment",
  ],
  image: "/ddu-doctor-consultation.png",
};

export const SERVICES = [
  { icon: HeartPulse,   title: "Emergency care",       text: "Immediate assessment and treatment for urgent cases, without waiting for registration." },
  { icon: Stethoscope,  title: "Outpatient clinics",   text: "Consultations with doctors in every department, with a diagnosis and a clear treatment plan." },
  { icon: FlaskConical, title: "Laboratory",           text: "Blood, urine, stool and other tests, checked and verified before they reach your doctor." },
  { icon: Pill,         title: "Pharmacy",             text: "Medicines dispensed from our own pharmacy, with prices set and shown before you pay." },
  { icon: Repeat,       title: "Specialist referral",  text: "Your doctor refers you to the right department, and your record goes with you." },
  { icon: CalendarCheck,title: "Follow-up visits",     text: "Appointments are booked for you, so your care continues after you go home." },
];

// The same departments that doctors are assigned to in the system.
export const DEPARTMENTS = [
  "General OPD",
  "Internal Medicine",
  "Pediatrics",
  "Surgery",
  "Gynecology and Obstetrics",
  "Orthopedics",
  "ENT",
  "Ophthalmology",
  "Dermatology",
  "Psychiatry",
];

// ---------- How a visit works (it follows the hospital system) ----------
export const JOURNEY = [
  { title: "Reception",     text: "We register you, or find your record, and note why you came." },
  { title: "Triage",        text: "A nurse checks your vital signs and decides how urgent your case is." },
  { title: "Doctor",        text: "The doctor examines you and decides on tests, medicines or a referral." },
  { title: "Lab and pharmacy", text: "Tests and medicines are prepared once the bill is confirmed." },
  { title: "Payment and follow-up", text: "You pay at the cashier, get a receipt, and a return visit if needed." },
];

// ---------- The care team ----------
export const TEAMS = [
  { icon: Stethoscope,  title: "Doctors",            text: "Specialists in every department." },
  { icon: Activity,     title: "Nurses",             text: "Triage and care around the clock." },
  { icon: FlaskConical, title: "Laboratory staff",   text: "Accurate, verified results." },
  { icon: Pill,         title: "Pharmacists",        text: "Safe and correct medicines." },
];

// ---------- Real doctors (optional) ----------
// Leave this list empty and the "Meet our doctors" section is hidden.
// Add one line for each doctor, and put the photo in public/images/.
export const DOCTORS = [
  // { name: "Dr. Full Name", role: "Pediatrician", department: "Pediatrics", photo: "/images/dd-doctor-1.jpg" },
];

export const FAQ = [
  {
    q: "How do I get an appointment?",
    a: "Call the hospital or visit the reception desk. The receptionist will register you, or find your record, and book the doctor and the time.",
  },
  {
    q: "What should I bring on my first visit?",
    a: "Bring your identity card and any earlier medical papers or medicines you use. If you already have a hospital card number, bring it.",
  },
  {
    q: "Do emergencies have to wait?",
    a: "No. An emergency is taken straight to a doctor. Registration and payment are completed afterwards.",
  },
  {
    q: "When do I pay?",
    a: "The pharmacy and the laboratory send your bill to the cashier. After the cashier confirms your payment you receive a receipt, and your medicines or tests continue.",
  },
];

export const WHY = [
  { icon: ShieldCheck, text: "Your records are kept private and secure" },
  { icon: Users,       text: "A connected team that shares your information" },
];
