import { useMemo, useState } from "react";

// Default profile values. Existing settings are preserved when these defaults
// are merged with the settings object received from App.jsx.
const DEFAULT_PROFILE = {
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

// Format money using the selected currency.
const formatMoney = (amount, currency = "BDT") => {
  const currencySymbols = {
    BDT: "৳",
    USD: "$",
    EUR: "€",
    GBP: "£",
  };

  const symbol = currencySymbols[currency] || `${currency} `;

  return `${symbol}${Number(amount || 0).toLocaleString("en-BD", {
    maximumFractionDigits: 2,
  })}`;
};

// Generate avatar initials from the user's display name.
const getInitials = (name) => {
  if (!name || !name.trim()) return "U";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
};

export default function Profile({
  settings = {},
  setSettings,
  transactions = [],
  onBack,
}) {
  // Merge defaults with saved settings so older users do not lose their data.
  const savedProfile = useMemo(
    () => ({
      ...DEFAULT_PROFILE,
      ...(settings || {}),
    }),
    [settings]
  );

  // Keep an editable copy of the profile separate from the saved app state.
  const [formData, setFormData] = useState(savedProfile);

  // Display clear feedback after saving or resetting the form.
  const [feedback, setFeedback] = useState({
    type: "",
    message: "",
  });

  // Calculate account statistics from the transactions already managed by App.
  const accountStats = useMemo(() => {
    const incomeTransactions = transactions.filter(
      (transaction) => transaction.type === "income"
    );

    const expenseTransactions = transactions.filter(
      (transaction) => transaction.type === "expense"
    );

    const totalIncome = incomeTransactions.reduce(
      (total, transaction) => total + Number(transaction.amount || 0),
      0
    );

    const totalExpense = expenseTransactions.reduce(
      (total, transaction) => total + Number(transaction.amount || 0),
      0
    );

    return {
      transactionCount: transactions.length,
      incomeCount: incomeTransactions.length,
      expenseCount: expenseTransactions.length,
      totalIncome,
      totalExpense,
    };
  }, [transactions]);

  // Update one form field while keeping all other profile fields unchanged.
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));

    // Clear old feedback when the user starts editing again.
    setFeedback({ type: "", message: "" });
  };

  // Save the profile through App's shared settings state.
  // App.jsx already persists that state to the "hisab-settings" localStorage key.
  const handleSave = (event) => {
    event.preventDefault();

    const cleanedProfile = {
      ...formData,
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      role: formData.role.trim(),
      bio: formData.bio.trim(),
      financialGoalNotes: formData.financialGoalNotes.trim(),
    };

    if (typeof setSettings === "function") {
      // Update the shared parent state without deleting existing settings.
      setSettings((currentSettings) => ({
        ...DEFAULT_PROFILE,
        ...(currentSettings || {}),
        ...cleanedProfile,
      }));
    } else {
      // Fallback for using this component without App-level settings state.
      // The normal Hisab integration should use setSettings instead.
      try {
        const currentSettings = JSON.parse(
          localStorage.getItem("hisab-settings") || "{}"
        );

        localStorage.setItem(
          "hisab-settings",
          JSON.stringify({
            ...DEFAULT_PROFILE,
            ...currentSettings,
            ...cleanedProfile,
          })
        );
      } catch (error) {
        console.error("Could not save profile settings:", error);

        setFeedback({
          type: "error",
          message: "Unable to save your profile. Please try again.",
        });

        return;
      }
    }

    setFormData(cleanedProfile);

    setFeedback({
      type: "success",
      message: "Your profile has been saved successfully.",
    });
  };

  // Reset unsaved edits to the last saved profile values.
  const handleReset = () => {
    setFormData(savedProfile);

    setFeedback({
      type: "info",
      message: "Your unsaved changes have been reset.",
    });
  };

  const displayName = formData.name.trim() || "Your Name";
  const initials = getInitials(formData.name);

  return (
    <div className="profile-page">
      {/* Page heading and optional back navigation. */}
      <div className="profile-page-header">
        <div>
          <p className="profile-eyebrow">ACCOUNT</p>
          <h1>My Profile</h1>
          <p className="profile-page-description">
            Manage your personal details and financial preferences.
          </p>
        </div>

        {onBack && (
          <button
            type="button"
            className="profile-back-button"
            onClick={onBack}
          >
            ← Back
          </button>
        )}
      </div>

      {/* Profile summary card. */}
      <section className="profile-summary-card">
        <div className="profile-summary-main">
          <div className="profile-avatar" aria-label="Profile initials">
            {initials}
          </div>

          <div className="profile-summary-details">
            <h2>{displayName}</h2>

            <p className="profile-summary-role">
              {formData.role || "Personal User"}
            </p>

            <p className="profile-summary-email">
              {formData.email || "No email address added"}
            </p>

            <p className="profile-summary-bio">
              {formData.bio || "Add a short introduction about yourself."}
            </p>
          </div>
        </div>

        <div className="profile-summary-badge">
          <span className="profile-status-dot" />
          Personal Account
        </div>
      </section>

      {/* Account statistics calculated from the app's existing data. */}
      <section className="profile-stats-grid">
        <div className="profile-stat-card">
          <span className="profile-stat-icon">↔</span>
          <div>
            <p>Total Transactions</p>
            <h3>{accountStats.transactionCount}</h3>
          </div>
        </div>

        <div className="profile-stat-card">
          <span className="profile-stat-icon">↗</span>
          <div>
            <p>Total Income</p>
            <h3>
              {formatMoney(accountStats.totalIncome, formData.currency)}
            </h3>
          </div>
        </div>

        <div className="profile-stat-card">
          <span className="profile-stat-icon">↘</span>
          <div>
            <p>Total Expenses</p>
            <h3>
              {formatMoney(accountStats.totalExpense, formData.currency)}
            </h3>
          </div>
        </div>

        <div className="profile-stat-card">
          <span className="profile-stat-icon">▤</span>
          <div>
            <p>Income Entries</p>
            <h3>{accountStats.incomeCount}</h3>
          </div>
        </div>

        <div className="profile-stat-card">
          <span className="profile-stat-icon">▣</span>
          <div>
            <p>Expense Entries</p>
            <h3>{accountStats.expenseCount}</h3>
          </div>
        </div>
      </section>

      {/* Editable profile form. */}
      <form className="profile-form-card" onSubmit={handleSave}>
        <div className="profile-section-heading">
          <div>
            <h2>Personal Information</h2>
            <p>Update the details associated with your account.</p>
          </div>
          <span className="profile-section-icon">♙</span>
        </div>

        <div className="profile-form-grid">
          <div className="profile-field">
            <label htmlFor="profile-name">Display Name</label>
            <input
              id="profile-name"
              name="name"
              type="text"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter your name"
              maxLength={80}
            />
          </div>

          <div className="profile-field">
            <label htmlFor="profile-email">Email Address</label>
            <input
              id="profile-email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="example@email.com"
              maxLength={120}
            />
          </div>

          <div className="profile-field">
            <label htmlFor="profile-phone">Phone Number</label>
            <input
              id="profile-phone"
              name="phone"
              type="tel"
              value={formData.phone}
              onChange={handleChange}
              placeholder="Enter phone number"
              maxLength={30}
            />
          </div>

          <div className="profile-field">
            <label htmlFor="profile-role">Role / Occupation</label>
            <input
              id="profile-role"
              name="role"
              type="text"
              value={formData.role}
              onChange={handleChange}
              placeholder="e.g. Personal User, Student"
              maxLength={80}
            />
          </div>

          <div className="profile-field profile-field-full">
            <label htmlFor="profile-bio">Short Bio</label>
            <textarea
              id="profile-bio"
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              placeholder="Write a little about yourself..."
              rows={3}
              maxLength={300}
            />
            <small>{formData.bio.length}/300 characters</small>
          </div>
        </div>

        <div className="profile-form-divider" />

        {/* Financial preferences are saved in the same shared settings object. */}
        <div className="profile-section-heading">
          <div>
            <h2>Financial Preferences</h2>
            <p>Choose how you want to manage and view your finances.</p>
          </div>
          <span className="profile-section-icon">৳</span>
        </div>

        <div className="profile-form-grid">
          <div className="profile-field">
            <label htmlFor="profile-currency">Preferred Currency</label>
            <select
              id="profile-currency"
              name="currency"
              value={formData.currency}
              onChange={handleChange}
            >
              <option value="BDT">BDT - Bangladeshi Taka (৳)</option>
              <option value="USD">USD - US Dollar ($)</option>
              <option value="EUR">EUR - Euro (€)</option>
              <option value="GBP">GBP - British Pound (£)</option>
            </select>
          </div>

          <div className="profile-field">
            <label htmlFor="profile-date-format">Date Format</label>
            <select
              id="profile-date-format"
              name="dateFormat"
              value={formData.dateFormat}
              onChange={handleChange}
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            </select>
          </div>

          <div className="profile-field">
            <label htmlFor="profile-language">Language</label>
            <select
              id="profile-language"
              name="language"
              value={formData.language}
              onChange={handleChange}
            >
              <option value="English">English</option>
              <option value="Bangla">বাংলা (Bangla)</option>
            </select>
          </div>

          <div className="profile-field">
            <label htmlFor="profile-theme">Appearance</label>
            <select
              id="profile-theme"
              name="theme"
              value={formData.theme}
              onChange={handleChange}
            >
              <option value="Light">Light</option>
              <option value="Dark">Dark</option>
              <option value="System">System Default</option>
            </select>
          </div>

          <div className="profile-field profile-field-full">
            <label htmlFor="profile-goal">Monthly Financial Goal / Notes</label>
            <textarea
              id="profile-goal"
              name="financialGoalNotes"
              value={formData.financialGoalNotes}
              onChange={handleChange}
              placeholder="Example: Save ৳10,000 every month, reduce dining expenses..."
              rows={4}
              maxLength={1000}
            />
            <small>
              {formData.financialGoalNotes.length}/1000 characters
            </small>
          </div>
        </div>

        {/* Save/reset feedback is shown directly above the form actions. */}
        {feedback.message && (
          <div
            className={`profile-feedback profile-feedback-${feedback.type}`}
            role="status"
          >
            {feedback.message}
          </div>
        )}

        <div className="profile-form-actions">
          <button
            type="button"
            className="profile-reset-button"
            onClick={handleReset}
          >
            Reset Changes
          </button>

          <button type="submit" className="profile-save-button">
            Save Profile
          </button>
        </div>
      </form>

      <p className="profile-footer-note">
        Your profile preferences are stored in this browser with your Hisab
        app data. They are not an online account or cloud-synced profile.
      </p>
    </div>
  );
}