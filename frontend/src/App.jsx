import { useAuth } from "./auth/useAuth";

import "./index.css";
import "./styles/header.css";
import "./styles/dialog.css";
import "./styles/reports.css";
import "./styles/admin.css";
import "./styles/auth.css";

import AdminApp from "./pages/AdminApp";
import ReceptionApp from "./pages/ReceptionApp";
import NurseApp from "./pages/NurseApp";
import DoctorApp from "./pages/DoctorApp";
import LabApp from "./pages/LabApp";
import PharmacyApp from "./pages/PharmacyApp";
import AccountantApp from "./pages/AccountantApp";
import AdminSignup from "./pages/AdminSignup";
import RoleHome from "./pages/RoleHome";
import Login from "./pages/Login";
import HomePage from "./pages/HomePage";

// Each role has its own workspace. Roles without one yet see RoleHome.
const ROLE_APPS = {
  admin: AdminApp,
  receptionist: ReceptionApp,
  nurse: NurseApp,
  doctor: DoctorApp,
  laboratory: LabApp,
  pharmacist: PharmacyApp,
  accountant: AccountantApp,
};

export default function App() {
  const { user, isLoading = false, logout } = useAuth();

  // The administrator sign-up page is opened by its address.
  const currentPath = window.location.pathname.toLowerCase().replace(/\/+$/, "");
  const isAdminSignup = ["/admin-signup", "/adminsignup", "/signup"].includes(currentPath);

  async function handleLogout() {
    await logout();
  }

  // The public landing page does not need to wait for session validation.
  const isHome = currentPath === "" || currentPath === "/" || currentPath === "/home";
  if (isHome) return <HomePage />;

  // The administrator sign-up page is opened by its address.
  if (isAdminSignup) return <AdminSignup />;

  // 1) Waiting for the saved session to be checked
  if (isLoading) {
    return (
      <main className="session-loading" role="status">
        Checking your secure session...
      </main>
    );
  }

  // 2) Public pages
  if (!user) {
    return <Login />;
  }

  // 3) Signed in: show the workspace of the user's role
  const RoleApp = ROLE_APPS[String(user.role).toLowerCase()];

  if (RoleApp) return <RoleApp user={user} onSignOut={handleLogout} />;

  return <RoleHome user={user} onSignOut={handleLogout} />;
}
