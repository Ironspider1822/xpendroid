
import { useEffect, useMemo, useState } from "react";

import AddExpense from "./AddExpense";
import AddIncome from "./AddIncome";
import EditTransaction from "./EditTransaction";
import Budget from "./Budget";
import Reports from "./Reports";
import Settings from "./Settings";
import Transactions from "./Transactions";
import Profile from "./Profile";
import { getLocalDateString } from "./dateUtils";

import "./App.css";

// Existing localStorage keys are preserved to protect your saved data.
const STORAGE_KEYS = {
  transactions: "hisab-transactions",
  categories: "hisab-categories",
  budgets: "hisab-budgets",
  settings: "hisab-settings",
};

// Default categories used when the app is opened for the first time.
const DEFAULT_CATEGORIES = {
  expense: [
    "Food",
    "Transport",
    "Shopping",
    "Bills",
    "Health",
    "Education",
    "Entertainment",
    "Family",
    "Other",
  ],
  income: [
    "Salary",
    "Freelance",
    "Business",
    "Investment",
    "Bonus",
    "Gift",
    "Other",
  ],
};

// Default transactions are only used when no transaction data exists.
const DEFAULT_TRANSACTIONS = [
  {
    id: "demo-income-1",
    type: "income",
    amount: 50000,
    category: "Salary",
    description: "Monthly salary",
    date: getLocalDateString(),
  },
  {
    id: "demo-expense-1",
    type: "expense",
    amount: 250,
    category: "Food",
    description: "Lunch",
    date: getLocalDateString(),
  },
  {
    id: "demo-expense-2",
    type: "expense",
    amount: 180,
    category: "Transport",
    description: "Uber",
    date: getLocalDateString(),
  },
];

// Default profile preferences.
const DEFAULT_SETTINGS = {
  name: "",
  email: "",
  phone: "",
  role: "Personal User",
  bio: "",
  currency: "BDT",
  dateFormat: "DD/MM/YYYY",
  language: "English",
  theme: "Light",
  financialGoalNotes: "",
};

// Safely read data from localStorage.
function readStorage(key, fallback) {
  try {
    const savedData = localStorage.getItem(key);

    if (savedData === null) {
      return fallback;
    }

    return JSON.parse(savedData);
  } catch (error) {
    console.error(`Could not read ${key} from localStorage:`, error);
    return fallback;
  }
}

// Format currency for the dashboard.
function formatMoney(amount) {
  return `৳${Number(amount || 0).toLocaleString("en-BD", {
    maximumFractionDigits: 2,
  })}`;
}

export default function App() {
  // Shared application data.
  // All pages use these states instead of maintaining separate copies.
  const [transactions, setTransactions] = useState(() =>
    readStorage(STORAGE_KEYS.transactions, DEFAULT_TRANSACTIONS)
  );

  const [categories, setCategories] = useState(() =>
    readStorage(STORAGE_KEYS.categories, DEFAULT_CATEGORIES)
  );

  const [budgets, setBudgets] = useState(() =>
    readStorage(STORAGE_KEYS.budgets, {})
  );

  const [settings, setSettings] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...readStorage(STORAGE_KEYS.settings, {}),
  }));

  // Controls which page is currently visible.
  const [activePage, setActivePage] = useState("dashboard");

  // Controls which transaction form/modal is open.
  const [modal, setModal] = useState(null);
  const [editingTransaction, setEditingTransaction] = useState(null);

  // Persist transactions whenever they change.
  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEYS.transactions,
      JSON.stringify(transactions)
    );
  }, [transactions]);

  // Persist dynamically managed categories.
  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEYS.categories,
      JSON.stringify(categories)
    );
  }, [categories]);

  // Persist budgets.
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.budgets, JSON.stringify(budgets));
  }, [budgets]);

  // Persist profile and application preferences.
  // Profile.jsx uses this same shared settings state.
  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEYS.settings,
      JSON.stringify(settings)
    );
  }, [settings]);

  // Calculate dashboard totals from the shared transactions.
  const totals = useMemo(() => {
    const income = transactions
      .filter((item) => item.type === "income")
      .reduce((total, item) => total + Number(item.amount || 0), 0);

    const expense = transactions
      .filter((item) => item.type === "expense")
      .reduce((total, item) => total + Number(item.amount || 0), 0);

    return {
      income,
      expense,
      balance: income - expense,
    };
  }, [transactions]);

  // Add a new transaction.
  const addTransaction = (transaction) => {
    setTransactions((current) => [transaction, ...current]);
    setModal(null);
  };

  // Delete a transaction by its ID.
  const deleteTransaction = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) return;

    setTransactions((current) =>
      current.filter((transaction) => transaction.id !== id)
    );
  };

  // Open the edit form for an existing transaction.
  const openEditTransaction = (transaction) => {
    setEditingTransaction(transaction);
    setModal("edit");
  };

  // Save changes to an existing transaction.
  const updateTransaction = (updatedTransaction) => {
    setTransactions((current) =>
      current.map((transaction) =>
        transaction.id === updatedTransaction.id
          ? updatedTransaction
          : transaction
      )
    );

    setEditingTransaction(null);
    setModal(null);
  };

  // Add a new income or expense category.
  const addCategory = (type, categoryName) => {
    const cleanName = categoryName.trim().replace(/\s+/g, " ");

    if (!cleanName || !categories[type]) return false;

    const alreadyExists = categories[type].some(
      (category) => category.toLowerCase() === cleanName.toLowerCase()
    );

    if (alreadyExists) {
      window.alert("This category already exists.");
      return false;
    }

    setCategories((current) => ({
      ...current,
      [type]: [...current[type], cleanName],
    }));

    return true;
  };

  // Delete a category safely.
  // Transactions using the deleted category are reassigned to "Other".
  const deleteCategory = (type, categoryName) => {
    if (categoryName === "Other") {
      window.alert("The Other category cannot be deleted.");
      return;
    }

    const confirmed = window.confirm(
      `Delete "${categoryName}"? Existing transactions in this category will be moved to "Other".`
    );

    if (!confirmed) return;

    setCategories((current) => ({
      ...current,
      [type]: current[type].filter(
        (category) => category !== categoryName
      ),
    }));

    // Preserve transaction records by moving them to the fallback category.
    setTransactions((current) =>
      current.map((transaction) =>
        transaction.type === type &&
        transaction.category === categoryName
          ? { ...transaction, category: "Other" }
          : transaction
      )
    );

    // Remove budgets associated with the deleted expense category.
    if (type === "expense") {
      setBudgets((current) => {
        const updatedBudgets = { ...current };

        Object.keys(updatedBudgets).forEach((key) => {
          if (
            key === categoryName ||
            key.endsWith(`-${categoryName}`) ||
            key.endsWith(`_${categoryName}`) ||
            key.endsWith(`:${categoryName}`)
          ) {
            delete updatedBudgets[key];
          }
        });

        return updatedBudgets;
      });
    }
  };

  // Navigation items shared by the sidebar and mobile navigation.
  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: "⌂" },
    { id: "transactions", label: "Transactions", icon: "↔" },
    { id: "budget", label: "Budget", icon: "▤" },
    { id: "reports", label: "Reports", icon: "▥" },
    { id: "profile", label: "Profile", icon: "♙" },
    { id: "settings", label: "Settings", icon: "⚙" },
  ];

  // Dashboard content.
  const renderDashboard = () => {
    const recentTransactions = [...transactions]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);

    return (
      <div className="dashboard-page">
        <div className="page-header">
          <div>
            <h1>Dashboard</h1>
            <p>Welcome back, {settings.name || "there"}!</p>
          </div>

          <div className="dashboard-date">
            {new Date().toLocaleDateString("en-BD", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </div>
        </div>

        {/* Main financial summary cards. */}
        <div className="summary-grid">
          <div className="summary-card balance-card">
            <p>Total Balance</p>
            <h2>{formatMoney(totals.balance)}</h2>
            <span>Your current balance</span>
          </div>

          <div className="summary-card income-card">
            <p>Total Income</p>
            <h2>{formatMoney(totals.income)}</h2>
            <span>All recorded income</span>
          </div>

          <div className="summary-card expense-card">
            <p>Total Expenses</p>
            <h2>{formatMoney(totals.expense)}</h2>
            <span>All recorded expenses</span>
          </div>
        </div>

        {/* Quick actions open the existing transaction forms. */}
        <section className="dashboard-section">
          <div className="section-heading">
            <h2>Quick Actions</h2>
          </div>

          <div className="quick-actions">
            <button
              className="quick-action-button"
              onClick={() => setModal("income")}
            >
              <span>＋</span>
              Add Income
            </button>

            <button
              className="quick-action-button"
              onClick={() => setModal("expense")}
            >
              <span>－</span>
              Add Expense
            </button>

            <button
              className="quick-action-button"
              onClick={() => setActivePage("budget")}
            >
              <span>▤</span>
              Manage Budget
            </button>

            <button
              className="quick-action-button"
              onClick={() => setActivePage("profile")}
            >
              <span>♙</span>
              My Profile
            </button>
          </div>
        </section>

        {/* Spending by category. */}
        <section className="dashboard-section">
          <div className="section-heading">
            <h2>Spending Overview</h2>
            <button
              className="text-link"
              onClick={() => setActivePage("reports")}
            >
              View Reports →
            </button>
          </div>

          {totals.expense > 0 ? (
            <div className="spending-list">
              {categories.expense.map((category) => {
                const amount = transactions
                  .filter(
                    (transaction) =>
                      transaction.type === "expense" &&
                      transaction.category === category
                  )
                  .reduce(
                    (sum, transaction) =>
                      sum + Number(transaction.amount || 0),
                    0
                  );

                if (amount === 0) return null;

                const percentage =
                  (amount / totals.expense) * 100;

                return (
                  <div className="spending-item" key={category}>
                    <div className="spending-item-header">
                      <span>{category}</span>
                      <strong>{formatMoney(amount)}</strong>
                    </div>

                    <div className="spending-progress">
                      <div
                        className="spending-progress-fill"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="empty-state">
              No expenses recorded yet. Add your first expense to see your
              spending overview.
            </p>
          )}
        </section>

        {/* Latest transactions. */}
        <section className="dashboard-section">
          <div className="section-heading">
            <h2>Recent Transactions</h2>
            <button
              className="text-link"
              onClick={() => setActivePage("transactions")}
            >
              View All →
            </button>
          </div>

          {recentTransactions.length > 0 ? (
            <div className="recent-transactions-list">
              {recentTransactions.map((transaction) => (
                <div
                  className="recent-transaction-item"
                  key={transaction.id}
                >
                  <div className="transaction-info">
                    <strong>
                      {transaction.description || transaction.category}
                    </strong>
                    <span>
                      {transaction.category} · {transaction.date}
                    </span>
                  </div>

                  <strong
                    className={
                      transaction.type === "income"
                        ? "income-text"
                        : "expense-text"
                    }
                  >
                    {transaction.type === "income" ? "+" : "-"}
                    {formatMoney(transaction.amount)}
                  </strong>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-state">
              No transactions yet.
            </p>
          )}
        </section>
      </div>
    );
  };

  // Display the selected page.
  const renderPage = () => {
    switch (activePage) {
      case "dashboard":
        return renderDashboard();

      case "transactions":
        return (
          <Transactions
            transactions={transactions}
            categories={categories}
            onEditTransaction={openEditTransaction}
            onDeleteTransaction={deleteTransaction}
          />
        );

      case "budget":
        return (
          <Budget
            transactions={transactions}
            budgets={budgets}
            setBudgets={setBudgets}
            categories={categories}
          />
        );

      case "reports":
        return (
          <Reports
            transactions={transactions}
            budgets={budgets}
            categories={categories}
          />
        );

      case "profile":
        return (
          <Profile
            settings={settings}
            setSettings={setSettings}
            transactions={transactions}
          />
        );

      case "settings":
        return (
          <Settings
            settings={settings}
            setSettings={setSettings}
            categories={categories}
            onAddCategory={addCategory}
            onDeleteCategory={deleteCategory}
            transactions={transactions}
            budgets={budgets}
          />
        );

      default:
        return renderDashboard();
    }
  };

  return (
    <div className="app-layout">
      {/* Main sidebar navigation. */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <img src={`${import.meta.env.BASE_URL}xpendroid_brand_assets_named_by_use/Web/Branding/sidebar-logo-128x128.png`} alt="Xpendroid Logo" className="brand-logo" />
          <div>
            <h2>Xpendroid</h2>
            <span>Personal Finance</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <p className="nav-heading">MENU</p>

          {navItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${
                activePage === item.id ? "active" : ""
              }`}
              onClick={() => setActivePage(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-profile">
          <div className="sidebar-avatar">
            {(settings.name || "U").charAt(0).toUpperCase()}
          </div>

          <div className="sidebar-profile-info">
            <strong>{settings.name || "Your Account"}</strong>
            <span>{settings.email || "Personal User"}</span>
          </div>
        </div>
      </aside>

      {/* Main content area. */}
      <main className="main-content">
        {renderPage()}
      </main>

      {/* Mobile bottom navigation. */}
      <nav className="mobile-bottom-nav">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={activePage === item.id ? "active" : ""}
            onClick={() => setActivePage(item.id)}
            aria-label={item.label}
          >
            <span>{item.icon}</span>
            <small>{item.label}</small>
          </button>
        ))}
      </nav>

      {/* Add Expense modal. */}
      {modal === "expense" && (
        <AddExpense
          onSave={addTransaction}
          onClose={() => setModal(null)}
          categories={categories.expense}
        />
      )}

      {/* Add Income modal. */}
      {modal === "income" && (
        <AddIncome
          onSave={addTransaction}
          onClose={() => setModal(null)}
          transactions={transactions}
          onDeleteTransaction={deleteTransaction}
          onEditTransaction={openEditTransaction}
          categories={categories.income}
        />
      )}

      {/* Edit Transaction modal. */}
      {modal === "edit" && editingTransaction && (
        <EditTransaction
          transaction={editingTransaction}
          onSave={updateTransaction}
          onClose={() => {
            setModal(null);
            setEditingTransaction(null);
          }}
          categories={categories}
        />
      )}
    </div>
  );
}
