import { Bell, LayoutDashboard, Package, Pill, Settings } from "lucide-react";

// [label, icon] for each item in the pharmacist sidebar.
export const pharmacyNavigation = [
  ["Dashboard",     LayoutDashboard],
  ["Prescriptions", Pill],
  ["Inventory",     Package],
  ["Notifications", Bell],
  ["Settings",      Settings],
];
