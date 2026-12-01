
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ClipboardList,
  Download,
  FlaskConical,
  Pill,
  Printer,
  Stethoscope,
  Users,
  Wallet,
} from "lucide-react";

import "../styles/reports.css";

import StatCard from "./StatCard";
import { ROLE_LABELS } from "../data/roleLabels";
import { adminApi } from "../services/adminApi";


const RANGES = [
  ["today", "Today"],
  ["7d", "Last 7 days"],
  ["30d", "Last 30 days"],
  ["all", "All time"],
];

const CARD_STYLE = {
  patients:      { icon: Users,         tone: "blue" },
  triage:        { icon: Activity,      tone: "purple" },
  consultations: { icon: Stethoscope,   tone: "green" },
  lab:           { icon: FlaskConical,  tone: "orange" },
  prescriptions: { icon: Pill,          tone: "blue" },
  payments:      { icon: ClipboardList, tone: "purple" },
};

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : "Never";
}

export default function Reports() {
  const [range, setRange] = useState("7d");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedRequest, setLoadedRequest] = useState(null);
  const loading = loadedRequest?.range !== range || loadedRequest?.reloadKey !== reloadKey;
  const [roleFilter, setRoleFilter] = useState("");

  const load = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let cancelled = false;

    adminApi
      .reports(range)
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError("");
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoadedRequest({ range, reloadKey });
      });

    return () => { cancelled = true; };
  }, [range, reloadKey]);

  // role -> what that role's work is called
  const workLabel = useMemo(
    () => Object.fromEntries((data?.work ?? []).map((w) => [w.role, w])),
    [data]
  );

  // One row per role with the total work of everyone in that role
  const byRole = useMemo(() => {
    if (!data) return [];

    return data.work.map((w) => {
      const people = data.staff.filter((s) => s.role === w.role);

      return {
        ...w,
        people: people.length,
        total: w.available ? people.reduce((sum, s) => sum + (s.work_count ?? 0), 0) : null,
      };
    });
  }, [data]);

  const biggest = Math.max(...byRole.map((r) => r.total ?? 0), 1);

  // Staff table: filtered, busiest first
  const shownStaff = useMemo(() => {
    if (!data) return [];

    return data.staff
      .filter((s) => !roleFilter || s.role === roleFilter)
      .sort((a, b) => (b.work_count ?? -1) - (a.work_count ?? -1));
  }, [data, roleFilter]);

  function exportCsv() {
    const rows = [
      ["Name", "Username", "Role", "Work done", "Count", "Last sign-in", "Status"],
      ...shownStaff.map((s) => [
        s.name,
        s.username,
        ROLE_LABELS[s.role] ?? s.role,
        workLabel[s.role]?.label ?? "",
        s.work_count ?? "Module not set up",
        s.last_login_at ? new Date(s.last_login_at).toLocaleString() : "Never",
        s.is_active ? "Active" : "Deactivated",
      ]),
    ];

    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
      .join("\n");

    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `staff-report-${range}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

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
    return <div className="notice" role="status">Loading reports from the hospital database...</div>;
  }

  const missing = data.modules.filter((m) => !m.available);

  return (
    <>
      {/* Period + actions */}
      <section className="panel report-toolbar">

        <div className="range-tabs" role="group" aria-label="Report period">
          {RANGES.map(([value, label]) => (
            <button
              key={value}
              className={range === value ? "on" : ""}
              onClick={() => setRange(value)}
              disabled={loading}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="report-actions">
          <button className="button button-light" onClick={() => window.print()}>
            <Printer size={16} /> Print
          </button>

          <button className="button button-primary" onClick={exportCsv}>
            <Download size={16} /> Export CSV
          </button>
        </div>

      </section>

      {missing.length > 0 && (
        <div className="notice" role="status">
          <AlertTriangle size={18} />
          <span>
            No data yet for: {missing.map((m) => m.label).join(", ")}. These fill in automatically
            once those hospital modules are built.
          </span>
        </div>
      )}

      {/* Hospital totals */}
      <div className="report-stats">
        {data.modules.map((m) => {
          const style = CARD_STYLE[m.key];

          return (
            <StatCard
              key={m.key}
              icon={style.icon}
              tone={style.tone}
              label={m.label}
              value={m.available ? m.total : "—"}
              note={m.available ? "In the selected period" : "Module not set up yet"}
            />
          );
        })}

        <StatCard
          icon={Wallet}
          tone="green"
          label="Money collected"
          value={data.revenue === null ? "—" : data.revenue.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          note={data.revenue === null ? "Billing not set up yet" : "Birr, paid bills"}
        />
      </div>

      <div className="content-grid">

        {/* Staff activity */}
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Work of every staff member</h2>
              <p>Records each person handled in the selected period, and when they last signed in.</p>
            </div>

            <select
              className="report-select"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              aria-label="Filter by role"
            >
              <option value="">All roles</option>
              {Object.entries(ROLE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          {shownStaff.length === 0 ? (
            <div className="empty-table">No staff accounts to report on yet.</div>
          ) : (
            <div className="table-scroll">
              <table className="patient-table">
                <thead>
                  <tr>
                    <th>Staff member</th>
                    <th>Role</th>
                    <th>Work done</th>
                    <th>Last sign-in</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {shownStaff.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <div className="table-patient">
                          <div className="mini-avatar">{s.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</div>
                          <div>
                            <strong>{s.name}</strong>
                            <small>@{s.username}</small>
                          </div>
                        </div>
                      </td>

                      <td>{ROLE_LABELS[s.role] ?? s.role}</td>

                      <td>
                        {s.work_count === null ? (
                          <span className="muted">Not set up yet</span>
                        ) : (
                          <>
                            <strong>{s.work_count}</strong>
                            <br />
                            <small className="muted">{workLabel[s.role]?.label}</small>
                          </>
                        )}
                      </td>

                      <td>{formatDate(s.last_login_at)}</td>

                      <td>
                        <span className={`status ${s.is_active ? "status-active" : "status-deactivated"}`}>
                          {s.is_active ? "Active" : "Deactivated"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Work by role */}
        <section className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h2>Work by role</h2>
              <p>Total for each department.</p>
            </div>
          </div>

          <div className="role-list">
            {byRole.map((r) => (
              <div className="role-row" key={r.role}>
                <div className="role-row-top">
                  <span>{ROLE_LABELS[r.role]} · {r.label}</span>
                  <strong>{r.total === null ? "—" : r.total}</strong>
                </div>

                <div className="role-bar">
                  <span style={{ width: `${((r.total ?? 0) / biggest) * 100}%` }} />
                </div>

                <small className="muted">{r.people} {r.people === 1 ? "person" : "people"}</small>
              </div>
            ))}
          </div>
        </section>

      </div>
    </>
  );
}
