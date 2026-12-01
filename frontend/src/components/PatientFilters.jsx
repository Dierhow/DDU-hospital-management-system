import { ChevronDown, Search } from "lucide-react";

export default function PatientFilters({ search, setSearch, filter, setFilter }) {
  return (
    <div className="table-tools">

      <div className="search-box">
        <Search size={17} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search patient or OPD number..."
          aria-label="Search patients"
        />
      </div>

      <div className="select-wrap">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          aria-label="Filter status"
        >
          <option>All</option>
          <option>Waiting</option>
          <option>In Consultation</option>
          <option>Completed</option>
        </select>
        <ChevronDown size={15} />
      </div>

    </div>
  );
}
