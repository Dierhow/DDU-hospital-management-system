import { AlertTriangle, FlaskConical, LayoutDashboard, Receipt, Settings, Tag } from "lucide-react";

// [label, icon] for each item in the laboratory sidebar.
export const labNavigation = [
  ["Dashboard",        LayoutDashboard],
  ["Billing",          Receipt],
  ["Worklist",         FlaskConical],
  ["Critical results", AlertTriangle],
  ["Test prices",      Tag],
  ["Settings",         Settings],
];
