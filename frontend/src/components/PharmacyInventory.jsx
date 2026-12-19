import { useEffect, useState } from "react";
import { AlertTriangle, Package, Plus, Save, Trash2 } from "lucide-react";

import "../styles/pharmacy-workspace.css";

import FormDialog from "./FormDialog";
import { pharmacyApi } from "../services/pharmacyApi";
import { daysLeft, medicineFlags, money } from "../data/medicineStatus";

const EMPTY_FORM = {
  name: "",
  category: "",
  unit_price: "",
  stock: "",
  low_stock_level: "",
  expiry_date: "",
};

const FILTERS = [
  ["all", "All medicines"],
  ["low", "Low stock"],
  ["expiring", "Expiring soon"],
  ["expired", "Expired"],
];

export default function PharmacyInventory({ onMessage }) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const result = await pharmacyApi.medicines({
          search: search.trim(),
          filter: filter === "all" ? undefined : filter,
        });
        if (!cancelled) {
          setItems(result);
          setError("");
        }
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, search ? 250 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [filter, search, reload]);

  function openForm(medicine = null) {
    setDialog({ mode: medicine ? "edit" : "create", medicine });
    setForm(medicine ? {
      name: medicine.name ?? "",
      category: medicine.category ?? "",
      unit_price: medicine.unit_price ?? "",
      stock: medicine.stock ?? "",
      low_stock_level: medicine.low_stock_level ?? "",
      expiry_date: medicine.expiry_date ?? "",
    } : EMPTY_FORM);
    setDialogError("");
  }

  function openDelete(medicine) {
    setDialog({ mode: "delete", medicine });
    setDialogError("");
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setDialogError("");

    try {
      let result;
      if (dialog.mode === "delete") {
        result = await pharmacyApi.deleteMedicine(dialog.medicine.id);
      } else if (dialog.mode === "edit") {
        result = await pharmacyApi.updateMedicine(dialog.medicine.id, form);
      } else {
        result = await pharmacyApi.addMedicine(form);
      }

      onMessage(result.message);
      setDialog(null);
      setReload((key) => key + 1);
    } catch (e) {
      setDialogError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const dialogTitle = dialog?.mode === "delete"
    ? `Remove ${dialog.medicine.name}?`
    : dialog?.mode === "edit" ? "Edit medicine" : "Add medicine";

  return (
    <>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Medicine inventory</h2>
            <p>Keep quantities, prices and expiry dates up to date.</p>
          </div>
          <button className="button button-primary" onClick={() => openForm()}>
            <Plus size={16} /> Add medicine
          </button>
        </div>

        <div className="ph-tabs" role="group" aria-label="Filter inventory">
          {FILTERS.map(([value, label]) => (
            <button key={value} className={filter === value ? "on" : ""} onClick={() => setFilter(value)}>
              {label}
            </button>
          ))}
        </div>

        <div className="table-tools">
          <div className="search-box">
            <Package size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search medicine or category..."
              aria-label="Search inventory"
            />
          </div>
        </div>

        {error && (
          <div className="empty-table" role="alert">
            {error} <button className="text-button" onClick={() => setReload((key) => key + 1)}>Retry</button>
          </div>
        )}
        {loading && items.length === 0 && !error && <div className="empty-table">Loading medicine inventory...</div>}
        {!loading && !error && items.length === 0 && <div className="empty-table">No medicines match this filter.</div>}

        {!error && items.length > 0 && (
          <div className="table-scroll">
            <table className="patient-table">
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th>Category</th>
                  <th>Stock</th>
                  <th>Unit price</th>
                  <th>Expiry date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((medicine) => {
                  const flags = medicineFlags(medicine);
                  const days = daysLeft(medicine.expiry_date);
                  return (
                    <tr key={medicine.id}>
                      <td><strong>{medicine.name}</strong></td>
                      <td>{medicine.category || "-"}</td>
                      <td>{medicine.stock} <small className="muted">/ alert at {medicine.low_stock_level}</small></td>
                      <td>{money(medicine.unit_price)} Birr</td>
                      <td>{medicine.expiry_date || "-"}</td>
                      <td>
                        {flags.length ? (
                          <div className="ph-flags">
                            {flags.map((flag) => <span className={`ph-chip ${flag.tone}`} key={flag.label}>{flag.label}</span>)}
                          </div>
                        ) : (
                          <span className="ph-chip good">{days === null ? "In stock" : "Valid"}</span>
                        )}
                      </td>
                      <td>
                        <div className="ph-actions">
                          <button className="button button-small" onClick={() => openForm(medicine)}>Edit</button>
                          <button className="button button-small ph-danger" onClick={() => openDelete(medicine)}>Remove</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {dialog && (
        <FormDialog
          icon={dialog.mode === "delete" ? Trash2 : dialog.mode === "edit" ? Save : Plus}
          tone={dialog.mode === "delete" ? "danger" : "primary"}
          title={dialogTitle}
          message={dialog.mode === "delete"
            ? "The medicine will be hidden from the inventory. Prescriptions and bills keep their history."
            : "Enter the medicine details. The stock and expiry information will be used to prevent unsafe dispensing."}
          submitLabel={dialog.mode === "delete" ? "Remove medicine" : dialog.mode === "edit" ? "Save changes" : "Add medicine"}
          busyLabel="Saving..."
          busy={busy}
          error={dialogError}
          onSubmit={submit}
          onCancel={() => setDialog(null)}
        >
          {dialog.mode !== "delete" && (
            <div className="consultation-form admin-form">
              <label>
                <span>Medicine name</span>
                <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} maxLength={150} required autoFocus />
              </label>
              <label>
                <span>Category <small className="muted">(optional)</small></span>
                <input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} maxLength={60} />
              </label>
              <div className="form-grid">
                <label>
                  <span>Unit price (Birr)</span>
                  <input type="number" min="0" max="1000000" step="0.01" value={form.unit_price} onChange={(event) => setForm({ ...form, unit_price: event.target.value })} required />
                </label>
                <label>
                  <span>Stock quantity</span>
                  <input type="number" min="0" max="10000000" step="1" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} required />
                </label>
              </div>
              <div className="form-grid">
                <label>
                  <span>Low-stock alert at</span>
                  <input type="number" min="0" max="10000000" step="1" value={form.low_stock_level} onChange={(event) => setForm({ ...form, low_stock_level: event.target.value })} required />
                </label>
                <label>
                  <span>Expiry date <small className="muted">(optional)</small></span>
                  <input type="date" value={form.expiry_date} onChange={(event) => setForm({ ...form, expiry_date: event.target.value })} />
                </label>
              </div>
            </div>
          )}
          {dialog.mode === "delete" && <AlertTriangle size={16} />}
        </FormDialog>
      )}
    </>
  );
}
