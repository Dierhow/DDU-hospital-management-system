import { HeartPulse, LogOut } from "lucide-react";

// Shown to every role that does not have its own dashboard yet.
const ROLE_LABELS = {
  admin: "Administrator",
  nurse: "Nurse",
  receptionist: "Receptionist",
  laboratory: "Laboratory",
  pharmacist: "Pharmacist",
  accountant: "Accountant",
};

const styles = {
  page: {
    minHeight: "100vh",
    display: "grid",
    placeItems: "center",
    padding: 20,
    background: "#f4f7fb",
    fontFamily: "Inter, 'Segoe UI', Arial, sans-serif",
  },
  card: {
    width: "100%",
    maxWidth: 440,
    padding: 32,
    textAlign: "center",
    background: "#fff",
    border: "1px solid #e5eaf0",
    borderRadius: 16,
    boxShadow: "0 10px 30px rgba(12, 43, 73, 0.08)",
  },
  icon: { color: "#0ba0a8" },
  title: { margin: "12px 0 6px", color: "#112f4c", fontSize: 24 },
  text: { margin: "0 0 22px", color: "#728197", fontSize: 14, lineHeight: 1.6 },
  button: {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    padding: "11px 18px",
    border: 0,
    borderRadius: 9,
    color: "#fff",
    background: "linear-gradient(110deg, #0d3153, #0b6675)",
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
  },
};

export default function RoleHome({ user, onSignOut }) {
  const role = String(user?.role ?? "").toLowerCase();

  const name =
    user?.name ||
    [user?.first_name, user?.last_name].filter(Boolean).join(" ") ||
    user?.username;

  return (
    <main style={styles.page}>
      <div style={styles.card}>

        <HeartPulse size={36} style={styles.icon} />

        <h1 style={styles.title}>{ROLE_LABELS[role] ?? "Staff"} dashboard</h1>

        <p style={styles.text}>
          Welcome, <strong>{name}</strong>. Your role is <strong>{role || "unknown"}</strong>.
          This dashboard is coming soon.
        </p>

        <button style={styles.button} onClick={onSignOut}>
          <LogOut size={17} /> Sign out
        </button>

      </div>
    </main>
  );
}
