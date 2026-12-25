const client = window.supabaseClient;

const form = document.getElementById("transaction-form");

const transactionList =
  document.getElementById("transaction-list");

const statusMessage =
  document.getElementById("status-message");

let transactions = [];

function showMessage(message) {
  statusMessage.textContent = message;
}

function formatCurrency(value) {

  return new Intl.NumberFormat("en-IN", {

    style: "currency",
    currency: "INR"

  }).format(Number(value));

}

function todayLocal() {

  const date = new Date();

  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;

}

// Check authentication before showing dashboard.
async function initializeDashboard() {

  if (!client) {

    showMessage("Supabase configuration is missing.");
    return;

  }

  try {

    const { data, error } =
      await client.auth.getSession();

    if (error) throw error;

    if (!data.session) {

      window.location.replace("login.html");
      return;

    }

    document.getElementById("user-email").textContent =
      data.session.user.email || "Logged in";

    document.getElementById("transaction-date").value =
      todayLocal();

    await loadTransactions();

  } catch (error) {

    showMessage(error.message);

  }

}

// Load only transactions permitted by Supabase RLS.
async function loadTransactions() {

  transactionList.textContent = "Loading transactions...";

  const { data, error } = await client

    .from("transactions")

    .select("*")

    .order("transaction_date", {
      ascending: false
    })

    .order("created_at", {
      ascending: false
    });

  if (error) {

    transactionList.textContent = error.message;
    return;

  }

  transactions = data || [];

  renderTransactions();

}

// Calculate totals and display transactions.
function renderTransactions() {

  let income = 0;
  let expense = 0;

  transactions.forEach(item => {

    if (item.type === "income") {

      income += Number(item.amount);

    } else {

      expense += Number(item.amount);

    }

  });

  document.getElementById("income-total").textContent =
    formatCurrency(income);

  document.getElementById("expense-total").textContent =
    formatCurrency(expense);

  document.getElementById("balance-total").textContent =
    formatCurrency(income - expense);

  transactionList.replaceChildren();

  if (transactions.length === 0) {

    transactionList.textContent =
      "No transactions yet. Add your first transaction.";

    return;

  }

  transactions.forEach(item => {

    const card = document.createElement("article");

    card.className = "transaction-item";

    const info = document.createElement("div");

    info.className = "transaction-info";

    const title = document.createElement("h3");

    title.textContent = item.title;

    const details = document.createElement("p");

    details.textContent =
      `${item.category} | ${item.payment_method || "Not specified"} | ${item.transaction_date}`;

    info.append(title, details);

    const right = document.createElement("div");

    right.className = "transaction-right";

    const amount = document.createElement("div");

    amount.className =
      "transaction-amount " + item.type;

    const prefix =
      item.type === "income" ? "+" : "-";

    amount.textContent =
      prefix + formatCurrency(item.amount);

    const deleteButton = document.createElement("button");

    deleteButton.className = "delete-btn";

    deleteButton.textContent = "Delete";

    deleteButton.dataset.deleteId = item.id;

    right.append(amount, deleteButton);

    card.append(info, right);

    transactionList.append(card);

  });

}

// Add transaction to Supabase.
form.addEventListener("submit", async (event) => {

  event.preventDefault();

  const title =
    document.getElementById("title").value.trim();

  const type =
    document.getElementById("type").value;

  const amount =
    Number(document.getElementById("amount").value);

  const category =
    document.getElementById("category").value.trim();

  const paymentMethod =
    document.getElementById("payment-method").value;

  const transactionDate =
    document.getElementById("transaction-date").value;

  const notes =
    document.getElementById("notes").value.trim();

  if (
    !title ||
    !category ||
    !transactionDate ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {

    showMessage("Please enter valid transaction details.");
    return;

  }

  const button = form.querySelector("button[type='submit']");

  button.disabled = true;

  showMessage("Adding transaction...");

  try {

    const { error } = await client

      .from("transactions")

      .insert({

        title: title,

        type: type,

        amount: amount,

        category: category,

        payment_method: paymentMethod || null,

        transaction_date: transactionDate,

        notes: notes || null

      });

    if (error) throw error;

    form.reset();

    document.getElementById("transaction-date").value =
      todayLocal();

    showMessage("Transaction added successfully!");

    await loadTransactions();

  } catch (error) {

    showMessage(error.message);

  } finally {

    button.disabled = false;

  }

});

// Delete a transaction.
transactionList.addEventListener("click", async (event) => {

  const button =
    event.target.closest("[data-delete-id]");

  if (!button) return;

  const transactionId = button.dataset.deleteId;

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

    showMessage(error.message);

    button.disabled = false;

  }

});

// Logout.
document.getElementById("logout-btn")
  .addEventListener("click", async () => {

    const button = document.getElementById("logout-btn");

    button.disabled = true;

    const { error } = await client.auth.signOut();

    if (error) {

      showMessage(error.message);
      button.disabled = false;
      return;

    }

    window.location.replace("login.html");

  });

// Start application.
initializeDashboard();  