
import { useMemo, useState } from "react";
import { getLocalMonthString } from "./dateUtils";

const money = (value) =>
  `৳${Number(value || 0).toLocaleString("en-BD")}`;

const currentMonth = () => getLocalMonthString();

function Budget({ transactions = [], budgets = {}, setBudgets, categories }) {
  const [month, setMonth] = useState(currentMonth());
  const [category, setCategory] = useState(categories.expense[0] || "Other");
  const [amount, setAmount] = useState("");
  const [editing, setEditing] = useState("");

  // Only expenses in the selected month contribute to budget usage.
  const monthlyExpenses = useMemo(() =>
    transactions.filter((item) =>
      item.type === "expense" && item.date?.startsWith(month)
    ), [transactions, month]);

  const spentFor = (name) =>
    monthlyExpenses.filter((item) => item.category === name)
      .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const totalBudget = Object.values(budgets)
    .reduce((sum, value) => sum + Number(value || 0), 0);

  const totalSpent = monthlyExpenses
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const monthLabel = new Date(`${month}-01T00:00:00`).toLocaleDateString(
    "en-US", { month: "long", year: "numeric" }
  );

  const saveBudget = (event) => {
    event.preventDefault();
    const value = Number(amount);

    if (!value || value <= 0) {
      alert("Enter a valid budget amount.");
      return;
    }

    // The parent owns budget state and persists it to localStorage.
    setBudgets((previous) => ({ ...previous, [category]: value }));
    setAmount("");
  };

  const saveEdit = (name, value) => {
    if (!Number(value) || Number(value) <= 0) {
      alert("Enter a valid budget amount.");
      return;
    }

    setBudgets((previous) => ({ ...previous, [name]: Number(value) }));
    setEditing("");
  };

  const removeBudget = (name) => {
    if (!window.confirm(`Remove the ${name} budget?`)) return;

    setBudgets((previous) => {
      const next = { ...previous };
      delete next[name];
      return next;
    });
  };

  const changeMonth = (offset) => {
    const [year, monthNumber] = month.split("-").map(Number);
    const next = new Date(year, monthNumber - 1 + offset, 1);
    setMonth(getLocalMonthString(next));
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div><p className="eyebrow">PLAN YOUR MONEY</p><h1>Budget Management</h1>
          <p>Set monthly limits and monitor your spending.</p></div>
      </div>

      <div className="month-picker">
        <button onClick={() => changeMonth(-1)}>‹</button>
        <strong>{monthLabel}</strong>
        <button onClick={() => changeMonth(1)}>›</button>
      </div>

      <section className="summary-grid">
        <article className="summary-card"><p>Total Budget</p><h2>{money(totalBudget)}</h2></article>
        <article className="summary-card"><p>Total Spent</p><h2>{money(totalSpent)}</h2></article>
        <article className="summary-card"><p>Remaining</p>
          <h2 className={totalBudget - totalSpent < 0 ? "expense-text" : "income-text"}>
            {money(totalBudget - totalSpent)}
          </h2>
        </article>
        <article className="summary-card"><p>Budget Categories</p><h2>{Object.keys(budgets).length}</h2></article>
      </section>

      <section className="panel">
        <div className="panel-heading"><div><h2>Category Budgets</h2>
          <p>Budget performance for {monthLabel}</p></div></div>

        {categories.expense.filter((name) => Number(budgets[name]) > 0).map((name) => {
          const limit = Number(budgets[name]);
          const spent = spentFor(name);
          const percentage = limit ? spent / limit * 100 : 0;
          const status = percentage >= 100 ? "Over budget" :
            percentage >= 80 ? "Warning" : "On track";

          return (
            <div className="budget-row" key={name}>
              <div className="budget-row-heading">
                <div><strong>{name}</strong><small>{status}</small></div>
                <div className="budget-actions">
                  <button className="small-action" onClick={() => setEditing(name)}>✏️</button>
                  <button className="small-action" onClick={() => removeBudget(name)}>🗑️</button>
                </div>
              </div>

              {editing === name ? (
                <form className="inline-edit"
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveEdit(name, e.currentTarget.elements.amount.value);
                  }}>
                  <input name="amount" type="number" min="1" defaultValue={limit} />
                  <button className="btn-primary">Save</button>
                  <button type="button" className="btn-secondary" onClick={() => setEditing("")}>Cancel</button>
                </form>
              ) : (
                <>
                  <div className="comparison-row">
                    <span>{money(spent)} spent</span>
                    <span>{money(limit)} budget</span>
                  </div>
                  <div className="bar-track">
                    <div className={`budget-fill ${percentage >= 100 ? "danger-fill" : percentage >= 80 ? "warning-fill" : ""}`}
                      style={{ width: `${Math.min(percentage, 100)}%` }} />
                  </div>
                  <small className="muted">{percentage.toFixed(0)}% used · {money(Math.max(limit - spent, 0))} remaining</small>
                </>
              )}
            </div>
          );
        })}

        {Object.keys(budgets).filter((name) => categories.expense.includes(name)).length === 0 &&
          <p className="empty-text">No category budgets yet. Add your first budget below.</p>}
      </section>

      <section className="panel">
        <div className="panel-heading"><div><h2>Add Category Budget</h2>
          <p>Create a monthly spending limit.</p></div></div>

        <form className="settings-form-row" onSubmit={saveBudget}>
          <div><label>Expense Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {categories.expense.map((name) => <option key={name}>{name}</option>)}
            </select>
          </div>
          <div><label>Monthly Limit (৳)</label>
            <input type="number" min="1" required value={amount}
              onChange={(e) => setAmount(e.target.value)} placeholder="Enter amount" />
          </div>
          <button className="btn-primary">Save Budget</button>
        </form>
      </section>
    </div>
  );
}

export default Budget;
