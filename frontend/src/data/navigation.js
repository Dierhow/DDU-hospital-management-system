import {
  CalendarDays,
  ClipboardList,
  FlaskConical,
  LayoutDashboard,
  Pill,
  Settings,
  Users,
} from "lucide-react";

// [label, icon] for each sidebar item.
export const navigation = [
  ["Dashboard",       LayoutDashboard],
  ["Patient Queue",   Users],
  ["Appointments",    CalendarDays],
  ["Medical Records", ClipboardList],
  ["Laboratory",      FlaskConical],
  ["Prescriptions",   Pill],
  ["Settings",        Settings],
];
