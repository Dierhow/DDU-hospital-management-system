import PatientFilters from "../components/PatientFilters";
import PatientTable from "../components/PatientTable";

// Used for both "Patient Queue" and "Appointments".
export default function PatientQueue({ title, subtitle, patients, search, setSearch, filter, setFilter, onConsult }) {
  return (
    <section className="panel">

      <div className="panel-heading">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
      </div>

      <PatientFilters
        search={search}
        setSearch={setSearch}
        filter={filter}
        setFilter={setFilter}
      />

      <PatientTable patients={patients} onConsult={onConsult} />

    </section>
  );
}
