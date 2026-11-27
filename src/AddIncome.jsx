
import { useState } from "react";
import { getLocalDateString } from "./dateUtils";

const money = (value) =>
  `৳${Number(value || 0).toLocaleString("en-BD")}`;

function AddIncome({
  onSave,
  onClose,
  categories = [],
  transactions = [],
  onDeleteTransaction,
  onEditTransaction,
}) {
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(categories[0] || "Other");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(getLocalDateString);
  const [showHistory, setShowHistory] = useState(false);

  const selectedCategory = categories.includes(category)
    ? category
    : categories[0] || "Other";

  const history = transactions
    .filter((item) => item.type === "income")
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const submit = (event) => {
    event.preventDefault();

    if (!Number(amount) || Number(amount) <= 0) {
      alert("Please enter a valid income amount.");
      return;
    }

    onSave({
      id: crypto.randomUUID(),
      type: "income",
      amount: Number(amount),
      category: selectedCategory,
      description: description.trim() || selectedCategory,
      date,
    });

    setAmount("");
    setDescription("");
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card wide-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-heading">
          <div>
            <h2>Add Income</h2>
            <p>Record and review your income.</p>
          </div>
          <button className="icon-button" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={submit}>
          <label>Amount (৳)</label>
          <input type="number" min="0.01" step="0.01" required
            placeholder="Enter amount" value={amount}
            onChange={(e) => setAmount(e.target.value)} />

          <label>Income Category</label>
          <select value={selectedCategory}
            onChange={(e) => setCategory(e.target.value)}>
            {categories.map((item) =>
              <option key={item} value={item}>{item}</option>
            )}
          </select>

          <label>Description</label>
          <input value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Enter description" />

          <label>Date</label>
          <input type="date" required value={date}
            onChange={(e) => setDate(e.target.value)} />

          <div className="form-actions">
            <button type="submit" className="btn-primary">Save Income</button>
          </div>
        </form>

        <div className="history-heading">
          <h3>Income History ({history.length})</h3>
          <button className="text-button"
            onClick={() => setShowHistory(!showHistory)}>
            {showHistory ? "Hide History" : "Show History"}
          </button>
        </div>

        {showHistory && (
          <div className="mini-history">
            {history.length === 0 ? <p>No income records yet.</p> :
              history.map((item) => (
                <div className="mini-history-row" key={item.id}>
                  <div>
                    <strong>{item.description || item.category}</strong>
                    <small>{item.category} · {item.date}</small>
                  </div>
                  <strong className="income-text">{money(item.amount)}</strong>
                  <button className="small-action"
                    onClick={() => onEditTransaction?.(item)}>✏️</button>
                  <button className="small-action"
                    onClick={() => onDeleteTransaction?.(item.id)}>🗑️</button>
                </div>
              ))
            }
          </div>
        )}
      </div>
    </div>
  );
}

export default AddIncome;
