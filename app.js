const PIN = '1234';
const INITIAL_BALANCE = 5000;

const state = {
  balance: Number(localStorage.getItem('kibupesa_balance')) || INITIAL_BALANCE,
  transactions: JSON.parse(localStorage.getItem('kibupesa_transactions') || '[]'),
  pin: ''
};

const loginScreen = document.getElementById('loginScreen');
const dashboardScreen = document.getElementById('dashboardScreen');
const pinDots = document.getElementById('pinDots');
const loginError = document.getElementById('loginError');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const transactionForm = document.getElementById('transactionForm');

for (let i = 0; i < 4; i++) pinDots.appendChild(document.createElement('span'));

function money(value) {
  return `Ksh ${value.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function save() {
  localStorage.setItem('kibupesa_balance', String(state.balance));
  localStorage.setItem('kibupesa_transactions', JSON.stringify(state.transactions));
}

function updateBalance() {
  document.getElementById('balanceText').textContent = money(state.balance);
}

function renderTransactions() {
  const list = document.getElementById('transactions');
  if (!state.transactions.length) {
    list.innerHTML = '<div class="empty">No transactions yet</div>';
    return;
  }
  list.innerHTML = state.transactions.slice(0, 8).map(item => `
    <article class="transaction">
      <div><p>${item.title}</p><small>${item.detail}<br>${item.date}</small></div>
      <div class="amount">-${money(item.amount)}</div>
    </article>
  `).join('');
}

function addTransaction(title, detail, amount) {
  state.transactions.unshift({ title, detail, amount, date: new Date().toLocaleString() });
  save();
  renderTransactions();
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3200);
}

function updatePinDots() {
  [...pinDots.children].forEach((dot, index) => dot.classList.toggle('filled', index < state.pin.length));
}

function resetLogin() {
  state.pin = '';
  loginError.textContent = '';
  updatePinDots();
}

function login() {
  if (state.pin === PIN) {
    loginScreen.classList.remove('active');
    dashboardScreen.classList.add('active');
    resetLogin();
  } else {
    loginError.textContent = 'Wrong PIN. Try again.';
    state.pin = '';
    updatePinDots();
  }
}

document.getElementById('keypad').addEventListener('click', event => {
  const key = event.target.closest('button');
  if (!key) return;
  if (key.dataset.key && state.pin.length < 4) {
    state.pin += key.dataset.key;
    updatePinDots();
    if (state.pin.length === 4) setTimeout(login, 150);
  } else if (key.dataset.action === 'delete') {
    state.pin = state.pin.slice(0, -1);
    updatePinDots();
  } else if (key.dataset.action === 'clear') {
    resetLogin();
  }
});

document.getElementById('logoutButton').addEventListener('click', () => {
  dashboardScreen.classList.remove('active');
  loginScreen.classList.add('active');
  resetLogin();
});

function openModal(title, html) {
  modalTitle.textContent = title;
  transactionForm.innerHTML = html;
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
}

function closeModal() {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  transactionForm.innerHTML = '';
}

document.getElementById('closeModal').addEventListener('click', closeModal);
document.querySelector('.modal-backdrop').addEventListener('click', closeModal);

function inputField(label, name, type = 'text', placeholder = '') {
  return `<div class="form-field"><label for="${name}">${label}</label><input id="${name}" name="${name}" type="${type}" placeholder="${placeholder}" required /></div>`;
}

function pinField() {
  return inputField('Enter PIN to confirm', 'pin', 'password', '4-digit PIN');
}

function confirmPin(form) {
  if (new FormData(form).get('pin') !== PIN) {
    showToast('Wrong PIN. Transaction cancelled.');
    return false;
  }
  return true;
}

function requireFunds(amount) {
  if (amount > state.balance) {
    showToast(`Insufficient balance. You need ${money(amount)}.`);
    return false;
  }
  return true;
}

document.querySelector('.actions-grid').addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;

  if (button.dataset.action === 'send') {
    openModal('Send Money', `${inputField('Phone number', 'phone', 'tel', '07XXXXXXXX')}${inputField('Amount (Ksh)', 'amount', 'number', '100')}${pinField()}<button class="primary-button" type="submit">Send money</button>`);
  }

  if (button.dataset.action === 'airtime') {
    openModal('Buy Airtime', `${inputField('Phone number', 'phone', 'tel', '07XXXXXXXX')}${inputField('Airtime amount (Ksh)', 'amount', 'number', '100')}${pinField()}<button class="primary-button" type="submit">Buy airtime</button>`);
  }

  if (button.dataset.action === 'withdraw') {
    openModal('Withdraw Cash', `${inputField('Agent number', 'agent', 'text', '123456')}${inputField('Amount (Ksh)', 'amount', 'number', '100')}${pinField()}<button class="primary-button" type="submit">Withdraw</button>`);
  }

  if (button.dataset.action === 'offers') {
    openModal('Tunukiwa Offers (*444#)', `
      <div class="offer-list">
        <button type="button" class="offer" data-offer="1" data-price="19"><span><b>1GB data</b><br><small>Valid for 1 hour</small></span><strong>Ksh 19</strong></button>
        <button type="button" class="offer" data-offer="2" data-price="50"><span><b>50 minutes</b><br><small>Valid for 24 hours</small></span><strong>Ksh 50</strong></button>
        <button type="button" class="offer" data-offer="3" data-price="10"><span><b>200 SMS</b><br><small>Valid for 24 hours</small></span><strong>Ksh 10</strong></button>
        <button type="button" class="offer" data-offer="4" data-price="50"><span><b>1.5GB data</b><br><small>Valid for 3 hours</small></span><strong>Ksh 50</strong></button>
      </div>`);
  }
});

transactionForm.addEventListener('submit', event => {
  event.preventEvent?.();
  event.preventDefault();
  if (!confirmPin(transactionForm)) return;

  const data = new FormData(transactionForm);
  const amount = Number(data.get('amount'));
  if (!Number.isFinite(amount) || amount <= 0) {
    showToast('Enter a valid amount.');
    return;
  }

  const submitButton = transactionForm.querySelector('button[type="submit"]');
  const title = submitButton.textContent;

  if (title === 'Send money') {
    const fee = amount * 0.01;
    const total = amount + fee;
    if (!requireFunds(total)) return;
    state.balance -= total;
    addTransaction('Sent money', `To ${data.get('phone')} · Fee ${money(fee)}`, total);
    showToast(`Ksh ${amount.toFixed(2)} sent successfully`);
  }

  if (title === 'Buy airtime') {
    if (!requireFunds(amount)) return;
    state.balance -= amount;
    const bonus = amount * 0.05;
    addTransaction('Airtime purchase', `For ${data.get('phone')} · Bonus ${money(bonus)}`, amount);
    showToast(`Airtime purchased. Bonus ${money(bonus)}`);
  }

  if (title === 'Withdraw') {
    const fee = amount * 0.02;
    const total = amount + fee;
    if (!requireFunds(total)) return;
    state.balance -= total;
    addTransaction('Cash withdrawal', `Agent ${data.get('agent')} · Fee ${money(fee)}`, total);
    showToast(`Ksh ${amount.toFixed(2)} withdrawn successfully`);
  }

  save();
  updateBalance();
  closeModal();
});

transactionForm.addEventListener('click', event => {
  const offerButton = event.target.closest('.offer');
  if (!offerButton) return;
  const price = Number(offerButton.dataset.price);
  if (!requireFunds(price)) return;
  openModal('Confirm Offer', `${pinField()}<button class="primary-button" type="submit">Activate offer</button>`);
  transactionForm.dataset.offer = offerButton.dataset.offer;
  transactionForm.dataset.price = String(price);
});

transactionForm.addEventListener('submit', event => {
  if (!transactionForm.dataset.offer) return;
  event.preventDefault();
  if (!confirmPin(transactionForm)) return;
  const offer = transactionForm.dataset.offer;
  const price = Number(transactionForm.dataset.price);
  state.balance -= price;
  addTransaction(`Tunukiwa offer ${offer}`, 'Offer activated', price);
  save();
  updateBalance();
  delete transactionForm.dataset.offer;
  delete transactionForm.dataset.price;
  closeModal();
  showToast('Tunukiwa offer activated');
});

document.getElementById('clearHistory').addEventListener('click', () => {
  state.transactions = [];
  save();
  renderTransactions();
});

updateBalance();
renderTransactions();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
