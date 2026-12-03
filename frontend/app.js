const API = (window.APP_CONFIG?.API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '');
const $ = (id) => document.getElementById(id);
let token = localStorage.getItem('spendwise_token');
let currentUser = JSON.parse(localStorage.getItem('spendwise_user') || 'null');
let transactions = [];
let editingId = null;
let categoryChart = null;
let authMode = 'login';

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value || 0));
const today = new Date();
const localDate = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

async function api(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}
function toast(message) {
  $('toast').textContent = message; $('toast').classList.add('show');
  setTimeout(() => $('toast').classList.remove('show'), 2600);
}
function setAuth(data) {
  token = data.token; currentUser = data.user;
  localStorage.setItem('spendwise_token', token);
  localStorage.setItem('spendwise_user', JSON.stringify(currentUser));
  closeModal('authModal'); updateProfile(); loadTransactions();
}
function updateProfile() {
  const name = currentUser?.fullName || 'Guest';
  $('profileName').textContent = name; $('avatar').textContent = name.charAt(0).toUpperCase();
  $('welcomeTitle').textContent = currentUser ? `Welcome back, ${name.split(' ')[0]}.` : 'Your money, in focus.';
}
function openModal(id) { $(id).classList.add('show'); }
function closeModal(id) { $(id).classList.remove('show'); }
function showAuth(mode = 'login') {
  authMode = mode;
  $('authTitle').textContent = mode === 'login' ? 'Welcome back' : 'Create your account';
  $('authSubtitle').textContent = mode === 'login' ? 'Sign in to manage your money.' : 'Start building better money habits today.';
  $('authSubmit').textContent = mode === 'login' ? 'Sign in' : 'Create account';
  $('nameField').hidden = mode === 'login';
  $('switchAuth').innerHTML = mode === 'login' ? 'New here? <button type="button">Create an account</button>' : 'Already registered? <button type="button">Sign in</button>';
  $('authError').textContent = '';
  openModal('authModal');
}
$('switchAuth').addEventListener('click', () => showAuth(authMode === 'login' ? 'register' : 'login'));
$('authClose').addEventListener('click', () => { if (!token) toast('Sign in or create an account to use the tracker.'); closeModal('authModal'); });
$('authForm').addEventListener('submit', async (e) => {
  e.preventDefault(); $('authError').textContent = '';
  try {
    const payload = { email: $('email').value, password: $('password').value };
    if (authMode === 'register') payload.fullName = $('fullName').value;
    const data = await api(`/auth/${authMode === 'login' ? 'login' : 'register'}`, { method: 'POST', body: JSON.stringify(payload) });
    setAuth(data); toast(authMode === 'login' ? 'Signed in successfully.' : 'Account created successfully.');
  } catch (err) { $('authError').textContent = err.message; }
});
$('logoutBtn').addEventListener('click', () => {
  token = null; currentUser = null; transactions = [];
  localStorage.removeItem('spendwise_token'); localStorage.removeItem('spendwise_user');
  updateProfile(); render(); showAuth('login');
});
function openTransaction(transaction = null) {
  if (!token) return showAuth('login');
  editingId = transaction?.id || null;
  $('transactionModalTitle').textContent = editingId ? 'Edit transaction' : 'Add transaction';
  $('amount').value = transaction?.amount || '';
  $('category').value = transaction?.category || 'Food';
  $('transactionDate').value = transaction?.transaction_date || localDate(today);
  $('description').value = transaction?.description || '';
  document.querySelector(`input[name="type"][value="${transaction?.type || 'expense'}"]`).checked = true;
  $('transactionError').textContent = '';
  openModal('transactionModal');
}
$('addTopBtn').addEventListener('click', () => openTransaction());
$('transactionClose').addEventListener('click', () => closeModal('transactionModal'));
$('transactionForm').addEventListener('submit', async (e) => {
  e.preventDefault(); $('transactionError').textContent = '';
  const payload = {
    type: document.querySelector('input[name="type"]:checked').value,
    amount: Number($('amount').value), category: $('category').value,
    transaction_date: $('transactionDate').value, description: $('description').value
  };
  try {
    await api(`/transactions${editingId ? `/${editingId}` : ''}`, { method: editingId ? 'PUT' : 'POST', body: JSON.stringify(payload) });
    closeModal('transactionModal'); await loadTransactions(); toast(editingId ? 'Transaction updated.' : 'Transaction added.');
  } catch (err) { $('transactionError').textContent = err.message; }
});
async function loadTransactions() {
  if (!token) return render();
  try {
    const month = $('monthFilter').value;
    transactions = await api(`/transactions${month ? `?month=${month}` : ''}`);
    render();
  } catch (err) {
    if (err.message.toLowerCase().includes('session')) { $('authError').textContent = err.message; showAuth('login'); }
    else toast(err.message);
  }
}
function render() {
  const income = transactions.filter(t => t.type === 'income').reduce((s,t) => s + Number(t.amount), 0);
  const expenses = transactions.filter(t => t.type === 'expense').reduce((s,t) => s + Number(t.amount), 0);
  $('balanceValue').textContent = money(income - expenses);
  $('incomeValue').textContent = money(income);
  $('expenseValue').textContent = money(expenses);
  const rate = income > 0 ? Math.max(0, Math.min(100, ((income - expenses) / income) * 100)) : 0;
  $('savingRate').textContent = `${Math.round(rate)}%`;
  $('savingProgress').style.width = `${rate}%`;
  $('insightText').textContent = income > 0 ? (expenses <= income ? `You have retained ${money(income-expenses)} of your recorded income this period.` : `Your expenses exceed your recorded income by ${money(expenses-income)}.`) : 'Add income and expenses to understand your saving rate.';
  const type = $('typeFilter').value;
  const visible = transactions.filter(t => type === 'all' || t.type === type);
  $('transactionRows').innerHTML = visible.length ? visible.map(t => `
    <tr>
      <td>${escapeHtml(t.description || (t.type === 'income' ? 'Money received' : 'Purchase'))}</td>
      <td><span class="category-chip">${escapeHtml(t.category)}</span></td>
      <td>${new Date(`${t.transaction_date}T00:00:00`).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</td>
      <td class="${t.type === 'income' ? 'amount-income' : 'amount-expense'}">${t.type === 'income' ? '+' : '−'}${money(t.amount)}</td>
      <td class="row-actions"><button data-edit="${t.id}" aria-label="Edit">✎</button><button data-delete="${t.id}" aria-label="Delete">×</button></td>
    </tr>`).join('') : '<tr><td colspan="5" class="empty-row">No transactions for this period. Add your first transaction.</td></tr>';
  $('transactionRows').querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => openTransaction(transactions.find(t => t.id === b.dataset.edit))));
  $('transactionRows').querySelectorAll('[data-delete]').forEach(b => b.addEventListener('click', () => deleteTransaction(b.dataset.delete)));
  renderChart();
}
function renderChart() {
  const expenses = transactions.filter(t => t.type === 'expense');
  const grouped = expenses.reduce((acc,t) => { acc[t.category] = (acc[t.category] || 0) + Number(t.amount); return acc; }, {});
  const labels = Object.keys(grouped);
  $('chartEmpty').style.display = labels.length ? 'none' : 'grid';
  if (categoryChart) categoryChart.destroy();
  categoryChart = new Chart($('categoryChart'), {
    type: 'doughnut',
    data: { labels, datasets: [{ data: labels.map(k => grouped[k]), backgroundColor: ['#3768e8','#22a783','#f0b44d','#e47777','#8b78d5','#58a6c4','#a4b66b','#e29a63'], borderWidth: 0, hoverOffset: 5 }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: '69%', plugins: { legend: { position: 'right', labels: { usePointStyle: true, boxWidth: 7, padding: 13, font: { family: 'DM Sans', size: 10 } } } } }
  });
}
async function deleteTransaction(id) {
  if (!confirm('Delete this transaction? This action cannot be undone.')) return;
  try { await api(`/transactions/${id}`, { method: 'DELETE' }); await loadTransactions(); toast('Transaction deleted.'); }
  catch (err) { toast(err.message); }
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
$('monthFilter').value = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}`;
$('todayLabel').textContent = today.toLocaleDateString('en-IN',{weekday:'short',day:'2-digit',month:'short',year:'numeric'});
$('monthFilter').addEventListener('change', loadTransactions);
$('typeFilter').addEventListener('change', render);
$('transactionsNav').addEventListener('click', () => $('transactionsSection').scrollIntoView({ behavior: 'smooth' }));
updateProfile(); render();
if (token && currentUser) loadTransactions(); else showAuth('login');
