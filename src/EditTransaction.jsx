
import { useState } from "react";

function EditTransaction({ transaction, categories, onSave, onClose }) {
  const [form, setForm] = useState({ ...transaction });

  const availableCategories = categories?.[form.type] || ["Other"];

  const update = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!Number(form.amount) || Number(form.amount) <= 0) {
      alert("Enter a valid amount.");
      return;
    }

    // Preserve the original ID so the parent can update the correct record.
    onSave({
      ...form,
      amount: Number(form.amount),
      category: availableCategories.includes(form.category)
        ? form.category
        : "Other",
    });

    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <form className="modal-card" onSubmit={handleSubmit}
        onClick={(event) => event.stopPropagation()}>
        <div className="modal-heading">
          <div>
            <h2>Edit Transaction</h2>
            <p>Update your transaction details.</p>
          </div>
          <button type="button" className="icon-button" onClick={onClose}>✕</button>
        </div>

        <label>Transaction Type</label>
        <select value={form.type}
          onChange={(e) => {
            const type = e.target.value;
            update("type", type);
            update("category", categories?.[type]?.[0] || "Other");
          }}>
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>

        <label>Amount (৳)</label>
        <input type="number" min="0.01" step="0.01" required
          value={form.amount}
          onChange={(e) => update("amount", e.target.value)} />

        <label>Category</label>
        <select value={form.category}
          onChange={(e) => update("category", e.target.value)}>
          {availableCategories.map((item) =>
            <option key={item} value={item}>{item}</option>
          )}
        </select>

        <label>Description</label>
        <input value={form.description || ""}
          onChange={(e) => update("description", e.target.value)}
          placeholder="Enter description" />

        <label>Date</label>
        <input type="date" required value={form.date}
          onChange={(e) => update("date", e.target.value)} />

        <div className="form-actions">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary">Save Changes</button>
        </div>
      </form>
    </div>
  );
}

export default EditTransaction;
