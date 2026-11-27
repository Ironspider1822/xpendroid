
import { useState } from "react";
import { getLocalDateString } from "./dateUtils";

const isRecord = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const isStringList = (value) =>
  Array.isArray(value) &&
  value.every((item) => typeof item === "string" && item.trim());

const isValidTransaction = (transaction) =>
  isRecord(transaction) &&
  typeof transaction.id === "string" &&
  (transaction.type === "income" || transaction.type === "expense") &&
  Number.isFinite(Number(transaction.amount)) &&
  Number(transaction.amount) > 0 &&
  typeof transaction.category === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(transaction.date) &&
  (transaction.description === undefined ||
    typeof transaction.description === "string");

const isValidBackup = (data) =>
  isRecord(data) &&
  data.app === "Hisab" &&
  Array.isArray(data.transactions) &&
  data.transactions.every(isValidTransaction) &&
  isRecord(data.categories) &&
  isStringList(data.categories.expense) &&
  data.categories.expense.includes("Other") &&
  isStringList(data.categories.income) &&
  data.categories.income.includes("Other") &&
  isRecord(data.budgets) &&
  Object.values(data.budgets).every(
    (value) => Number.isFinite(Number(value)) && Number(value) > 0
  ) &&
  (data.settings === undefined || isRecord(data.settings));

function Settings({
  settings,
  setSettings,
  categories,
  onAddCategory,
  onDeleteCategory,
  transactions = [],
  budgets = {},
}) {
  const [newExpenseCategory, setNewExpenseCategory] = useState("");
  const [newIncomeCategory, setNewIncomeCategory] = useState("");
  const [message, setMessage] = useState("");

  const update = (field, value) => {
    setSettings((previous) => ({ ...previous, [field]: value }));
    setMessage("");
  };

  const add = (type) => {
    const value = type === "expense" ? newExpenseCategory : newIncomeCategory;
    if (!onAddCategory(type, value)) return;

    if (type === "expense") setNewExpenseCategory("");
    else setNewIncomeCategory("");

    setMessage("Category added successfully.");
  };

  const exportBackup = () => {
    // Export all four data collections together to make restoration complete.
    const backup = {
      app: "Hisab",
      version: 1,
      exportedAt: new Date().toISOString(),
      transactions,
      categories,
      budgets,
      settings,
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `hisab-backup-${getLocalDateString()}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importBackup = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);

        if (!isValidBackup(data)) {
          throw new Error("This is not a valid Hisab backup.");
        }

        if (!window.confirm("Replace your current data with this backup?")) return;

        // Restore the backup into the app's known storage keys.
        localStorage.setItem("hisab-transactions", JSON.stringify(data.transactions));
        localStorage.setItem("hisab-categories", JSON.stringify(data.categories));
        localStorage.setItem("hisab-budgets", JSON.stringify(data.budgets));
        localStorage.setItem("hisab-settings", JSON.stringify(data.settings || {}));

        alert("Backup restored. The app will reload.");
        window.location.reload();
      } catch (error) {
        alert(error.message || "Unable to read backup.");
      } finally {
        event.target.value = "";
      }
    };

    reader.readAsText(file);
  };

  const clearData = () => {
    if (!window.confirm(
      "This permanently deletes transactions, budgets, categories and settings from this browser. Export a backup first. Continue?"
    )) return;

    [
      "hisab-transactions",
      "hisab-categories",
      "hisab-budgets",
      "hisab-settings",
    ].forEach((key) => localStorage.removeItem(key));

    window.location.reload();
  };

  const categoryManager = (type, value, setValue) => (
    <div className="category-manager">
      <div className="category-add-row">
        <input value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={`New ${type} category`}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(type);
            }
          }} />
        <button className="btn-primary" onClick={() => add(type)}>＋ Add</button>
      </div>

      <div className="category-chip-list">
        {categories[type].map((name) => (
          <div className="category-chip" key={name}>
            <span>{name}</span>
            {name !== "Other" && (
              <button title={`Delete ${name}`}
                onClick={() => onDeleteCategory(type, name)}>✕</button>
            )}
          </div>
        ))}
      </div>
      <small className="muted">Other is protected as a fallback category.</small>
    </div>
  );

  return (
    <div className="page-content">
      <div className="page-heading">
        <div><p className="eyebrow">PERSONALIZE HISAB</p><h1>Settings & Profile</h1>
          <p>Manage your profile, categories and data.</p></div>
      </div>

      <section className="panel">
        <h2>Profile Information</h2>
        <div className="settings-form-grid">
          <div><label>Full Name</label>
            <input value={settings.name || ""} placeholder="Your name"
              onChange={(e) => update("name", e.target.value)} /></div>
          <div><label>Email</label>
            <input type="email" value={settings.email || ""} placeholder="Email address"
              onChange={(e) => update("email", e.target.value)} /></div>
          <div><label>Phone</label>
            <input value={settings.phone || ""} placeholder="Phone number"
              onChange={(e) => update("phone", e.target.value)} /></div>
        </div>
        <button className="btn-primary settings-save"
          onClick={() => {
            localStorage.setItem("hisab-settings", JSON.stringify(settings));
            setMessage("Profile saved.");
          }}>Save Profile</button>
      </section>

      <section className="panel">
        <h2>Preferences</h2>
        <div className="settings-form-grid">
          <div><label>Currency</label>
            <select value={settings.currency || "BDT"}
              onChange={(e) => update("currency", e.target.value)}>
              <option value="BDT">Bangladeshi Taka (৳)</option>
              <option value="USD">US Dollar ($)</option>
              <option value="EUR">Euro (€)</option>
              <option value="GBP">British Pound (£)</option>
            </select></div>
          <div><label>Date Format</label>
            <select value={settings.dateFormat || "DD/MM/YYYY"}
              onChange={(e) => update("dateFormat", e.target.value)}>
              <option>DD/MM/YYYY</option><option>MM/DD/YYYY</option><option>YYYY-MM-DD</option>
            </select></div>
          <div><label>Language</label>
            <select value={settings.language || "English"}
              onChange={(e) => update("language", e.target.value)}>
              <option>English</option><option>Bangla</option>
            </select></div>
          <div><label>Theme</label>
            <select value={settings.theme || "Light"}
              onChange={(e) => update("theme", e.target.value)}>
              <option>Light</option><option>Dark</option><option>System</option>
            </select></div>
        </div>
        <p className="muted">These preferences are saved, but currency conversion, translation and dark theme styling are not implemented in this version.</p>
        <button className="btn-primary settings-save"
          onClick={() => {
            localStorage.setItem("hisab-settings", JSON.stringify(settings));
            setMessage("Preferences saved.");
          }}>Save Preferences</button>
      </section>

      <section className="panel">
        <h2>Expense Categories</h2>
        <p className="muted">Add or remove categories used when recording expenses.</p>
        {categoryManager("expense", newExpenseCategory, setNewExpenseCategory)}
      </section>

      <section className="panel">
        <h2>Income Categories</h2>
        <p className="muted">Manage your income sources.</p>
        {categoryManager("income", newIncomeCategory, setNewIncomeCategory)}
      </section>

      <section className="panel">
        <h2>Data & Backup</h2>
        <div className="backup-actions">
          <div><strong>Export Backup</strong><p className="muted">Download your transactions, categories, budgets and settings.</p>
            <button className="btn-secondary" onClick={exportBackup}>↓ Export JSON</button></div>
          <div><strong>Import Backup</strong><p className="muted">Restore a previously exported Hisab backup.</p>
            <label className="file-button">↑ Choose Backup
              <input type="file" accept=".json,application/json" onChange={importBackup} />
            </label></div>
          <div className="danger-zone"><strong>Clear All Data</strong><p className="muted">Permanently delete local Hisab data.</p>
            <button className="btn-danger" onClick={clearData}>Clear Data</button></div>
        </div>
      </section>

      {message && <p className="success-message">✓ {message}</p>}
      <p className="muted">Hisab stores data in this browser. Export backups regularly.</p>
    </div>
  );
}

export default Settings;
