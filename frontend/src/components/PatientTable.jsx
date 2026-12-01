import { initials } from "../utils/format";

// The button (or text) shown in the last column.
function PatientAction({ patient, onConsult }) {
  if (patient.status === "Completed") {
    return <span className="muted-action">Completed</span>;
  }

  if (patient.priority === "Emergency") {
    return (
      <button className="button button-emergency" onClick={() => onConsult(patient)}>
        Emergency alert
      </button>
    );
  }

  if (patient.status === "In Consultation") {
    return <span className="muted-action">In progress</span>;
  }

  return (
    <button className="button button-small" onClick={() => onConsult(patient)}>
      Start visit
    </button>
  );
}

export default function PatientTable({ patients, onConsult }) {
  if (!patients.length) {
    return <div className="empty-table">No patients match your search or filter.</div>;
  }

  return (
    <div className="table-scroll">
      <table className="patient-table">

        <thead>
          <tr>
            <th>Patient</th>
            <th>OPD time</th>
            <th>Priority</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {patients.map((p) => (
            <tr key={p.id}>
              <td>
                <div className="table-patient">
                  <div className="mini-avatar">{initials(p.name)}</div>
                  <div>
                    <strong>{p.name}</strong>
                    <small>{p.number} · {p.age} yrs</small>
                  </div>
                </div>
              </td>

              <td>{p.time}</td>

              <td>
                <span className={`priority priority-${p.priority.toLowerCase()}`}>
                  {p.priority}
                </span>
              </td>

              <td>
                <span className={`status status-${p.status.toLowerCase().replaceAll(" ", "-")}`}>
                  {p.status}
                </span>
              </td>

              <td>
                <PatientAction patient={p} onConsult={onConsult} />
              </td>
            </tr>
          ))}
        </tbody>

      </table>
    </div>
  );
}
