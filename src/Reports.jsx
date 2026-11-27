
import { useMemo, useState } from "react";
import { getLocalMonthString, getLocalYearString } from "./dateUtils";

const money = (value) =>
  `৳${Number(value || 0).toLocaleString("en-BD")}`;

function Reports({ transactions = [], budgets = {}, categories }) {
  const [period, setPeriod] = useState("monthly");
  const [selectedDate, setSelectedDate] = useState(getLocalMonthString);

  const [year, setYear] = useState(getLocalYearString);

  // Use one filtered collection for every metric on this report.
  const reportTransactions = useMemo(() => transactions.filter((item) => {
    if (period === "monthly") return item.date?.startsWith(selectedDate);
    return item.date?.startsWith(year);
  }), [transactions, period, selectedDate, year]);

  const income = reportTransactions
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const expenses = reportTransactions
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const savings = income - expenses;
  const savingsRate = income > 0 ? savings / income * 100 : 0;

  const categoryTotals = categories.expense.map((name) => ({
    name,
    total: reportTransactions
      .filter((item) => item.type === "expense" && item.category === name)
      .reduce((sum, item) => sum + Number(item.amount || 0), 0),
  })).filter((item) => item.total > 0)
    .sort((a, b) => b.total - a.total);

  const topExpenses = reportTransactions
    .filter((item) => item.type === "expense")
    .sort((a, b) => Number(b.amount) - Number(a.amount))
    .slice(0, 5);

  // Build twelve monthly totals for the selected year.
  const trend = Array.from({ length: 12 }, (_, index) => {
    const month = `${year}-${String(index + 1).padStart(2, "0")}`;
    const items = transactions.filter((item) =>
      item.date?.startsWith(month) && item.type === "expense"
    );

    return {
      label: new Date(Number(year), index, 1).toLocaleDateString("en-US", { month: "short" }),
      total: items.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    };
  });

  const maxTrend = Math.max(...trend.map((item) => item.total), 1);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div><p className="eyebrow">FINANCIAL ANALYTICS</p><h1>Reports</h1>
          <p>Understand your income, spending and savings.</p></div>
      </div>

      <section className="panel report-controls">
        <div className="segmented">
          <button className={period === "monthly" ? "selected" : ""}
            onClick={() => setPeriod("monthly")}>Monthly</button>
          <button className={period === "yearly" ? "selected" : ""}
            onClick={() => setPeriod("yearly")}>Yearly</button>
        </div>
        {period === "monthly" ?
          <input type="month" value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)} /> :
          <select value={year} onChange={(e) => setYear(e.target.value)}>
            {Array.from({ length: 8 }, (_, i) => new Date().getFullYear() - i)
              .map((item) => <option key={item}>{item}</option>)}
          </select>}
      </section>

      <section className="summary-grid">
        <article className="summary-card"><p>Total Income</p><h2 className="income-text">{money(income)}</h2></article>
        <article className="summary-card"><p>Total Expenses</p><h2 className="expense-text">{money(expenses)}</h2></article>
        <article className="summary-card"><p>Net Savings</p><h2>{money(savings)}</h2></article>
        <article className="summary-card"><p>Savings Rate</p><h2>{savingsRate.toFixed(1)}%</h2></article>
      </section>

      <div className="report-grid">
        <section className="panel">
          <h2>Income vs Expenses</h2>
          <p className="muted">Comparison for the selected period</p>
          {[
            ["Income", income, "bar-income"],
            ["Expenses", expenses, "bar-expense"],
          ].map(([label, value, className]) => (
            <div className="report-bar-row" key={label}>
              <div className="comparison-row"><span>{label}</span><strong>{money(value)}</strong></div>
              <div className="bar-track"><div className={className}
                style={{ width: `${Math.max(income, expenses) ? value / Math.max(income, expenses) * 100 : 0}%` }} /></div>
            </div>
          ))}
        </section>

        <section className="panel">
          <h2>Spending by Category</h2>
          <p className="muted">Expense category breakdown</p>
          {categoryTotals.length ? categoryTotals.map((item) => (
            <div className="category-stat" key={item.name}>
              <div><span>{item.name}</span><strong>{money(item.total)}</strong></div>
              <div className="bar-track"><div className="bar-income"
                style={{ width: `${expenses ? item.total / expenses * 100 : 0}%` }} /></div>
            </div>
          )) : <p className="empty-text">No expense data for this period.</p>}
        </section>
      </div>

      <section className="panel">
        <h2>Top 5 Expenses</h2>
        {topExpenses.length ? topExpenses.map((item) => (
          <div className="transaction-row" key={item.id}>
            <div className="transaction-symbol">↓</div>
            <div className="transaction-info">
              <strong>{item.description || item.category}</strong>
              <small>{item.category} · {item.date}</small>
            </div>
            <strong className="expense-text">{money(item.amount)}</strong>
          </div>
        )) : <p className="empty-text">No expenses found.</p>}
      </section>

      <section className="panel">
        <h2>Monthly Spending Trend</h2>
        <p className="muted">Expense totals throughout {year}</p>
        <div className="trend-chart">
          {trend.map((item) => (
            <div className="trend-column" key={item.label}>
              <strong>{item.total ? money(item.total) : "—"}</strong>
              <div className="trend-track">
                <div style={{ height: `${item.total / maxTrend * 100}%` }} />
              </div>
              <small>{item.label}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>Budget vs Actual</h2>
        <p className="muted">Monthly budget limits compared with selected-period spending.</p>
        {categories.expense.filter((name) => Number(budgets[name]) > 0).map((name) => {
          const limit = Number(budgets[name]);
          const actual = reportTransactions
            .filter((item) => item.type === "expense" && item.category === name)
            .reduce((sum, item) => sum + Number(item.amount || 0), 0);

          return (
            <div className="budget-row" key={name}>
              <div className="comparison-row">
                <strong>{name}</strong>
                <span>{money(actual)} / {money(limit * (period === "yearly" ? 12 : 1))}</span>
              </div>
              <div className="bar-track">
                <div className={`budget-fill ${actual > limit * (period === "yearly" ? 12 : 1) ? "danger-fill" : ""}`}
                  style={{ width: `${Math.min(actual / (limit * (period === "yearly" ? 12 : 1)) * 100, 100)}%` }} />
              </div>
            </div>
          );
        })}
        {Object.keys(budgets).length === 0 &&
          <p className="empty-text">Add budgets to compare planned and actual spending.</p>}
      </section>
    </div>
  );
}

export default Reports;
