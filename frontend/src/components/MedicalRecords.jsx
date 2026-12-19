import { useEffect, useState } from "react";
import { Search } from "lucide-react";

import "../styles/doctor-workspace.css";
import { doctorApi } from "../services/doctorApi";

function dateTime(value) {
  return value ? new Date(value).toLocaleString() : "-";
}

export default function MedicalRecords() {
  const [query, setQuery] = useState("");
  const [patients, setPatients] = useState([]);
  const [record, setRecord] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingRecord, setLoadingRecord] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      doctorApi.medicalRecords(query)
        .then((data) => {
          if (!cancelled) {
            setPatients(data);
            setError("");
          }
        })
        .catch((e) => { if (!cancelled) setError(e.message); })
        .finally(() => { if (!cancelled) setLoadingList(false); });
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  async function openRecord(patient) {
    setLoadingRecord(true);
    setRecord(null);
    setError("");

    try {
      setRecord(await doctorApi.medicalRecord(patient.id));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingRecord(false);
    }
  }

  return (
    <div className="medical-records-layout">
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Medical records</h2>
            <p>Patients you have treated or who belong to your department.</p>
          </div>
        </div>

        <div className="search-box">
          <Search size={17} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search patient name or card number..."
            aria-label="Search medical records"
          />
        </div>

        {error && <div className="notice" role="alert">{error}</div>}
        {loadingList && <div className="empty-table" role="status">Loading patients...</div>}
        {!loadingList && patients.length === 0 && (
          <div className="empty-table">No patients are available in your medical-record scope.</div>
        )}

        {!loadingList && patients.length > 0 && (
          <div className="table-scroll">
            <table className="patient-table">
              <thead><tr><th>Patient</th><th>Card number</th><th></th></tr></thead>
              <tbody>
                {patients.map((patient) => (
                  <tr key={patient.id}>
                    <td><strong>{patient.name}</strong></td>
                    <td>{patient.card_number}</td>
                    <td>
                      <button className="button button-small" onClick={() => openRecord(patient)}>
                        View record
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="medical-record-detail">
        {loadingRecord && <div className="notice" role="status">Loading patient record...</div>}
        {!loadingRecord && !record && (
          <div className="panel empty-table">Choose a patient to view their record.</div>
        )}
        {record && (
          <>
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>{record.name}</h2>
                  <p>{record.card_number} · {record.gender} · {record.age ?? "Age not recorded"}</p>
                </div>
              </div>
              <p><strong>Phone:</strong> {record.phone || "Not recorded"}</p>
              <p><strong>Address:</strong> {record.address || "Not recorded"}</p>
            </section>

            {record.visits?.length === 0 && (
              <section className="panel"><div className="empty-table">No visits are available in your record scope.</div></section>
            )}

            {record.visits?.map((visit) => (
              <section className="panel" key={visit.id}>
                <div className="panel-heading">
                  <div>
                    <h3>Visit {dateTime(visit.arrived_at)}</h3>
                    <p>{visit.complaint || "No complaint recorded"} · {visit.status}</p>
                  </div>
                </div>

                {visit.latest_triage && (
                  <p>
                    <strong>Triage:</strong> {visit.latest_triage.symptoms || "No symptoms recorded"}
                    {" · "}BP {visit.latest_triage.blood_pressure || "-"}
                    {" · "}Pulse {visit.latest_triage.pulse ?? "-"}
                    {" · "}Temperature {visit.latest_triage.temperature ?? "-"}
                  </p>
                )}

                {visit.consultations?.map((consultation) => (
                  <article className="medical-record-consultation" key={consultation.id}>
                    <h4>Consultation · {consultation.status}</h4>
                    <p><strong>Diagnosis:</strong> {consultation.diagnosis || "Not recorded"}</p>
                    <p><strong>Treatment:</strong> {consultation.treatment || "Not recorded"}</p>
                    {consultation.notes && <p><strong>Notes:</strong> {consultation.notes}</p>}

                    {consultation.prescriptions?.length > 0 && (
                      <div>
                        <strong>Prescriptions</strong>
                        <ul>
                          {consultation.prescriptions.map((prescription) => (
                            <li key={prescription.id}>
                              {prescription.drug}{prescription.instructions ? ` — ${prescription.instructions}` : ""}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {consultation.lab_requests?.length > 0 && (
                      <div>
                        <strong>Laboratory requests</strong>
                        <ul>
                          {consultation.lab_requests.map((lab) => (
                            <li key={lab.id}>
                              {lab.lab_test?.name ?? "Laboratory test"} — {lab.status}
                              {lab.status === "completed" && lab.result ? `: ${lab.result} ${lab.unit ?? ""}` : ""}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </article>
                ))}
              </section>
            ))}
          </>
        )}
      </section>
    </div>
  );
}
