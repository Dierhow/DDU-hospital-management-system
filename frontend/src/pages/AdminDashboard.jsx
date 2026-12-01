import { useCallback, useEffect, useState } from "react";
import { Activity, AlertTriangle, Check, Stethoscope, UserX, Users } from "lucide-react";

import StatCard from "../components/StatCard";
import { ROLE_LABELS } from "../data/roleLabels";
import { adminApi } from "../services/adminApi";

export default function AdminDashboard({ firstName, onNavigate }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    adminApi
      .summary()
      .then((result) => {
        setData(result);
        setError("");
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => { load(); }, [load]);

  if (error) {
    return (
      <div className="notice" role="alert">
        <AlertTriangle size={18} />
        <span>{error}</span>
        <button className="icon-button" onClick={load}>Retry</button>
      </div>
    );
  }

  if (!data) {
    return <div className="notice" role="status">Loading dashboard from the hospital database...</div>;
  }

  const roleCounts = Object.keys(ROLE_LABELS).map((role) => ({
    role,
    total: Number(data.byRole?.[role] ?? 0),
  }));
  const biggest = Math.max(...roleCounts.map((r) => r.total), 1);
  const rolesInUse = roleCounts.filter((r) => r.total > 0).length;

  return (
    <>
      {/* Welcome banner */}
      <div className="welcome-panel">
        <div>
          <span className="welcome-label">ADMINISTRATOR OVERVIEW</span>
          <h2>Good day, {firstName} 👋</h2>
          <p>Create staff accounts and control who can sign in to the hospital system.</p>
        </div>

        <div className="welcome-icon">
          <Stethoscope size={40} />
        </div>
      </div>

      {/* Statistics */}
      <div className="stats-grid">
        <StatCard icon={Users}    tone="blue"   label="Staff accounts"  value={data.totals.staff}    note="All non-admin accounts" />
        <StatCard icon={Check}    tone="green"  label="Active"          value={data.totals.active}   note="Can sign in" />
        <StatCard icon={UserX}    tone="orange" label="Deactivated"     value={data.totals.inactive} note="Blocked from signing in" />
        <StatCard icon={Activity} tone="purple" label="Roles in use"    value={rolesInUse}           note={`of ${roleCounts.length} staff roles`} />
      </div>

      <div className="content-grid">

        {/* Recent accounts */}
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Recent staff accounts</h2>
              <p>The five newest accounts.</p>
            </div>

            <button className="text-button" onClick={() => onNavigate("Staff Accounts")}>Manage all →</button>
          </div>

          {data.recent.length === 0 ? (
            <div className="empty-table">No staff accounts yet. Create the first one in Staff Accounts.</div>
          ) : (
            <div className="table-scroll">
              <table className="patient-table">
                <thead>
                  <tr>
                    <th>Staff member</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Created</th>
                  </tr>
                </thead>

                <tbody>
                  {data.recent.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div className="table-patient">
                          <div className="mini-avatar">{(p.first_name?.[0] ?? "") + (p.last_name?.[0] ?? "")}</div>
                          <div>
                            <strong>{p.name}</strong>
                            <small>@{p.username}</small>
                          </div>
                        </div>
                      </td>
                      <td>{ROLE_LABELS[p.role] ?? p.role}</td>
                      <td>
                        <span className={`status ${p.is_active ? "status-active" : "status-deactivated"}`}>
                          {p.is_active ? "Active" : "Deactivated"}
                        </span>
                      </td>
                      <td>{new Date(p.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Staff by role */}
        <section className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h2>Staff by role</h2>
              <p>How many accounts each role has.</p>
            </div>
          </div>

          <div className="role-list">
            {roleCounts.map((r) => (
              <div className="role-row" key={r.role}>
                <div className="role-row-top">
                  <span>{ROLE_LABELS[r.role]}</span>
                  <strong>{r.total}</strong>
                </div>
                <div className="role-bar"><span style={{ width: `${(r.total / biggest) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        </section>

      </div>
    </>
  );
}
