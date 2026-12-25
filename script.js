
const client = window.supabaseClient;

const app = document.getElementById("app");
const statusMessage = document.getElementById("status-message");
const modal = document.getElementById("transaction-modal");
const form = document.getElementById("transaction-form");

const recentList = document.getElementById("recent-list");
const allList = document.getElementById("all-transactions-list");
const transactionListSearch = document.getElementById("search-transactions");

let currentUser = null;
let transactions = [];

function showMessage(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.style.color = isError ? "#e24b62" : "#6255e7";
}

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR"
  }).format(Number(value) || 0);
}

function todayLocal() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function displayDate(value) {
  if (!value) return "-";

  return new Date(value + "T00:00:00").toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric"
    }
  );
}


// AUTHENTICATION AND DASHBOARD PROTECTION

async function initializeApp() {
  if (!client) {
    app.hidden = false;
    showMessage("Supabase configuration is missing.", true);
    return;
  }

  try {
    const { data, error } = await client.auth.getSession();

    if (error) throw error;

    if (!data.session) {
      window.location.replace("login.html");
      return;
    }

    currentUser = data.session.user;

    document.getElementById("sidebar-user").textContent =
      currentUser.email || "My Account";

    document.getElementById("today-date").textContent =
      new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      });

    document.getElementById("transaction-date").value =
      todayLocal();

    app.hidden = false;

    await loadTransactions();

  } catch (error) {
    app.hidden = false;
    showMessage(error.message, true);
  }
}


// Handle logout in any tab or browser session change.
client?.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT") {
    window.location.replace("login.html");
  }
});


// LOAD USER TRANSACTIONS

async function loadTransactions() {
  const { data, error } = await client
    .from("transactions")
    .select("*")
    .order("transaction_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    showMessage(error.message, true);
    return;
  }

  transactions = data || [];

  updateDashboard();

  showMessage("Your account data is up to date.");
}


// TOTAL CALCULATIONS

function calculateTotals() {
  let income = 0;
  let expense = 0;

  transactions.forEach(item => {
    if (item.type === "income") {
      income += Number(item.amount);
    } else {
      expense += Number(item.amount);
    }
  });

  return {
    income,
    expense,
    balance: income - expense
  };
}


// UPDATE DASHBOARD

function updateDashboard() {
  const totals = calculateTotals();

  document.getElementById("balance-total").textContent =
    money(totals.balance);

  document.getElementById("income-total").textContent =
    money(totals.income);

  document.getElementById("expense-total").textContent =
    money(totals.expense);

  document.getElementById("transaction-count").textContent =
    transactions.length;

  document.getElementById("analytics-income").textContent =
    money(totals.income);

  document.getElementById("analytics-expense").textContent =
    money(totals.expense);

  document.getElementById("analytics-count").textContent =
    transactions.length;

  updateMonthlyOverview();
  updateCategoryChart();
  renderTransactions();
}


// MONTHLY OVERVIEW

function updateMonthlyOverview() {
  const now = new Date();

  const monthly = transactions.filter(item => {
    const date = new Date(item.transaction_date + "T00:00:00");

    return (
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear()
    );
  });

  const monthlyIncome = monthly
    .filter(item => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const monthlyExpense = monthly
    .filter(item => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const expenses = transactions.filter(
    item => item.type === "expense"
  );

  const average = expenses.length
    ? expenses.reduce(
        (sum, item) => sum + Number(item.amount), 0
      ) / expenses.length
    : 0;

  document.getElementById("monthly-income").textContent =
    money(monthlyIncome);

  document.getElementById("monthly-expense").textContent =
    money(monthlyExpense);

  document.getElementById("average-expense").textContent =
    money(average);

  document.getElementById("last-transaction").textContent =
    transactions.length ? transactions[0].title : "None";
}


// CATEGORY CHART

function updateCategoryChart() {
  const expenses = transactions.filter(
    item => item.type === "expense"
  );

  const categories = {};

  expenses.forEach(item => {
    const name = item.category || "Other";
    categories[name] = (categories[name] || 0) + Number(item.amount);
  });

  const sorted = Object.entries(categories)
    .sort((a, b) => b[1] - a[1]);

  const dashboardChart = document.getElementById("category-chart");
  const analyticsChart = document.getElementById("analytics-chart");

  dashboardChart.replaceChildren();
  analyticsChart.replaceChildren();

  if (!sorted.length) {
    dashboardChart.textContent = "No expense data available yet.";
    dashboardChart.className = "empty-state";

    analyticsChart.textContent =
      "Add expenses to see your category analysis.";
    analyticsChart.className = "empty-state";

    return;
  }

  const maximum = Math.max(...sorted.map(item => item[1]));

  sorted.forEach(([category, amount]) => {
    const row = document.createElement("div");
    row.className = "category-row";

    const info = document.createElement("div");
    info.className = "category-info";

    const name = document.createElement("span");
    name.textContent = category;

    const value = document.createElement("strong");
    value.textContent = money(amount);

    info.append(name, value);

    const track = document.createElement("div");
    track.className = "category-track";

    const fill = document.createElement("div");
    fill.className = "category-fill";
    fill.style.width = `${(amount / maximum) * 100}%`;

    track.appendChild(fill);
    row.append(info, track);

    dashboardChart.appendChild(row);
    analyticsChart.appendChild(row.cloneNode(true));
  });
}


// CREATE TABLE ROW

function createTransactionRow(item, showType = false) {
  const row = document.createElement("tr");

  const titleCell = document.createElement("td");

  const title = document.createElement("div");
  title.className = "transaction-title";
  title.textContent = item.title;

  const subtitle = document.createElement("div");
  subtitle.className = "transaction-subtitle";
  subtitle.textContent =
    item.payment_method || "Payment method not specified";

  titleCell.append(title, subtitle);

  const categoryCell = document.createElement("td");
  categoryCell.textContent = item.category || "Other";

  const dateCell = document.createElement("td");
  dateCell.textContent = displayDate(item.transaction_date);

  row.append(titleCell, categoryCell, dateCell);

  if (showType) {
    const typeCell = document.createElement("td");

    const badge = document.createElement("span");
    badge.className = item.type === "income"
      ? "type-badge income-badge"
      : "type-badge expense-badge";

    badge.textContent = item.type;

    typeCell.appendChild(badge);
    row.appendChild(typeCell);
  }

  const amountCell = document.createElement("td");

  amountCell.className = item.type === "income"
    ? "amount-income"
    : "amount-expense";

  amountCell.textContent =
    (item.type === "income" ? "+" : "-") + money(item.amount);

  row.appendChild(amountCell);

  const actionCell = document.createElement("td");

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-button";
  deleteButton.textContent = "Delete";
  deleteButton.dataset.deleteId = item.id;

  actionCell.appendChild(deleteButton);
  row.appendChild(actionCell);

  return row;
}


// RENDER TRANSACTIONS

function renderTransactions() {
  recentList.replaceChildren();
  allList.replaceChildren();

  if (!transactions.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 5;
    cell.className = "empty-state";
    cell.textContent = "No transactions yet.";

    row.appendChild(cell);
    recentList.appendChild(row);

    renderAllTransactions();
    return;
  }

  transactions.slice(0, 6).forEach(item => {
    recentList.appendChild(createTransactionRow(item, false));
  });

  renderAllTransactions();
}


function renderAllTransactions() {
  allList.replaceChildren();

  const query = transactionListSearch.value.trim().toLowerCase();

  const filtered = transactions.filter(item => {
    return (
      item.title.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query) ||
      item.type.toLowerCase().includes(query)
    );
  });

  if (!filtered.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 6;
    cell.className = "empty-state";
    cell.textContent = transactions.length
      ? "No matching transactions found."
      : "No transactions yet.";

    row.appendChild(cell);
    allList.appendChild(row);
    return;
  }

  filtered.forEach(item => {
    allList.appendChild(createTransactionRow(item, true));
  });
}


transactionListSearch.addEventListener("input", renderAllTransactions);


// NAVIGATION

function showPage(pageName) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active-page");
  });

  const target = document.getElementById(pageName + "-page");

  if (!target) return;

  target.classList.add("active-page");

  document.querySelectorAll(".nav-link").forEach(link => {
    link.classList.toggle(
      "active",
      link.dataset.page === pageName
    );
  });

  const headings = {
    dashboard: "Dashboard",
    transactions: "Transactions",
    analytics: "Analytics"
  };

  document.getElementById("page-heading").textContent =
    headings[pageName];
}


document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});


// MODAL

document.getElementById("open-modal").addEventListener("click", () => {
  modal.classList.add("show");
});

document.getElementById("close-modal").addEventListener("click", () => {
  modal.classList.remove("show");
});

modal.addEventListener("click", event => {
  if (event.target === modal) {
    modal.classList.remove("show");
  }
});


// ADD TRANSACTION TO SUPABASE

form.addEventListener("submit", async event => {
  event.preventDefault();

  const button = form.querySelector("button[type='submit']");
  button.disabled = true;

  showMessage("Saving transaction...");

  const transaction = {
    title: document.getElementById("title").value.trim(),
    type: document.getElementById("type").value,
    amount: Number(document.getElementById("amount").value),
    category: document.getElementById("category").value.trim(),
    payment_method:
      document.getElementById("payment-method").value || null,
    transaction_date:
      document.getElementById("transaction-date").value,
    notes:
      document.getElementById("notes").value.trim() || null
  };

  if (
    !transaction.title ||
    !transaction.category ||
    !transaction.transaction_date ||
    !Number.isFinite(transaction.amount) ||
    transaction.amount <= 0
  ) {
    showMessage("Please enter valid transaction details.", true);
    button.disabled = false;
    return;
  }

  try {
    // Supabase assigns user_id automatically using auth.uid().
    const { error } = await client
      .from("transactions")
      .insert(transaction);

    if (error) throw error;

    form.reset();

    document.getElementById("transaction-date").value =
      todayLocal();

    modal.classList.remove("show");

    showMessage("Transaction added successfully!");

    await loadTransactions();

  } catch (error) {
    showMessage(error.message, true);
  } finally {
    button.disabled = false;
  }
});


// DELETE TRANSACTION

document.addEventListener("click", async event => {
  const button = event.target.closest("[data-delete-id]");

  if (!button) return;

  const transactionId = button.dataset.deleteId;

  if (!confirm("Are you sure you want to delete this transaction?")) {
    return;
  }

  button.disabled = true;
  showMessage("Deleting transaction...");

  try {
    const { error } = await client
      .from("transactions")
      .delete()
      .eq("id", transactionId);

    if (error) throw error;

    showMessage("Transaction deleted successfully!");

    await loadTransactions();

  } catch (error) {
    showMessage(error.message, true);
    button.disabled = false;
  }
});


// LOGOUT

document.getElementById("logout-btn").addEventListener("click", async () => {
  const button = document.getElementById("logout-btn");

  button.disabled = true;
  button.textContent = "Logging out...";

  try {
    const { error } = await client.auth.signOut();

    if (error) throw error;

    window.location.replace("login.html");

  } catch (error) {
    showMessage(error.message, true);

    button.disabled = false;
    button.textContent = "↪ Log Out";
  }
});


// START APPLICATION

initializeApp();
