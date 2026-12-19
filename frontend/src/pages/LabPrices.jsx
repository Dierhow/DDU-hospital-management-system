import { useEffect, useMemo, useState } from "react";
import { Check, Search } from "lucide-react";

import "../styles/lab-workspace.css";

import { labApi } from "../services/labApi";
import { money } from "../data/medicineStatus";

// The price of each test. Bills sent to the accountant use these prices.
export default function LabPrices({ onMessage }) {
  const [tests, setTests] = useState([]);
  const [edits, setEdits] = useState({});          // test id -> the price being typed
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    labApi
      .tests()
      .then(setTests)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tests.filter((t) => !q || t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q));
  }, [tests, search]);

  const unpriced = tests.filter((t) => !(t.price > 0)).length;

  async function save(test) {
    const value = Number(edits[test.id]);

    if (!(value >= 0)) {
      onMessage("Enter a valid price.");
      return;
    }

    setSavingId(test.id);

    try {
      const result = await labApi.saveTestPrice(test.id, value);
      setTests((list) => list.map((t) => (t.id === test.id ? { ...t, price: result.test.price } : t)));
      setEdits(({ [test.id]: _gone, ...rest }) => rest);
      onMessage(`${test.name}: ${result.message}`);
    } catch (e) {
      onMessage(e.message);
    } finally {
      setSavingId(null);
    }
  }

  if (loading) return <div className="notice" role="status">Loading the price list...</div>;
  if (error) return <div className="notice" role="alert">{error}</div>;

  return (
    <section className="panel">

      <div className="panel-heading">
        <div>
          <h2>Test prices</h2>
          <p>Set the price of every test in Birr. A test without a price cannot be billed.</p>
        </div>

        {unpriced > 0 && <span className="lw-chip warn">{unpriced} without a price</span>}
      </div>

      <div className="table-tools">
        <div className="search-box">
          <Search size={17} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search a test or category..."
            aria-label="Search tests"
          />
        </div>
      </div>

      <div className="table-scroll">
        <table className="patient-table">
          <thead>
            <tr>
              <th>Test</th>
              <th>Category</th>
              <th>Current price</th>
              <th>New price (Birr)</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {shown.map((t) => {
              const typed = edits[t.id];
              const changed = typed !== undefined && Number(typed) !== t.price;

              return (
                <tr key={t.id}>
                  <td><strong>{t.name}</strong></td>
                  <td>{t.category}</td>
                  <td>{t.price > 0 ? money(t.price) : <span className="lw-chip bad">No price</span>}</td>

                  <td>
                    <input
                      className="lw-price-input"
                      type="number"
                      min="0"
                      step="0.01"
                      value={typed ?? ""}
                      placeholder={String(t.price)}
                      onChange={(e) => setEdits({ ...edits, [t.id]: e.target.value })}
                    />
                  </td>

                  <td>
                    <button className="button button-small" disabled={!changed || savingId === t.id} onClick={() => save(t)}>
                      <Check size={13} /> {savingId === t.id ? "Saving..." : "Save"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

    </section>
  );
}
