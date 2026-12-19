import {
  CalendarDays,
  ClipboardList,
  FileText,
  FlaskConical,
  LayoutDashboard,
  Pill,
  Settings,
  Stethoscope,
  Users,
} from "lucide-react";

// [label, icon] for each item in the doctor sidebar.
export const doctorNavigation = [
  ["Dashboard",     LayoutDashboard],
  ["Patient Queue", Users],
  ["Appointments",  CalendarDays],
  ["Consultation",  Stethoscope],
  ["Lab Results",   FlaskConical],
  ["Lab Requests",  ClipboardList],
  ["Prescriptions", Pill],
  ["Medical Records", FileText],
  ["Settings",      Settings],
];
