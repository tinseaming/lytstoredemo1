/* "Database" in localStorage with the same tables as before:
   users, products, categories, carts, cart_items, orders, order_items, payments, deliveries, messages.
   Every write calls emit(), and React components re-render through useDB(). */
import { useSyncExternalStore } from 'react';
import { seed, DATA_VERSION, BRANDS, deliveryFee, orderCode } from './data.js';
import { hashPw } from './util.js';

const KEY = 'lytstore_db_v1';
const SESSION = 'lytstore_session';
const GUEST_ORDERS = 'lytstore_guest_orders';
const TABLES = ['users', 'categories', 'products', 'carts', 'cart_items', 'orders', 'order_items', 'payments', 'deliveries', 'messages'];

const store = (() => {
  try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return localStorage; }
  catch (e) { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; }
})();

/* ---------- change notification for React ---------- */
let version = 0;
const listeners = new Set();
function emit() { version++; listeners.forEach((l) => l()); }
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
/** Re-render the calling component whenever the data changes. */
export function useDB() { return useSyncExternalStore(subscribe, () => version); }

let onStorageError = () => {};
export const setStorageErrorHandler = (fn) => { onStorageError = fn; };

/** Bring older saved data (v1 with ABA/KHQR/COD, v2) up to date without losing it. */
function migrate(d) {
  TABLES.forEach((t) => { if (!Array.isArray(d[t])) d[t] = []; });
  const v = (d.meta && d.meta.version) || 1;
  if (v < 2) {
    d.payments.forEach((p) => { p.payment_method = 'telegram'; if (p.status === 'Pay on delivery') p.status = 'Pending'; });
  }
  if (v < 3) {
    // products added from the old admin form had no type, so they vanished from category pages
    d.products.forEach((p) => {
      if (!p.type) p.type = 'phone';
      if (!Array.isArray(p.storages) || !p.storages.length) p.storages = [{ label: 'Standard', add: 0 }];
      if (!Array.isArray(p.colors) || !p.colors.length) p.colors = [{ name: 'Default', hex: '#888888' }];
      if (!p.specs) p.specs = {};
    });
    d.payments.forEach((p) => { if (!p.payment_method) p.payment_method = 'telegram'; });
  }
  d.meta = Object.assign({}, d.meta, { version: DATA_VERSION });
  return d;
}

export const DB = {
  data: null,
  load() {
    let d = null;
    try { d = JSON.parse(store.getItem(KEY)); } catch (e) { d = null; }
    if (!d || typeof d !== 'object' || !Array.isArray(d.products) || !Array.isArray(d.users) || !d.users.length) {
      this.data = seed();
      this.save(true);
    } else {
      const before = (d.meta && d.meta.version) || 1;
      this.data = migrate(d);
      if (before !== DATA_VERSION) this.save(true);
    }
    return this.data;
  },
  save(silent) {
    try { store.setItem(KEY, JSON.stringify(this.data)); }
    catch (e) { onStorageError('Browser storage is full. Use smaller product images.'); }
    if (!silent) emit();
  },
  reset() { this.data = seed(); store.removeItem(SESSION); store.removeItem(GUEST_ORDERS); this.save(); },
  find(t, id) { return this.data[t].find((r) => r.id === id); },
  insert(t, row) { row.id = row.id == null ? this.nextId(t) : row.id; this.data[t].push(row); this.save(); return row; },
  update(t, id, patch) { const r = this.find(t, id); if (r) { Object.assign(r, patch); this.save(); } return r; },
  remove(t, id) { this.data[t] = this.data[t].filter((r) => r.id !== id); this.save(); },
  nextId(t) { return this.data[t].reduce((m, r) => Math.max(m, r.id || 0), 0) + 1; }
};
DB.load();

// Keep several open tabs in sync.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === SESSION) { DB.load(); emit(); } });
}

/* ---------- selectors ---------- */
export const priceOf = (p, storageLabel) => {
  const st = (p.storages || []).find((s) => s.label === storageLabel) || (p.storages || [])[0];
  return p.price + (st ? st.add : 0);
};
export const getProduct = (id) => DB.find('products', Number(id));
export const visibleProducts = () => DB.data.products.filter((p) => !p.hidden);
export const categoryName = (id) => { const c = DB.find('categories', Number(id)); return c ? c.category_name : '—'; };
export const discount = (p) => (p.oldPrice && p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0);
export const brands = () => {
  const set = new Set();
  visibleProducts().forEach((p) => set.add(p.brand));
  return BRANDS.filter((b) => set.has(b)).concat([...set].filter((b) => !BRANDS.includes(b)));
};

/* ---------- auth ---------- */
export const Auth = {
  user() { const id = Number(store.getItem(SESSION)); return id ? DB.find('users', id) || null : null; },
  login(email, pw) {
    const u = DB.data.users.find((x) => x.email.toLowerCase() === String(email || '').trim().toLowerCase());
    if (!u || u.password !== hashPw(pw || '')) return { ok: false, error: 'Wrong email or password.' };
    store.setItem(SESSION, u.id);
    Cart.mergeGuest(u.id);
    emit();
    return { ok: true, user: u };
  },
  register({ name, email, phone, password }) {
    email = String(email).trim().toLowerCase();
    if (DB.data.users.some((x) => x.email.toLowerCase() === email)) return { ok: false, error: 'This email is already registered.' };
    const u = DB.insert('users', { name: name.trim(), email, phone: phone.trim(), password: hashPw(password), role: 'customer', created: Date.now() });
    store.setItem(SESSION, u.id);
    Cart.mergeGuest(u.id);
    emit();
    return { ok: true, user: u };
  },
  logout() { store.removeItem(SESSION); emit(); }
};

/* ---------- cart (carts + cart_items; user_id 0 = guest) ---------- */
export const Cart = {
  ownerId() { const u = Auth.user(); return u ? u.id : 0; },
  row(ownerId = this.ownerId()) {
    let c = DB.data.carts.find((x) => x.user_id === ownerId);
    if (!c) { c = { id: DB.nextId('carts'), user_id: ownerId }; DB.data.carts.push(c); DB.save(true); }
    return c;
  },
  items() { const c = this.row(); return DB.data.cart_items.filter((i) => i.cart_id === c.id); },
  lines() {
    return this.items().map((item) => {
      const product = getProduct(item.product_id);
      if (!product) return null;
      const unit = priceOf(product, item.storage);
      const color = product.colors.find((c) => c.name === item.color) || product.colors[0] || { name: '', hex: '#444' };
      return { item, product, unit, color, total: unit * item.quantity, unavailable: product.hidden || product.stock <= 0 };
    }).filter(Boolean);
  },
  count() { return this.items().reduce((s, i) => s + i.quantity, 0); },
  subtotal() { return this.lines().filter((l) => !l.unavailable).reduce((s, l) => s + l.total, 0); },
  add(productId, qty, storage, color) {
    const p = getProduct(productId);
    qty = Math.max(1, Math.floor(qty) || 1);
    if (!p || p.hidden) return { ok: false, error: 'This product is no longer available.' };
    if (p.stock <= 0) return { ok: false, error: 'Sorry, this product is sold out.' };
    const c = this.row();
    const it = DB.data.cart_items.find((i) => i.cart_id === c.id && i.product_id === p.id && i.storage === storage && i.color === color);
    const already = DB.data.cart_items.filter((i) => i.cart_id === c.id && i.product_id === p.id).reduce((s, i) => s + i.quantity, 0);
    if (already + qty > p.stock) return { ok: false, error: `Only ${p.stock} in stock${already ? ` (you already have ${already} in your cart)` : ''}.` };
    if (it) { it.quantity += qty; DB.save(); }
    else DB.insert('cart_items', { cart_id: c.id, product_id: p.id, quantity: qty, storage, color });
    return { ok: true };
  },
  setQty(itemId, qty) {
    const it = DB.find('cart_items', itemId);
    if (!it) return { ok: false };
    if (qty <= 0) { DB.remove('cart_items', itemId); return { ok: true }; }
    const p = getProduct(it.product_id);
    const others = DB.data.cart_items.filter((i) => i.cart_id === it.cart_id && i.product_id === it.product_id && i.id !== it.id).reduce((s, i) => s + i.quantity, 0);
    if (p && others + qty > p.stock) return { ok: false, error: `Only ${p.stock} in stock.` };
    DB.update('cart_items', itemId, { quantity: qty });
    return { ok: true };
  },
  remove(itemId) { DB.remove('cart_items', itemId); },
  clear() { const c = this.row(); DB.data.cart_items = DB.data.cart_items.filter((i) => i.cart_id !== c.id); DB.save(); },
  mergeGuest(userId) {
    const guest = DB.data.carts.find((x) => x.user_id === 0);
    if (!guest) return;
    const mine = this.row(userId);
    const keep = [];
    DB.data.cart_items.forEach((g) => {
      if (g.cart_id !== guest.id) { keep.push(g); return; }
      const ex = DB.data.cart_items.find((i) => i.cart_id === mine.id && i.product_id === g.product_id && i.storage === g.storage && i.color === g.color);
      const p = getProduct(g.product_id);
      if (ex) ex.quantity = Math.min(ex.quantity + g.quantity, p ? Math.max(1, p.stock) : 99);
      else { g.cart_id = mine.id; keep.push(g); }
    });
    DB.data.cart_items = keep;
    DB.save(true);
  }
};

/* ---------- orders ---------- */
function readGuestOrders() {
  try { const a = JSON.parse(store.getItem(GUEST_ORDERS)); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
function recordGuestOrder(orderId) {
  const list = readGuestOrders();
  if (!list.includes(orderId)) { list.push(orderId); try { store.setItem(GUEST_ORDERS, JSON.stringify(list)); } catch (e) {} }
}

export const Orders = {
  canView(order) {
    if (!order) return false;
    const u = Auth.user();
    if (u && (u.role === 'admin' || order.user_id === u.id)) return true;
    return order.user_id === 0 && readGuestOrders().includes(order.id);
  },
  forUser(userId) { return DB.data.orders.filter((o) => o.user_id === userId).sort((a, b) => b.created - a.created); },
  forGuest() { const ids = readGuestOrders(); return DB.data.orders.filter((o) => ids.includes(o.id)).sort((a, b) => b.created - a.created); },
  items(orderId) { return DB.data.order_items.filter((i) => i.order_id === orderId); },
  payment(orderId) {
    return DB.data.payments.find((p) => p.order_id === orderId) || { payment_method: 'telegram', status: 'Pending', amount: 0 };
  },
  delivery(orderId) {
    return DB.data.deliveries.find((d) => d.order_id === orderId) || { address: { street: '—', province: '' }, delivery_status: '' };
  },
  place({ customer, address, deliveryMethod, note }) {
    const user = Auth.user();
    const lines = Cart.lines();
    if (!lines.length) return { ok: false, error: 'Your cart is empty.' };
    const bad = lines.find((l) => l.product.hidden);
    if (bad) return { ok: false, error: `${bad.product.name} is no longer available. Please remove it from your cart.` };
    for (const l of lines) {
      const total = lines.filter((x) => x.product.id === l.product.id).reduce((s, x) => s + x.item.quantity, 0);
      if (total > l.product.stock) return { ok: false, error: l.product.stock ? `${l.product.name}: only ${l.product.stock} left in stock.` : `${l.product.name} is sold out. Please remove it from your cart.` };
    }
    const subtotal = lines.reduce((s, l) => s + l.total, 0);
    const fee = deliveryFee(deliveryMethod, subtotal);
    const created = Date.now();
    const id = DB.nextId('orders');
    const order = { id, code: orderCode(id, created), user_id: user ? user.id : 0, customer, subtotal, delivery_fee: fee, delivery_method: deliveryMethod, total: subtotal + fee, status: 'Processing', created, note: note || '' };
    DB.data.orders.push(order);
    lines.forEach((l) => {
      DB.data.order_items.push({ id: DB.nextId('order_items'), order_id: id, product_id: l.product.id, name: l.product.name, brand: l.product.brand, storage: l.item.storage, color: l.item.color, color_hex: l.color.hex, quantity: l.item.quantity, price: l.unit });
      l.product.stock -= l.item.quantity;
    });
    DB.data.payments.push({ id: DB.nextId('payments'), order_id: id, payment_method: 'telegram', status: 'Pending', amount: order.total, created });
    DB.data.deliveries.push({ id: DB.nextId('deliveries'), order_id: id, address, delivery_status: 'Processing' });
    if (!user) recordGuestOrder(id);
    const c = Cart.row();
    DB.data.cart_items = DB.data.cart_items.filter((i) => i.cart_id !== c.id);
    DB.save();
    return { ok: true, order };
  },
  setStatus(orderId, status) {
    const o = DB.find('orders', orderId);
    if (!o || o.status === status) return;
    const wasCancelled = o.status === 'Cancelled';
    if (status === 'Cancelled' && !wasCancelled) this.items(orderId).forEach((i) => { const p = getProduct(i.product_id); if (p) p.stock += i.quantity; });
    if (wasCancelled && status !== 'Cancelled') this.items(orderId).forEach((i) => { const p = getProduct(i.product_id); if (p) p.stock = Math.max(0, p.stock - i.quantity); });
    o.status = status;
    const d = DB.data.deliveries.find((x) => x.order_id === orderId); if (d) d.delivery_status = status;
    const pay = DB.data.payments.find((x) => x.order_id === orderId);
    if (pay) {
      if (status === 'Cancelled') pay.status = 'Cancelled';
      else if (wasCancelled) pay.status = 'Pending';
    }
    DB.save();
  },
  markPaid(orderId) {
    const p = DB.data.payments.find((x) => x.order_id === orderId);
    if (p && p.status !== 'Cancelled') { p.status = 'Paid'; DB.save(); }
  }
};
