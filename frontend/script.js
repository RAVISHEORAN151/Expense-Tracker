const token = localStorage.getItem("authToken");

if (!token) {
    window.location.replace("login.html");
}

const CATEGORIES = {
  food: { label: "Food", icon: "fa-utensils" },
  travel: { label: "Travel", icon: "fa-plane" },
  shopping: { label: "Shopping", icon: "fa-bag-shopping" },
  bills: { label: "Bills", icon: "fa-file-invoice-dollar" },
  entertainment: { label: "Entertainment", icon: "fa-film" },
  other: { label: "Other", icon: "fa-box" }
};

const moneyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const BASE_URL = "https://expense-tracker-backend.onrender.com/api";

const AUTH_URL = `${BASE_URL}/auth`;
const API_URL = `${BASE_URL}/expenses`;

function getAuthHeaders(extraHeaders = {}) {
  const token = localStorage.getItem("authToken");

  return {
    ...extraHeaders,
    Authorization: `Bearer ${token}`
  };
}

let expenses = [];
let editingId = null;
let selectedDateFormat = "dd-mm-yyyy";

const themeToggle = document.getElementById("theme-toggle");
const themeIcon = document.getElementById("theme-icon");

function applyTheme(theme, persist = true) {
  const isDark = theme === "dark";

  document.documentElement.dataset.theme = isDark ? "dark" : "light";

  themeIcon.className = isDark
    ? "fa-solid fa-sun"
    : "fa-solid fa-moon";

  themeToggle.setAttribute("aria-checked", String(isDark));

  themeToggle.setAttribute(
    "aria-label",
    isDark ? "Switch to light mode" : "Switch to dark mode"
  );

  if (persist) {
    localStorage.setItem(
      "expense-tracker-theme",
      isDark ? "dark" : "light"
    );
  }
}

applyTheme(
  localStorage.getItem("expense-tracker-theme") ||
  document.documentElement.dataset.theme ||
  "light",
  false
);

themeToggle.addEventListener("click", () => {
  const currentTheme = document.documentElement.dataset.theme;

  applyTheme(currentTheme === "dark" ? "light" : "dark");
});

const clockDate = document.getElementById("clock-date");
const clockTime = document.getElementById("clock-time");

function localTodayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;

  return new Date(now.getTime() - offset)
    .toISOString()
    .slice(0, 10);
}

function updateClock() {
  const now = new Date();

  clockDate.textContent = now.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata"
  });

  clockTime.textContent = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata"
  });
}

setInterval(updateClock, 1000);

const dateTimeEl = document.getElementById("date-time");

const expenseForm = document.getElementById("expense-form");
const itemInput = document.getElementById("items");
const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("selects");
const dateInput = document.getElementById("date");

const errorMessage = document.getElementById("error-message");

const totalExpenseEl = document.getElementById("total-expense");
const expenseCountEl = document.getElementById("expense-count");

const clearAllBtn = document.getElementById("clear-all");

const searchInput = document.getElementById("search-input");
const categoryFilter = document.getElementById("category-filter");

const expenseBody = document.getElementById("expense-body");
const tableWrap = document.getElementById("table-wrap");
const emptyState = document.getElementById("empty-state");

function formatMoney(value) {
  return moneyFormatter.format(Number(value) || 0);
}

// Convert YYYY-MM-DD into the user's selected format.
function formatDate(dateString) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return dateString;
  }

  const [year, month, day] = dateString.split("-");

  switch (selectedDateFormat) {
    case "dd-mm-yyyy":
      return `${day}-${month}-${year}`;

    case "mm-dd-yyyy":
      return `${month}-${day}-${year}`;

    case "yyyy-mm-dd":
      return `${year}-${month}-${day}`;

    default:
      return `${day}-${month}-${year}`;
  }
}

// Convert today's ISO date into the selected format.
function formatDateForInput(dateString) {
  return formatDate(dateString);
}

// Convert user-entered date into YYYY-MM-DD for MongoDB.
function parseDateInput(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return value;
}

function showError(message) {
  errorMessage.textContent = message;
}

function clearError() {
  errorMessage.textContent = "";
}

// Supports both MongoDB _id and normal id.
function normalizeExpense(expense) {
  if (!expense || typeof expense !== "object") {
    return null;
  }

  const name = String(expense.name || "").trim();
  const amount = Number(expense.amount);

  const rawCategory = String(expense.category || "other");

  const category = CATEGORIES[rawCategory]
    ? rawCategory
    : "other";

  const rawDate = String(expense.date || "");

  const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
    ? rawDate
    : localTodayISO();

  const id = expense.id ?? expense._id;

  if (
    !name ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    id === undefined ||
    id === null
  ) {
    return null;
  }

  return {
    id: String(id),
    name,
    amount,
    category,
    date,
    createdAt: expense.createdAt
      ? new Date(expense.createdAt).getTime()
      : Date.now()
  };
}

// Load the user's saved date preference.
async function loadDatePreference() {
  const token = localStorage.getItem("authToken");

  if (!token) {
    window.location.href = "login.html";
    return;
  }

  try {
    const response = await fetch(`${AUTH_URL}/me`, {
      method: "GET",
      headers: getAuthHeaders()
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to load user preferences.");
    }

    const user = data.user;

    selectedDateFormat =
      user?.preferences?.dateFormat || "dd-mm-yyyy";

    localStorage.setItem("loggedInUser", JSON.stringify(user));

  } catch (error) {
    showError(error.message);
  }
}

function getVisibleExpenses() {
  const query = searchInput.value.trim().toLowerCase();
  const selectedCategory = categoryFilter.value;

  return expenses
    .filter((expense) => {
      const matchesCategory =
        selectedCategory === "all" ||
        expense.category === selectedCategory;

      const categoryLabel =
        CATEGORIES[expense.category]?.label || "";

      const matchesSearch =
        !query ||
        expense.name.toLowerCase().includes(query) ||
        categoryLabel.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      const dateDifference = b.date.localeCompare(a.date);

      return dateDifference || b.createdAt - a.createdAt;
    });
}

function makeCell(label, content) {
  const td = document.createElement("td");

  td.dataset.label = label;

  if (Array.isArray(content)) {
    content.forEach((node) => td.appendChild(node));
  } else if (content instanceof Node) {
    td.appendChild(content);
  } else {
    td.textContent = content;
  }

  return td;
}

function createActionButton(label, action, className) {
  const button = document.createElement("button");

  const icons = {
    edit: "fa-pen-to-square",
    delete: "fa-trash-can",
    save: "fa-floppy-disk",
    cancel: "fa-xmark"
  };

  button.type = "button";
  button.dataset.action = action;
  button.className = `btn ${className}`;
  button.title = label;
  button.setAttribute("aria-label", label);

  const icon = document.createElement("i");
  icon.className = `fa-solid ${icons[action]}`;
  icon.setAttribute("aria-hidden", "true");

  button.appendChild(icon);

  return button;
}

function categoryOptions(selectedValue) {
  return Object.entries(CATEGORIES)
    .map(([value, category]) => {
      const selected =
        value === selectedValue ? " selected" : "";

      return `<option value="${value}"${selected}>${category.label}</option>`;
    })
    .join("");
}

function renderReadRow(expense) {
  const tr = document.createElement("tr");

  tr.dataset.id = expense.id;

  const amount = document.createElement("span");
  amount.className = "money";
  amount.textContent = formatMoney(expense.amount);

  const category =
    CATEGORIES[expense.category] || CATEGORIES.other;

  const badge = document.createElement("span");
  badge.className = "badge";

  const categoryIcon = document.createElement("i");
  categoryIcon.className = `fa-solid ${category.icon}`;
  categoryIcon.setAttribute("aria-hidden", "true");

  const categoryLabel = document.createElement("span");
  categoryLabel.textContent = category.label;

  badge.append(categoryIcon, categoryLabel);

  const actions = document.createElement("div");
  actions.className = "actions";

  actions.append(
    createActionButton("Edit", "edit", "btn-edit"),
    createActionButton("Delete", "delete", "btn-delete")
  );

  tr.append(
    makeCell("Item", expense.name),
    makeCell("Amount", amount),
    makeCell("Category", badge),
    makeCell("Date", formatDate(expense.date)),
    makeCell("Actions", actions)
  );

  return tr;
}

function renderEditRow(expense) {
  const tr = document.createElement("tr");

  tr.dataset.id = expense.id;

  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.value = expense.name;
  nameInput.dataset.field = "name";
  nameInput.setAttribute("aria-label", "Expense item name");

  const amountInputEdit = document.createElement("input");
  amountInputEdit.type = "number";
  amountInputEdit.min = "0.01";
  amountInputEdit.step = "0.01";
  amountInputEdit.value = expense.amount;
  amountInputEdit.dataset.field = "amount";
  amountInputEdit.setAttribute("aria-label", "Expense amount");

  const categorySelect = document.createElement("select");
  categorySelect.dataset.field = "category";
  categorySelect.setAttribute("aria-label", "Expense category");
  categorySelect.innerHTML = categoryOptions(expense.category);

  const dateInputEdit = document.createElement("input");
   dateInputEdit.type = "date";
   dateInputEdit.value = expense.date;
  dateInputEdit.dataset.field = "date";
  dateInputEdit.setAttribute("aria-label", "Expense date");

  const actions = document.createElement("div");
  actions.className = "actions";

  actions.append(
    createActionButton("Save", "save", "btn-save"),
    createActionButton("Cancel", "cancel", "btn-cancel")
  );

  tr.append(
    makeCell("Item", nameInput),
    makeCell("Amount", amountInputEdit),
    makeCell("Category", categorySelect),
    makeCell("Date", dateInputEdit),
    makeCell("Actions", actions)
  );

  return tr;
}

function render() {
  const visibleExpenses = getVisibleExpenses();

  const total = expenses.reduce(
    (sum, expense) => sum + expense.amount,
    0
  );

  totalExpenseEl.textContent = formatMoney(total);
  expenseCountEl.textContent = String(expenses.length);

  clearAllBtn.hidden = expenses.length === 0;
  expenseBody.innerHTML = "";

  visibleExpenses.forEach((expense) => {
    const row =
      editingId === expense.id
        ? renderEditRow(expense)
        : renderReadRow(expense);

    expenseBody.appendChild(row);
  });

  const hasVisibleExpenses = visibleExpenses.length > 0;

  tableWrap.hidden = !hasVisibleExpenses;
  emptyState.hidden = hasVisibleExpenses;

  if (!hasVisibleExpenses) {
    const emptyTitle = emptyState.querySelector("h3");
    const emptyText = emptyState.querySelector("p");

    if (expenses.length === 0) {
      emptyTitle.textContent = "No expenses yet";
      emptyText.textContent =
        "Add your first expense using the form above.";
    } else {
      emptyTitle.textContent = "No matching expenses";
      emptyText.textContent =
        "Try a different search term or category.";
    }
  }
}

// ADD EXPENSE
expenseForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearError();

  const name = itemInput.value.trim();
  const amount = Number(amountInput.value);
  const category = categoryInput.value;
  const date = parseDateInput(dateInput.value);

  if (!name) {
    showError("Please enter an item name.");
    itemInput.focus();
    return;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    showError("Please enter an amount greater than zero.");
    amountInput.focus();
    return;
  }

  if (!category || !CATEGORIES[category]) {
    showError("Please choose a category.");
    categoryInput.focus();
    return;
  }

  if (!date) {
    showError(`Please enter a valid date in ${selectedDateFormat.toUpperCase()} format.`);
    dateInput.focus();
    return;
  }

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: getAuthHeaders({
        "Content-Type": "application/json"
      }),
      body: JSON.stringify({
        name,
        amount,
        category,
        date
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to add expense.");
    }

    const newExpense = normalizeExpense(data.expense);

    if (!newExpense) {
      throw new Error("Invalid expense received from server.");
    }

    expenses.push(newExpense);

    expenseForm.reset();
    dateInput.value = localTodayISO();

    editingId = null;
    render();
    itemInput.focus();

  } catch (error) {
    showError(error.message);
  }
});

// EDIT, CANCEL, DELETE AND SAVE
expenseBody.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const row = button.closest("tr");
  const id = row?.dataset.id;

  if (!id) return;

  const action = button.dataset.action;

  const expense = expenses.find(
    (entry) => entry.id === id
  );

  if (!expense) return;

  // EDIT EXPENSE
  if (action === "edit") {
    editingId = id;
    clearError();
    render();
    return;
  }

  // CANCEL EDITING
  if (action === "cancel") {
    editingId = null;
    clearError();
    render();
    return;
  }

  // DELETE ONE EXPENSE
  if (action === "delete") {
    const shouldDelete = window.confirm(
      `Delete "${expense.name}"?`
    );

    if (!shouldDelete) return;

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete expense.");
      }

      expenses = expenses.filter(
        (entry) => entry.id !== id
      );

      if (editingId === id) {
        editingId = null;
      }

      clearError();
      render();

    } catch (error) {
      showError(error.message);
    }

    return;
  }

  // SAVE UPDATED EXPENSE
  if (action === "save") {
    const editedName = row
      .querySelector('[data-field="name"]')
      .value.trim();

    const editedAmount = Number(
      row.querySelector('[data-field="amount"]').value
    );

    const editedCategory = row
      .querySelector('[data-field="category"]')
      .value;

    const editedDate = parseDateInput(
      row.querySelector('[data-field="date"]').value
    );

    if (!editedName) {
      showError("The item name cannot be empty.");
      return;
    }

    if (!Number.isFinite(editedAmount) || editedAmount <= 0) {
      showError("The amount must be greater than zero.");
      return;
    }

    if (!CATEGORIES[editedCategory] || !editedDate) {
      showError(`Please choose a valid category and enter a date in ${selectedDateFormat.toUpperCase()} format.`);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: getAuthHeaders({
          "Content-Type": "application/json"
        }),
        body: JSON.stringify({
          name: editedName,
          amount: editedAmount,
          category: editedCategory,
          date: editedDate
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update expense.");
      }

      const updatedExpense = normalizeExpense(data.expense);

      if (!updatedExpense) {
        throw new Error("Invalid expense received from server.");
      }

      expenses = expenses.map((entry) =>
        entry.id === id ? updatedExpense : entry
      );

      editingId = null;
      clearError();
      render();

    } catch (error) {
      showError(error.message);
    }
  }
});

searchInput.addEventListener("input", render);

categoryFilter.addEventListener("change", () => {
  editingId = null;
  render();
});

// DELETE ALL EXPENSES
clearAllBtn.addEventListener("click", async () => {
  if (expenses.length === 0) return;

  const shouldClear = window.confirm(
    "Delete all expenses? This action cannot be undone."
  );

  if (!shouldClear) return;

  try {
    const response = await fetch(API_URL, {
      method: "DELETE",
      headers: getAuthHeaders()
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to delete all expenses.");
    }

    expenses = [];
    editingId = null;

    clearError();
    render();

  } catch (error) {
    showError(error.message);
  }
});

// LOAD EXPENSES FROM MONGODB
async function loadExpenses() {
  try {
    const response = await fetch(API_URL, {
      method: "GET",
      headers: getAuthHeaders()
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to load expenses.");
    }

    clearError();

    expenses = (data.expenses || [])
      .map(normalizeExpense)
      .filter(Boolean);

    render();

  } catch (error) {
    showError(error.message);
    render();
  }
}

// INITIALIZE DASHBOARD
async function init() {
  await loadDatePreference();

  dateInput.placeholder = selectedDateFormat.toUpperCase();
  dateInput.value = formatDateForInput(localTodayISO());

  updateClock();

  await loadExpenses();
}

init();

const logoutBtn = document.getElementById("logout-btn");

logoutBtn.addEventListener("click", (event) => {
  event.preventDefault();

  localStorage.removeItem("authToken");
  localStorage.removeItem("loggedInUser");

  window.location.replace("login.html");
});