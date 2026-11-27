
import { useMemo, useState } from "react";
import { getLocalDateString, getLocalYesterdayString } from "./dateUtils";

const money = (value) =>
  `৳${Number(value || 0).toLocaleString("en-BD")}`;

function Transactions({
  transactions = [],
  categories,
  onEditTransaction,
  onDeleteTransaction,
}) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("all");
  const [period, setPeriod] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const today = getLocalDateString();
    const yesterday = getLocalYesterdayString();
    const month = today.slice(0, 7);

    return transactions.filter((item) => {
      const query = search.toLowerCase().trim();

      const matchesSearch =
        !query ||
        String(item.description || "").toLowerCase().includes(query) ||
        String(item.category || "").toLowerCase().includes(query);

      const matchesType = type === "all" || item.type === type;
      const matchesCategory = category === "all" || item.category === category;

      let matchesPeriod = true;
      if (period === "today") matchesPeriod = item.date === today;
      if (period === "yesterday") matchesPeriod = item.date === yesterday;
      if (period === "month") matchesPeriod = item.date?.startsWith(month);
      if (period === "custom") {
        matchesPeriod = (!from || item.date >= from) && (!to || item.date <= to);
      }

      return matchesSearch && matchesType && matchesCategory && matchesPeriod;
    }).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }, [transactions, search, type, category, period, from, to]);

  const income = filtered.filter((item) => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const expenses = filtered.filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const pageSize = 8;
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const exportCSV = () => {
    const quote = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const rows = [
      ["Date", "Description", "Category", "Type", "Amount"],
      ...filtered.map((item) => [
        item.date, item.description, item.category, item.type, item.amount,
      ]),
    ];

    const blob = new Blob(
      ["\uFEFF" + rows.map((row) => row.map(quote).join(",")).join("\n")],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "hisab-transactions.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const reset = () => {
    setSearch("");
    setType("all");
    setCategory("all");
    setPeriod("all");
    setFrom("");
    setTo("");
    setPage(1);
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div><p className="eyebrow">YOUR MONEY ACTIVITY</p><h1>Transactions</h1>
          <p>Search, review and manage all your records.</p></div>
        <button className="btn-secondary" onClick={exportCSV}>↓ Export CSV</button>
      </div>

      <section className="summary-grid">
        <article className="summary-card"><p>Filtered Income</p><h2 className="income-text">{money(income)}</h2></article>
        <article className="summary-card"><p>Filtered Expenses</p><h2 className="expense-text">{money(expenses)}</h2></article>
        <article className="summary-card"><p>Net Amount</p><h2>{money(income - expenses)}</h2></article>
        <article className="summary-card"><p>Records</p><h2>{filtered.length}</h2></article>
      </section>

      <section className="panel">
        <div className="filter-grid">
          <input placeholder="Search description or category..."
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
            <option value="all">All types</option><option value="income">Income</option><option value="expense">Expense</option>
          </select>
          <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
            <option value="all">All categories</option>
            {categories[type === "income" ? "income" : type === "expense" ? "expense" : "expense"]
              .map((item) => <option key={item}>{item}</option>)}
            {type === "all" && categories.income.filter((item) => !categories.expense.includes(item))
              .map((item) => <option key={item}>{item}</option>)}
          </select>
          <select value={period} onChange={(e) => { setPeriod(e.target.value); setPage(1); }}>
            <option value="all">All time</option><option value="today">Today</option>
            <option value="yesterday">Yesterday</option><option value="month">This month</option>
            <option value="custom">Custom range</option>
          </select>
          <button className="btn-secondary" onClick={reset}>Reset</button>
        </div>

        {period === "custom" && (
          <div className="date-filter-row">
            <label>From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
            <label>To <input type="date" min={from || undefined} value={to} onChange={(e) => setTo(e.target.value)} /></label>
          </div>
        )}

        <div className="panel-heading"><div><h2>All Transactions</h2>
          <p>{filtered.length} matching records</p></div></div>

        <div className="table-scroll">
          <table>
            <thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Type</th><th>Amount</th><th>Actions</th></tr></thead>
            <tbody>
              {visible.map((item) => (
                <tr key={item.id}>
                  <td>{item.date}</td>
                  <td>{item.description || item.category}</td>
                  <td>{item.category}</td>
                  <td><span className={`type-pill ${item.type}`}>{item.type}</span></td>
                  <td className={item.type === "income" ? "income-text" : "expense-text"}>
                    {item.type === "income" ? "+" : "−"}{money(item.amount)}
                  </td>
                  <td>
                    <button className="small-action" title="Edit"
                      onClick={() => onEditTransaction(item)}>✏️</button>
                    <button className="small-action" title="Delete"
                      onClick={() => onDeleteTransaction(item.id)}>🗑️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {visible.length === 0 && <p className="empty-text">No transactions match your filters.</p>}
        </div>

        <div className="pagination">
          <span>Page {currentPage} of {pages}</span>
          <div>
            <button disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
            <button disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}>Next</button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Transactions;
