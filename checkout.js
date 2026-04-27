// checkout.js — Cart + Checkout flow for Tier 3

const CART_KEY = 'ps_cart_t3';
const DELIVERY_FEE = 8;

function getCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
  catch { return []; }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

// ── Render Summary Sidebar ────────────────────────────────
function renderSummary() {
  const cart = getCart();
  const container = document.getElementById('summary-items');
  const subtotalEl = document.getElementById('summary-subtotal');
  const totalEl = document.getElementById('summary-total');
  const deliveryEl = document.getElementById('summary-delivery');
  const countEl = document.getElementById('cart-count');
  const layoutEl = document.getElementById('checkout-layout');
  const emptyEl = document.getElementById('cart-empty');

  if (!cart.length) {
    if (layoutEl) layoutEl.style.display = 'none';
    if (emptyEl) emptyEl.style.display = 'flex';
    if (countEl) { countEl.textContent = '0'; countEl.classList.add('zero'); }
    return;
  }

  if (emptyEl) emptyEl.style.display = 'none';
  if (layoutEl) layoutEl.style.display = 'grid';

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const total = subtotal + DELIVERY_FEE;

  if (countEl) { countEl.textContent = cart.reduce((s,i) => s + i.qty, 0); }
  if (subtotalEl) subtotalEl.textContent = `$${subtotal}`;
  if (deliveryEl) deliveryEl.textContent = `$${DELIVERY_FEE}`;
  if (totalEl) totalEl.textContent = `$${total}`;

  if (container) {
    container.innerHTML = cart.map(item => `
      <div class="summary-item">
        <div class="summary-item-img"><img src="${item.img}" alt="${item.name}" style="width:100%;height:100%;object-fit:cover"/></div>
        <div class="summary-item-info">
          <span>${item.name}</span>
          <small>Qty: ${item.qty}</small>
        </div>
        <span class="summary-item-price">$${item.price * item.qty}</span>
      </div>
    `).join('');
  }
}

// ── Promo Code ────────────────────────────────────────────
const promoBtn = document.getElementById('promo-apply');
const promoInput = document.getElementById('promo-input');
const promoMsg = document.getElementById('promo-msg');
const PROMOS = { 'PETAL10': 10, 'WELCOME': 15 };
let discount = 0;

promoBtn?.addEventListener('click', () => {
  const code = promoInput?.value.trim().toUpperCase();
  if (PROMOS[code]) {
    discount = PROMOS[code];
    if (promoMsg) { promoMsg.style.color = '#7ab87a'; promoMsg.textContent = `Code applied — $${discount} off!`; }
    const totalEl = document.getElementById('summary-total');
    const cart = getCart();
    const subtotal = cart.reduce((s,i) => s + i.price * i.qty, 0);
    if (totalEl) totalEl.textContent = `$${Math.max(0, subtotal + DELIVERY_FEE - discount)}`;
  } else {
    if (promoMsg) { promoMsg.style.color = '#c0574a'; promoMsg.textContent = 'Code not recognized.'; }
  }
});

// ── Step Management ───────────────────────────────────────
let currentStep = 1;
let deliveryType = 'delivery';

function showStep(n) {
  [1, 2, 3].forEach(i => {
    const el = document.getElementById(`step-${i}`);
    if (el) el.style.display = i === n ? 'block' : 'none';
  });
  document.getElementById('step-success').style.display = 'none';

  [1, 2, 3].forEach(i => {
    const ind = document.getElementById(`step-ind-${i}`);
    if (!ind) return;
    ind.classList.toggle('active', i === n);
    ind.classList.toggle('done', i < n);
  });

  currentStep = n;
}

// ── Delivery Toggle ───────────────────────────────────────
document.getElementById('toggle-delivery')?.addEventListener('click', () => {
  deliveryType = 'delivery';
  document.getElementById('toggle-delivery').classList.add('active');
  document.getElementById('toggle-pickup').classList.remove('active');
  document.getElementById('delivery-fields').style.display = 'block';
  document.getElementById('pickup-fields').style.display = 'none';
  document.getElementById('delivery-line').style.display = 'flex';
});

document.getElementById('toggle-pickup')?.addEventListener('click', () => {
  deliveryType = 'pickup';
  document.getElementById('toggle-pickup').classList.add('active');
  document.getElementById('toggle-delivery').classList.remove('active');
  document.getElementById('pickup-fields').style.display = 'block';
  document.getElementById('delivery-fields').style.display = 'none';
  document.getElementById('delivery-line').style.display = 'none';
  // Update total
  const cart = getCart();
  const subtotal = cart.reduce((s,i) => s + i.price * i.qty, 0);
  const totalEl = document.getElementById('summary-total');
  if (totalEl) totalEl.textContent = `$${Math.max(0, subtotal - discount)}`;
  const deliveryEl = document.getElementById('summary-delivery');
  if (deliveryEl) deliveryEl.textContent = 'Free';
});

// ── Set min date for date inputs ──────────────────────────
function setMinDate(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  el.min = tomorrow.toISOString().split('T')[0];
}
setMinDate('d-date');
setMinDate('p-date');

// ── Step 1 → 2 ────────────────────────────────────────────
document.getElementById('step1-next')?.addEventListener('click', () => {
  showStep(2);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// ── Step 2 → 3 ────────────────────────────────────────────
document.getElementById('step2-next')?.addEventListener('click', () => {
  // Basic card validation
  const cardNum = document.getElementById('card-num')?.value.replace(/\s/g,'');
  const cardExp = document.getElementById('card-exp')?.value;
  const cardCvc = document.getElementById('card-cvc')?.value;
  const cardName = document.getElementById('card-name')?.value.trim();

  if (!cardNum || cardNum.length < 12) {
    highlightError('card-num'); return;
  }
  if (!cardExp || cardExp.length < 5) {
    highlightError('card-exp'); return;
  }
  if (!cardCvc || cardCvc.length < 3) {
    highlightError('card-cvc'); return;
  }

  // Build confirm summary
  const summaryEl = document.getElementById('confirm-delivery-summary');
  const cardLastEl = document.getElementById('confirm-card-last');

  if (cardLastEl) cardLastEl.textContent = cardNum.slice(-4);

  if (summaryEl) {
    if (deliveryType === 'delivery') {
      const fn = document.getElementById('first-name')?.value || '';
      const ln = document.getElementById('last-name')?.value || '';
      const addr = document.getElementById('d-address')?.value || '';
      const city = document.getElementById('d-city')?.value || '';
      const zip = document.getElementById('d-zip')?.value || '';
      const date = document.getElementById('d-date')?.value || '';
      const window_ = document.getElementById('d-window')?.value || '';
      summaryEl.innerHTML = `
        <h4>Delivery Details</h4>
        <p>${fn} ${ln}<br/>${addr}, ${city} ${zip}<br/>Date: ${date}<br/>Window: ${window_}</p>
      `;
    } else {
      const fn = document.getElementById('p-first')?.value || '';
      const ln = document.getElementById('p-last')?.value || '';
      const date = document.getElementById('p-date')?.value || '';
      const time = document.getElementById('p-time')?.value || '';
      summaryEl.innerHTML = `
        <h4>Pickup Details</h4>
        <p>${fn} ${ln}<br/>412 Elm Street, Tucson AZ 85701<br/>Date: ${date}<br/>Time: ${time}</p>
      `;
    }
  }

  showStep(3);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

document.getElementById('step2-back')?.addEventListener('click', () => {
  showStep(1);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

document.getElementById('step3-back')?.addEventListener('click', () => {
  showStep(2);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// ── Place Order ───────────────────────────────────────────
document.getElementById('place-order')?.addEventListener('click', () => {
  const btn = document.getElementById('place-order');
  if (btn) { btn.textContent = 'Processing…'; btn.disabled = true; }

  // Simulate payment processing
  setTimeout(() => {
    [1, 2, 3].forEach(i => {
      const el = document.getElementById(`step-${i}`);
      if (el) el.style.display = 'none';
    });

    const successEl = document.getElementById('step-success');
    if (successEl) successEl.style.display = 'block';

    const orderNumEl = document.getElementById('order-number');
    if (orderNumEl) orderNumEl.textContent = Math.floor(10000 + Math.random() * 90000);

    // Clear cart
    localStorage.removeItem(CART_KEY);
    const countEl = document.getElementById('cart-count');
    if (countEl) { countEl.textContent = '0'; countEl.classList.add('zero'); }

    // Update step indicators to show all done
    [1, 2, 3].forEach(i => {
      const ind = document.getElementById(`step-ind-${i}`);
      if (ind) { ind.classList.remove('active'); ind.classList.add('done'); }
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, 1800);
});

// ── Card input formatting ─────────────────────────────────
document.getElementById('card-num')?.addEventListener('input', function() {
  let val = this.value.replace(/\D/g, '').slice(0, 16);
  this.value = val.replace(/(.{4})/g, '$1 ').trim();
});

document.getElementById('card-exp')?.addEventListener('input', function() {
  let val = this.value.replace(/\D/g, '').slice(0, 4);
  if (val.length > 2) val = val.slice(0,2) + ' / ' + val.slice(2);
  this.value = val;
});

document.getElementById('card-cvc')?.addEventListener('input', function() {
  this.value = this.value.replace(/\D/g, '').slice(0, 4);
});

function highlightError(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.borderColor = '#c0574a';
  el.focus();
  el.addEventListener('input', () => el.style.borderColor = '', { once: true });
}

// ── Init ──────────────────────────────────────────────────
renderSummary();
showStep(1);
