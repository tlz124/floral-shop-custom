// Flowers_3.js — Shared across all Tier 3 pages

// ── Cart State ────────────────────────────────────────────
const CART_KEY = 'ps_cart_t3';

function getCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
  catch { return []; }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartUI();
}

function addToCart(id, name, price, img) {
  const cart = getCart();
  const existing = cart.find(i => i.id === id);
  if (existing) { existing.qty++; }
  else { cart.push({ id, name, price: Number(price), img, qty: 1 }); }
  saveCart(cart);
  showToast(`${name} added to cart`);
  renderDrawerItems();
}

function removeFromCart(id) {
  const cart = getCart().filter(i => i.id !== id);
  saveCart(cart);
  renderDrawerItems();
}

function updateQty(id, delta) {
  const cart = getCart();
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) return removeFromCart(id);
  saveCart(cart);
  renderDrawerItems();
}

function getCartTotal() {
  return getCart().reduce((s, i) => s + i.price * i.qty, 0);
}

function getCartCount() {
  return getCart().reduce((s, i) => s + i.qty, 0);
}

// ── UI Updates ────────────────────────────────────────────
function updateCartUI() {
  const count = getCartCount();
  document.querySelectorAll('.cart-count').forEach(el => {
    el.textContent = count;
    el.classList.toggle('zero', count === 0);
  });
  document.querySelectorAll('#mobile-cart-count').forEach(el => el.textContent = count);
}

function renderDrawerItems() {
  const cart = getCart();
  const container = document.getElementById('drawer-items');
  const footer = document.getElementById('drawer-footer');
  const totalEl = document.getElementById('drawer-total-amt');
  if (!container) return;

  if (!cart.length) {
    container.innerHTML = '<p class="drawer-empty">Your cart is empty.</p>';
    if (footer) footer.style.display = 'none';
    return;
  }

  if (footer) footer.style.display = 'block';
  if (totalEl) totalEl.textContent = `$${getCartTotal()}`;

  container.innerHTML = cart.map(item => `
    <div class="drawer-item">
      <div class="drawer-item-img"><img src="${item.img}" alt="${item.name}" style="width:100%;height:100%;object-fit:cover"/></div>
      <div class="drawer-item-info">
        <h4>${item.name}</h4>
        <span>$${item.price}</span>
        <div class="drawer-item-controls">
          <button class="qty-btn" onclick="updateQty('${item.id}', -1)">−</button>
          <span class="qty-num">${item.qty}</span>
          <button class="qty-btn" onclick="updateQty('${item.id}', 1)">+</button>
          <button class="remove-btn" onclick="removeFromCart('${item.id}')">Remove</button>
        </div>
      </div>
    </div>
  `).join('');
}

// ── Toast ─────────────────────────────────────────────────
function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2800);
}

// ── Navbar ────────────────────────────────────────────────
const navbar = document.getElementById('navbar');
if (navbar && !navbar.classList.contains('scrolled')) {
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });
}

// ── Hamburger + Mobile Menu ───────────────────────────────
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobile-menu');
const mobileOverlay = document.getElementById('mobile-overlay');
const mobileClose = document.getElementById('mobile-close');

function openMobileMenu() {
  mobileMenu?.classList.add('open');
  mobileOverlay?.classList.add('visible');
  if (hamburger) hamburger.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeMobileMenu() {
  mobileMenu?.classList.remove('open');
  mobileOverlay?.classList.remove('visible');
  if (hamburger) hamburger.classList.remove('open');
  document.body.style.overflow = '';
}

hamburger?.addEventListener('click', openMobileMenu);
mobileClose?.addEventListener('click', closeMobileMenu);
mobileOverlay?.addEventListener('click', closeMobileMenu);

// ── Cart Drawer ───────────────────────────────────────────
const cartDrawer = document.getElementById('cart-drawer');
const drawerBackdrop = document.getElementById('drawer-backdrop');
const drawerClose = document.getElementById('drawer-close');
const cartBtn = document.getElementById('cart-btn');

function openDrawer() {
  cartDrawer?.classList.add('open');
  drawerBackdrop?.classList.add('visible');
  document.body.style.overflow = 'hidden';
  renderDrawerItems();
}

function closeDrawer() {
  cartDrawer?.classList.remove('open');
  drawerBackdrop?.classList.remove('visible');
  document.body.style.overflow = '';
}

// On home page, cart icon opens drawer; on shop/cart it links to cart.html
if (cartBtn) {
  cartBtn.addEventListener('click', (e) => {
    e.preventDefault();
    openDrawer();
  });
}

drawerClose?.addEventListener('click', closeDrawer);
drawerBackdrop?.addEventListener('click', closeDrawer);

// ── Smooth scroll ─────────────────────────────────────────
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', function(e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    const top = target.getBoundingClientRect().top + window.scrollY - (navbar?.offsetHeight || 70);
    window.scrollTo({ top, behavior: 'smooth' });
  });
});

// ── Add to cart buttons ───────────────────────────────────
document.querySelectorAll('.add-btn, .quick-add').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const { id, name, price, img } = btn.dataset;
    addToCart(id, name, price, img);
    if (btn.classList.contains('quick-add') && cartDrawer) openDrawer();
  });
});

// ── Shop page filters ─────────────────────────────────────
const shopGrid = document.getElementById('shop-grid');
if (shopGrid) {
  const cards = shopGrid.querySelectorAll('.product-card');
  const countEl = document.getElementById('shop-count');
  const sortEl = document.getElementById('sort-select');

  function applyFilters() {
    let visible = 0;
    const activePriceFilter = document.querySelector('input[name="price"]:checked')?.value || 'all';

    cards.forEach(card => {
      const price = parseFloat(card.dataset.price);
      let show = true;

      if (activePriceFilter === 'under60' && price >= 60) show = false;
      if (activePriceFilter === '60to100' && (price < 60 || price > 100)) show = false;
      if (activePriceFilter === 'over100' && price <= 100) show = false;

      card.classList.toggle('hidden', !show);
      if (show) visible++;
    });

    if (countEl) countEl.textContent = `Showing ${visible} arrangement${visible !== 1 ? 's' : ''}`;
  }

  document.querySelectorAll('input[name="price"]').forEach(r => r.addEventListener('change', applyFilters));

  if (sortEl) {
    sortEl.addEventListener('change', () => {
      const cardsArr = [...cards];
      const val = sortEl.value;
      if (val === 'price-asc') cardsArr.sort((a, b) => parseFloat(a.dataset.price) - parseFloat(b.dataset.price));
      if (val === 'price-desc') cardsArr.sort((a, b) => parseFloat(b.dataset.price) - parseFloat(a.dataset.price));
      if (val === 'name') cardsArr.sort((a, b) => a.dataset.name.localeCompare(b.dataset.name));
      cardsArr.forEach(c => shopGrid.appendChild(c));
    });
  }
}

// ── Contact form ──────────────────────────────────────────
const contactForm = document.getElementById('contact-form');
if (contactForm) {
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const btn = contactForm.querySelector('.btn-submit');
    btn.textContent = 'Sending…'; btn.disabled = true;
    setTimeout(() => {
      contactForm.reset();
      btn.textContent = 'Send Message →'; btn.disabled = false;
      const s = document.getElementById('form-success');
      if (s) { s.classList.add('visible'); setTimeout(() => s.classList.remove('visible'), 5000); }
    }, 900);
  });
}

// ── Testimonial scroll ────────────────────────────────────
const tTrack = document.getElementById('t-track');
const tPrev = document.getElementById('t-prev');
const tNext = document.getElementById('t-next');

if (tTrack && tPrev && tNext) {
  const scrollAmt = 404;
  tNext.addEventListener('click', () => tTrack.scrollBy({ left: scrollAmt, behavior: 'smooth' }));
  tPrev.addEventListener('click', () => tTrack.scrollBy({ left: -scrollAmt, behavior: 'smooth' }));
}

// ── Scroll reveal ─────────────────────────────────────────
const revealEls = document.querySelectorAll(
  '.about-inner, .featured-grid, .delivery-inner, .contact-inner, .testimonials-inner, .shop-layout, .w-intro-inner, .services-grid, .w-gallery-grid, .w-form-inner, .process-steps'
);

const revealObs = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
      revealObs.unobserve(entry.target);
    }
  });
}, { threshold: 0.07 });

revealEls.forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(24px)';
  el.style.transition = 'opacity 0.7s ease, transform 0.7s ease';
  revealObs.observe(el);
});

// ── Init ──────────────────────────────────────────────────
updateCartUI();
renderDrawerItems();
