
import { useState } from "react";
import { getLocalDateString } from "./dateUtils";

function AddExpense({ onSave, onClose, categories = [] }) {
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(categories[0] || "Other");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(getLocalDateString);

  // Keep the selected category valid when Settings changes the category list.
  const selectedCategory = categories.includes(category)
    ? category
    : categories[0] || "Other";

  const submit = (event) => {
    event.preventDefault();

    if (!Number(amount) || Number(amount) <= 0) {
      alert("Please enter a valid expense amount.");
      return;
    }

    onSave({
      id: crypto.randomUUID(),
      type: "expense",
      amount: Number(amount),
      category: selectedCategory,
      description: description.trim() || selectedCategory,
      date,
    });

    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <form className="modal-card" onSubmit={submit}
        onClick={(e) => e.stopPropagation()}>
        <div className="modal-heading">
          <div>
            <h2>Add Expense</h2>
            <p>Record a new expense.</p>
          </div>
          <button type="button" className="icon-button" onClick={onClose}>✕</button>
        </div>

        <label>Amount (৳)</label>
        <input type="number" min="0.01" step="0.01" required
          placeholder="Enter amount" value={amount}
          onChange={(e) => setAmount(e.target.value)} />

        <label>Category</label>
        <select value={selectedCategory}
          onChange={(e) => setCategory(e.target.value)}>
          {categories.map((item) =>
            <option key={item} value={item}>{item}</option>
          )}
        </select>

        <label>Description</label>
        <input value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What did you spend on?" />

        <label>Date</label>
        <input type="date" required value={date}
          onChange={(e) => setDate(e.target.value)} />

        <div className="form-actions">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary">Save Expense</button>
        </div>
      </form>
    </div>
  );
}

export default AddExpense;
