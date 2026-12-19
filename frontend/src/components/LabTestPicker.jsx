import { useMemo, useState } from "react";
import { Search } from "lucide-react";

import "../styles/doctor-workspace.css";

const CATEGORY_LABEL = {
  Blood:        "Blood tests",
  Chemistry:    "Blood chemistry",
  Urine:        "Urine tests",
  Stool:        "Stool tests",
  Microbiology: "Microbiology",
  Serology:     "Serology and infection",
};

// The large list of laboratory tests. The doctor ticks the ones to order.
//   tests      = [{ id, name, category }]     from Laravel
//   selected   = ids ticked now
//   requested  = ids already ordered for this patient (cannot be ordered twice)
export default function LabTestPicker({ tests, selected, requested, onChange }) {
  const [query, setQuery] = useState("");

  // Group the tests by category, keeping only those that match the search
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const byCategory = {};

    tests
      .filter((t) => !q || t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))
      .forEach((t) => {
        (byCategory[t.category] ??= []).push(t);
      });

    return Object.entries(byCategory);
  }, [tests, query]);

  function toggle(id) {
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  }

  return (
    <div className="lab-picker">

      <div className="lab-picker-top">
        <div className="search-box">
          <Search size={16} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tests: blood, stool, urine, malaria..."
            aria-label="Search laboratory tests"
          />
        </div>

        <span className="lab-picker-count">{selected.length} selected</span>

        {selected.length > 0 && (
          <button type="button" onClick={() => onChange([])}>Clear all</button>
        )}
      </div>

      <div className="lab-picker-body">
        {groups.map(([category, list]) => (
          <div className="lab-group" key={category}>
            <h4>{CATEGORY_LABEL[category] ?? category}</h4>

            <div className="lab-options">
              {list.map((t) => {
                const done = requested.includes(t.id);
                const on = selected.includes(t.id);

                return (
                  <label key={t.id} className={`lab-option ${on ? "on" : ""} ${done ? "done" : ""}`}>
                    <input
                      type="checkbox"
                      checked={on || done}
                      disabled={done}
                      onChange={() => toggle(t.id)}
                    />
                    <span>{t.name}</span>
                    {done && <em>Requested</em>}
                  </label>
                );
              })}
            </div>
          </div>
        ))}

        {groups.length === 0 && <p className="muted">No test matches "{query}".</p>}
      </div>

    </div>
  );
}
