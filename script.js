const STORAGE_KEY = "expensely_transactions_v1";
const expenseCategories = ["Food & Dining","Travel & Transportation","Shopping","Education","Healthcare","Entertainment","Bills & Utilities","Rent & Housing","Sports & Fitness","Personal Care","Electronics & Gadgets","Groceries","Business Expenses","Other Expenses"];
const incomeCategories = ["Salary","Business Income","Freelancing","Pocket Money","Investment Returns","Gift Received","Rental Income","Other Income"];
const categoryIcons = {"Food & Dining":"☕","Travel & Transportation":"🚕","Shopping":"🛍","Education":"📚","Healthcare":"✚","Entertainment":"♫","Bills & Utilities":"⌁","Rent & Housing":"⌂","Sports & Fitness":"⚽","Personal Care":"✦","Electronics & Gadgets":"▣","Groceries":"▤","Business Expenses":"▥","Other Expenses":"•","Salary":"↗","Business Income":"▣","Freelancing":"⌘","Pocket Money":"₹","Investment Returns":"◈","Gift Received":"♧","Rental Income":"⌂","Other Income":"+"};

const $ = (id) => document.getElementById(id);
let transactions = loadTransactions();
let showAll = false;

function loadTransactions(){
  try { const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); return Array.isArray(data) ? data : []; }
  catch { return []; }
}
function saveTransactions(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions)); }
function uid(){ return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2); }
function money(value){ return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(Number(value)||0); }
function safe(value){ return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function formatDate(date){ if(!date) return "—"; return new Date(date+"T00:00:00").toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}); }
function monthKey(date){ return date ? date.slice(0,7) : ""; }
function monthLabel(key){ const [y,m]=key.split("-"); return new Date(Number(y),Number(m)-1,1).toLocaleDateString("en-IN",{month:"long",year:"numeric"}); }

function populateCategorySelect(type, selected){
  const categories = type === "income" ? incomeCategories : expenseCategories;
  $("transactionCategory").innerHTML = categories.map(c=>`<option value="${safe(c)}">${safe(c)}</option>`).join("");
  if(selected && categories.includes(selected)) $("transactionCategory").value=selected;
}
function refreshCategoryFilter(){
  const current=$("categoryFilter").value;
  const categories=[...new Set(transactions.map(t=>t.category))].sort();
  $("categoryFilter").innerHTML='<option value="all">All categories</option>'+categories.map(c=>`<option value="${safe(c)}">${safe(c)}</option>`).join("");
  if(categories.includes(current)) $("categoryFilter").value=current;
}
function refreshMonthFilter(){
  const current=$("monthFilter").value;
  const months=[...new Set(transactions.map(t=>monthKey(t.date)))].filter(Boolean).sort().reverse();
  $("monthFilter").innerHTML='<option value="all">All dates</option>'+months.map(m=>`<option value="${m}">${monthLabel(m)}</option>`).join("");
  if(months.includes(current)) $("monthFilter").value=current;
}
function totals(list=transactions){
  return list.reduce((a,t)=>{ if(t.type==="income")a.income+=Number(t.amount);else a.expense+=Number(t.amount);return a;},{income:0,expense:0});
}
function renderSummary(){
  const t=totals();
  $("totalBalance").textContent=money(t.income-t.expense);
  $("totalIncome").textContent=money(t.income);
  $("totalExpense").textContent=money(t.expense);
  $("transactionCount").textContent=transactions.length;
  $("overviewIncome").textContent=money(t.income);
  $("overviewExpense").textContent=money(t.expense);
  const max=Math.max(t.income,t.expense,1);
  $("incomeTrack").style.width=(t.income/max*100)+"%";
  $("expenseTrack").style.width=(t.expense/max*100)+"%";
  $("overviewMessage").textContent=transactions.length ? (t.income>=t.expense ? "Your recorded income is higher than your recorded expenses." : "Your recorded expenses are higher than your recorded income.") : "Your overview will update as you add transactions.";
}
function renderChart(){
  const expenses=transactions.filter(t=>t.type==="expense");
  const groups={}; expenses.forEach(t=>groups[t.category]=(groups[t.category]||0)+Number(t.amount));
  const entries=Object.entries(groups).sort((a,b)=>b[1]-a[1]);
  if(!entries.length){$("categoryChart").innerHTML='<div class="empty-chart">Add an expense to see your category breakdown.</div>';return;}
  const max=entries[0][1];
  $("categoryChart").innerHTML=entries.slice(0,6).map(([name,value])=>`<div class="chart-row"><span class="chart-name">${safe(name)}</span><div class="chart-track"><div class="chart-fill" style="width:${value/max*100}%"></div></div><span class="chart-amount">${money(value)}</span></div>`).join("");
}
function filteredTransactions(){
  const q=$("searchInput").value.trim().toLowerCase(),type=$("typeFilter").value,category=$("categoryFilter").value,month=$("monthFilter").value;
  return [...transactions].filter(t=>(type==="all"||t.type===type)&&(category==="all"||t.category===category)&&(month==="all"||monthKey(t.date)===month)&&(!q||[t.title,t.category,t.payment,t.note].join(" ").toLowerCase().includes(q))).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt-a.createdAt);
}
function renderTransactions(){
  const list=filteredTransactions(), visible=showAll?list:list.slice(0,7);
  $("transactionRows").innerHTML=visible.length?visible.map(t=>{
    const icon=categoryIcons[t.category]||"•",sign=t.type==="income"?"+":"−";
    return `<tr><td><div class="transaction-title"><span class="transaction-icon ${t.type}">${icon}</span><span>${safe(t.title)}${t.note?`<small style="display:block;color:#a0aaba;font-weight:400;margin-top:3px">${safe(t.note)}</small>`:""}</span></div></td><td><span class="category-pill">${safe(t.category)}</span></td><td>${formatDate(t.date)}</td><td>${safe(t.payment||"—")}</td><td class="amount ${t.type}">${sign}${money(t.amount)}</td><td><div class="row-actions"><button class="icon-btn" title="Edit" aria-label="Edit ${safe(t.title)}" data-edit="${t.id}">✎</button><button class="icon-btn" title="Delete" aria-label="Delete ${safe(t.title)}" data-delete="${t.id}">×</button></div></td></tr>`;
  }).join(""):'<tr><td colspan="6" class="empty-row">No matching transactions found.</td></tr>';
  $("showingCount").textContent=`Showing ${visible.length} of ${list.length} transaction${list.length===1?"":"s"}`;
  $("viewAllBtn").textContent=showAll?"Show recent":"View all";
}
function render(){
  renderSummary();renderChart();refreshCategoryFilter();refreshMonthFilter();renderTransactions();
}
function openModal(transaction){
  $("transactionForm").reset();
  $("transactionId").value=transaction?.id||"";
  $("transactionType").value=transaction?.type||"expense";
  populateCategorySelect($("transactionType").value,transaction?.category);
  $("amountInput").value=transaction?.amount??"";
  $("titleInput").value=transaction?.title??"";
  $("dateInput").value=transaction?.date||new Date().toISOString().slice(0,10);
  $("paymentInput").value=transaction?.payment||"UPI";
  $("noteInput").value=transaction?.note||"";
  $("modalTitle").textContent=transaction?"Edit transaction":"Add transaction";
  $("saveBtn").textContent=transaction?"Update transaction":"Save transaction";
  $("transactionModal").classList.remove("hidden");
  $("titleInput").focus();
}
function closeModal(){$("transactionModal").classList.add("hidden");}
let toastTimer;
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2500);}

$("openAddBtn").addEventListener("click",()=>openModal());
$("closeModalBtn").addEventListener("click",closeModal);
$("cancelBtn").addEventListener("click",closeModal);
$("transactionModal").addEventListener("click",e=>{if(e.target===$("transactionModal"))closeModal();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal();});
$("transactionType").addEventListener("change",()=>populateCategorySelect($("transactionType").value));
$("transactionForm").addEventListener("submit",e=>{
  e.preventDefault();
  const amount=Number($("amountInput").value);
  if(!Number.isFinite(amount)||amount<=0){toast("Enter an amount greater than zero.");return;}
  const id=$("transactionId").value;
  const existing=transactions.find(t=>t.id===id);
  const item={id:id||uid(),type:$("transactionType").value,amount,title:$("titleInput").value.trim(),category:$("transactionCategory").value,date:$("dateInput").value,payment:$("paymentInput").value,note:$("noteInput").value.trim(),createdAt:existing?.createdAt||Date.now()};
  if(!item.title||!item.date){toast("Please complete the required fields.");return;}
  if(existing)transactions=transactions.map(t=>t.id===id?item:t);else transactions.push(item);
  saveTransactions();render();closeModal();toast(existing?"Transaction updated.":"Transaction added.");
});
$("transactionRows").addEventListener("click",e=>{
  const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");
  if(edit){const t=transactions.find(x=>x.id===edit.dataset.edit);if(t)openModal(t);}
  if(del){const t=transactions.find(x=>x.id===del.dataset.delete);if(t&&confirm(`Delete "${t.title}"? This cannot be undone.`)){transactions=transactions.filter(x=>x.id!==t.id);saveTransactions();render();toast("Transaction deleted.");}}
});
["searchInput","typeFilter","categoryFilter","monthFilter"].forEach(id=>$(id).addEventListener(id==="searchInput"?"input":"change",()=>{showAll=true;renderTransactions();}));
$("clearFiltersBtn").addEventListener("click",()=>{$("searchInput").value="";$("typeFilter").value="all";$("categoryFilter").value="all";$("monthFilter").value="all";showAll=false;renderTransactions();});
$("viewAllBtn").addEventListener("click",()=>{showAll=!showAll;renderTransactions();});
$("todayLabel").textContent=new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).toUpperCase();
render();