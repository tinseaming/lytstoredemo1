/* LYT Store: storefront (router, pages, cart drawer, checkout, orders, auth) */
(function () {
  'use strict';
  const MS = (window.MS = window.MS || {});
  const { $, $$, esc, money, icon, DB } = MS;
  MS.actions = MS.actions || {};
  MS.forms = MS.forms || {};
  MS.inputs = MS.inputs || {};

  const app = () => document.getElementById('app');

  /* ===================== visuals ===================== */
  function pimg(p, hex, view) {
    if (p.image) return `<img class="p-photo" src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">`;
    return MS.art.phone({ brand: p.brand, color: hex || (p.colors[0] || {}).hex, view: view || 'front', title: p.name });
  }
  MS.pimg = pimg;

  function phone3D(p, hex, opts = {}) {
    const layers = Array.from({ length: 10 }, (_, i) => `<div class="ph-layer" style="transform:translateZ(${-(i + 1) * 1.3}px)">${MS.art.silhouette(hex)}</div>`).join('');
    return `<div class="phone3d ${opts.flip ? 'is-back' : ''} ${opts.still ? 'still' : ''}" data-tilt><div class="phone3d-inner">
      <div class="ph-face ph-front">${MS.art.phone({ brand: p.brand, color: hex, view: 'front', title: p.name })}</div>${layers}
      <div class="ph-face ph-back">${MS.art.phone({ brand: p.brand, color: hex, view: 'back', title: p.name })}</div></div></div>`;
  }

  function badge(p) {
    const d = MS.discount(p);
    if (p.stock <= 0) return '<span class="badge badge-out">Sold out</span>';
    if (p.stock <= MS.LOW_STOCK) return `<span class="badge badge-low">Only ${p.stock} left</span>`;
    if (d) return `<span class="badge badge-deal">-${d}%</span>`;
    if (p.isNew) return '<span class="badge badge-new">New</span>';
    return '';
  }

  function card(p) {
    const col = p.colors[0] || { hex: '#444' };
    return `<article class="p-card ${p.stock <= 0 ? 'is-out' : ''}" style="--pc:${esc(col.hex)}">
      <a class="p-media" href="#/product/${p.id}" aria-label="${esc(p.name)}">${badge(p)}<div class="p-art">${pimg(p, col.hex)}</div></a>
      <div class="p-body"><span class="p-brand">${esc(p.brand)}</span>
        <h3 class="p-name"><a href="#/product/${p.id}">${esc(p.name)}</a></h3>
        <div class="swatches">${p.colors.slice(0, 5).map((c) => `<i style="background:${esc(c.hex)}" title="${esc(c.name)}"></i>`).join('')}${p.colors.length > 5 ? `<em>+${p.colors.length - 5}</em>` : ''}</div>
        <div class="p-foot"><div class="p-price"><span class="muted-sm">From</span> <b>${money(p.price)}</b>${p.oldPrice ? `<s>${money(p.oldPrice)}</s>` : ''}</div>
          <button class="icon-btn add-btn" data-action="quick-add" data-id="${p.id}" aria-label="Add ${esc(p.name)} to cart" ${p.stock <= 0 ? 'disabled' : ''}>${icon('plus')}</button></div></div></article>`;
  }

  const statusClass = (s) => 'st-' + String(s).toLowerCase().replace(/[^a-z]+/g, '-');
  const pill = (s) => `<span class="status ${statusClass(s)}">${esc(s)}</span>`;

  /* ===================== chrome: header, footer, drawer ===================== */
  function renderHeader() {
    const u = MS.Auth.user();
    const theme = document.documentElement.getAttribute('data-theme');
    $('#siteHeader').innerHTML = `<div class="container nav">
      <a class="brand" href="#/" aria-label="LYT Store home"><span class="brand-mark">${icon('phone')}</span><span>LYT <b>Store</b></span></a>
      <nav class="nav-links" id="navLinks" aria-label="Main">
        <a href="#/" data-nav="home">Home</a><a href="#/products" data-nav="products">Phones</a><a href="#/products?deals=1" data-nav="deals">Deals</a><a href="#/contact" data-nav="contact">Contact</a>
        ${u && u.role === 'admin' ? '<a href="#/admin" data-nav="admin">Admin</a>' : ''}
      </nav>
      <div class="nav-actions">
        <div class="search" id="searchBox"><span class="search-ic">${icon('search')}</span>
          <input id="searchInput" data-input="search" type="search" placeholder="Search phones…" autocomplete="off" aria-label="Search phones">
          <div class="search-results" id="searchResults"></div></div>
        <button class="icon-btn" data-action="theme" aria-label="Toggle theme">${icon(theme === 'light' ? 'moon' : 'sun')}</button>
        <button class="icon-btn cart-btn" data-action="open-cart" aria-label="Open cart">${icon('bag')}<span class="count" id="cartCount">0</span></button>
        <div class="user-menu" id="userMenu">${u
          ? `<button class="avatar" data-action="user-menu" aria-label="Account menu">${esc(u.name.trim().charAt(0).toUpperCase())}</button>
             <div class="menu-pop glass"><div class="menu-head"><b>${esc(u.name)}</b><span>${esc(u.email)}</span></div>
               <a href="#/orders">${icon('package')} My orders</a>${u.role === 'admin' ? `<a href="#/admin">${icon('chart')} Admin dashboard</a>` : ''}
               <button data-action="logout">${icon('logout')} Sign out</button></div>`
          : `<a class="btn btn-ghost btn-sm" href="#/login">Sign in</a>`}</div>
        <button class="icon-btn menu-btn" data-action="menu" aria-label="Open menu">${icon('menu')}</button>
      </div></div>`;
    updateCartBadge();
  }

  function updateCartBadge() {
    const n = MS.Cart.count();
    const el = $('#cartCount');
    if (el) { el.textContent = n; el.classList.toggle('on', n > 0); }
  }

  function renderFooter() {
    const s = MS.STORE;
    $('#siteFooter').innerHTML = `<div class="container foot-grid">
      <div class="foot-brand"><a class="brand" href="#/"><span class="brand-mark">${icon('phone')}</span><span>LYT <b>Store</b></span></a>
        <p class="muted">Genuine smartphones, fast delivery across Cambodia and friendly support. Pay with ABA, KHQR or cash on delivery.</p></div>
      <div><h4>Shop</h4>${MS.brands().map((b) => `<a href="#/products?brand=${encodeURIComponent(b)}">${esc(b)}</a>`).join('')}<a href="#/products?deals=1">Deals</a></div>
      <div><h4>Account</h4><a href="#/login">Sign in</a><a href="#/register">Create account</a><a href="#/orders">My orders</a><a href="#/cart">Cart</a></div>
      <div><h4>Visit us</h4><p class="muted">${icon('pin')} ${esc(s.address)}</p><p class="muted">${icon('phone')} ${esc(s.phone)}</p><p class="muted">${icon('clock')} ${esc(s.hours)}</p></div>
    </div><div class="container foot-bottom"><span>© ${new Date().getFullYear()} LYT Store. Demo project — products and prices are sample data.</span><span>Built with HTML · CSS · JavaScript</span></div>`;
  }

  function cartLineHTML(l, compact) {
    const p = l.product;
    return `<div class="cart-line">
      <a class="cl-art" href="#/product/${p.id}" style="--pc:${esc(l.color.hex)}">${pimg(p, l.color.hex)}</a>
      <div class="cl-info"><a class="cl-name" href="#/product/${p.id}">${esc(p.name)}</a>
        <span class="muted-sm">${esc(l.item.storage)} · ${esc(l.item.color)}</span>
        <div class="qty"><button data-action="cart-dec" data-id="${l.item.id}" aria-label="Decrease">${icon('minus')}</button><span>${l.item.quantity}</span><button data-action="cart-inc" data-id="${l.item.id}" aria-label="Increase">${icon('plus')}</button></div></div>
      <div class="cl-price"><b>${money(l.total)}</b>${l.item.quantity > 1 ? `<span class="muted-sm">${money(l.unit)} each</span>` : ''}<button class="link-danger" data-action="cart-rm" data-id="${l.item.id}">${compact ? icon('trash') : icon('trash') + ' Remove'}</button></div></div>`;
  }

  function renderDrawer() {
    const lines = MS.Cart.lines();
    const sub = MS.Cart.subtotal();
    const left = Math.max(0, MS.FREE_DELIVERY_OVER - sub);
    $('#cartDrawer').innerHTML = `<div class="drawer-head"><h3>Your cart <span class="muted-sm">(${MS.Cart.count()})</span></h3><button class="icon-btn" data-action="close-cart" aria-label="Close cart">${icon('x')}</button></div>
      <div class="drawer-body">${lines.length ? `<div class="free-bar">${left > 0 ? `Add <b>${money(left)}</b> more for free delivery` : `${icon('check')} You get free delivery!`}<i><u style="width:${Math.min(100, (sub / MS.FREE_DELIVERY_OVER) * 100)}%"></u></i></div>${lines.map((l) => cartLineHTML(l, true)).join('')}`
        : `<div class="empty"><div class="empty-ic">${icon('bag')}</div><h4>Your cart is empty</h4><p class="muted">Find a phone you love.</p><a class="btn btn-primary" href="#/products" data-action="close-cart">Browse phones</a></div>`}</div>
      ${lines.length ? `<div class="drawer-foot"><div class="sum-row"><span>Subtotal</span><b>${money(sub)}</b></div><div class="row-gap"><a class="btn btn-ghost" href="#/cart" data-action="close-cart">View cart</a><a class="btn btn-primary" href="#/checkout" data-action="close-cart">Checkout</a></div></div>` : ''}`;
  }

  /* ===================== router ===================== */
  function parseHash() {
    let h = location.hash.replace(/^#/, '') || '/';
    const [path, qs = ''] = h.split('?');
    const query = {};
    qs.split('&').filter(Boolean).forEach((kv) => { const [k, v = ''] = kv.split('='); query[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' ')); });
    return { path: path || '/', query };
  }

  function setPage(html, title, nav) {
    const a = app();
    a.innerHTML = html;
    a.classList.remove('enter'); void a.offsetWidth; a.classList.add('enter');
    document.title = (title ? title + ' · ' : '') + 'LYT Store';
    window.scrollTo(0, 0);
    $$('#navLinks a').forEach((x) => x.classList.toggle('active', x.dataset.nav === nav));
    document.body.classList.remove('menu-open');
    closeCart();
  }

  const routes = [
    [/^\/$/, () => home()],
    [/^\/products$/, (m, q) => productsPage(q)],
    [/^\/product\/(\d+)$/, (m) => productPage(Number(m[1]))],
    [/^\/cart$/, () => cartPage()],
    [/^\/checkout$/, () => checkoutPage()],
    [/^\/order\/(\d+)$/, (m, q) => orderPage(Number(m[1]), q)],
    [/^\/orders$/, () => ordersPage()],
    [/^\/login$/, (m, q) => authPage('login', q)],
    [/^\/register$/, (m, q) => authPage('register', q)],
    [/^\/contact$/, () => contactPage()],
    [/^\/admin(?:\/(\w+))?$/, (m, q) => (MS.renderAdmin ? MS.renderAdmin(m[1] || 'dashboard', q, setPage) : notFound())]
  ];

  function route() {
    const { path, query } = parseHash();
    for (const [re, fn] of routes) {
      const m = path.match(re);
      if (m) { fn(m, query); return; }
    }
    notFound();
  }
  function notFound() {
    setPage(`<section class="container narrow center page-pad"><div class="empty"><div class="empty-ic">${icon('alert')}</div><h2>Page not found</h2><p class="muted">The page you are looking for does not exist.</p><a class="btn btn-primary" href="#/">Back to home</a></div></section>`, 'Not found');
  }
  MS.route = route;

  /* ===================== home ===================== */
  function home() {
    const ps = MS.visible();
    const feat = ps.filter((p) => p.featured && p.stock > 0);
    const hero = feat[0] || ps[0];
    const hex = (hero.colors[0] || {}).hex || '#444';
    const deals = ps.filter((p) => p.oldPrice && p.stock > 0).slice(0, 4);
    const brandsHTML = MS.brands().map((b) => {
      const n = ps.filter((p) => p.brand === b).length;
      return `<a class="brand-tile glass" href="#/products?brand=${encodeURIComponent(b)}"><b>${esc(b)}</b><span>${n} phones</span>${icon('arrow-right')}</a>`;
    }).join('');
    setPage(`
    <section class="container hero">
      <div class="hero-copy">
        <span class="pill"><i class="dot"></i> New arrivals · 2026</span>
        <h1>Find your <span class="grad">next phone.</span></h1>
        <p class="lead">iPhone, Samsung, Xiaomi and OPPO. Genuine devices, fast delivery across Cambodia, and easy payment with ABA, KHQR or cash on delivery.</p>
        <div class="hero-cta"><a class="btn btn-primary btn-lg" href="#/products">Shop phones ${icon('arrow-right')}</a><a class="btn btn-ghost btn-lg" href="#/products?deals=1">Today's deals</a></div>
        <ul class="trust"><li>${icon('shield')} Genuine products</li><li>${icon('truck')} Free delivery over $300</li><li>${icon('card')} ABA · KHQR · COD</li></ul>
      </div>
      <div class="hero-stage" style="--pc:${esc(hex)}">${phone3D(hero, hex)}
        <a class="stage-card glass" href="#/product/${hero.id}"><span class="muted-sm">${esc(hero.brand)}</span><b>${esc(hero.name)}</b><span>From ${money(hero.price)} ${icon('arrow-right')}</span></a></div>
    </section>
    <section class="container section"><div class="brand-row">${brandsHTML}</div></section>
    <section class="container section"><div class="sec-head"><div><span class="eyebrow">Featured</span><h2>Popular right now</h2></div><a class="link-arrow" href="#/products">View all ${icon('arrow-right')}</a></div>
      <div class="p-grid">${(feat.length ? feat : ps).slice(0, 4).map(card).join('')}</div></section>
    ${deals.length ? `<section class="container section"><div class="sec-head"><div><span class="eyebrow">Save more</span><h2>Deals of the week</h2></div><a class="link-arrow" href="#/products?deals=1">All deals ${icon('arrow-right')}</a></div><div class="p-grid">${deals.map(card).join('')}</div></section>` : ''}
    <section class="container section"><div class="bento">
      <div class="bento-tile glass b-wide"><span class="b-ic">${icon('truck')}</span><h3>Fast delivery, everywhere</h3><p class="muted">Same-day express in Phnom Penh, 2–3 days to the provinces. Free standard delivery on orders over $300.</p></div>
      <div class="bento-tile glass"><span class="b-ic">${icon('card')}</span><h3>Pay your way</h3><p class="muted">ABA Pay, KHQR, bank transfer or cash on delivery.</p></div>
      <div class="bento-tile glass"><span class="b-ic">${icon('shield')}</span><h3>Genuine devices</h3><p class="muted">Brand-new, sealed phones with warranty.</p></div>
      <div class="bento-tile glass b-wide"><span class="b-ic">${icon('headset')}</span><h3>Real support</h3><p class="muted">Questions before you buy? Call, message us on Telegram or visit the store.</p></div>
    </div></section>
    <section class="container section"><div class="sec-head"><div><span class="eyebrow">How it works</span><h2>From browsing to your door</h2></div></div>
      <ol class="steps">
        <li class="glass"><span class="step-n">1</span><b>Browse &amp; compare</b><p class="muted">Filter by brand, price and storage.</p></li>
        <li class="glass"><span class="step-n">2</span><b>Add to cart</b><p class="muted">Pick colour and storage, then check out.</p></li>
        <li class="glass"><span class="step-n">3</span><b>Choose payment</b><p class="muted">ABA, KHQR, bank transfer or COD.</p></li>
        <li class="glass"><span class="step-n">4</span><b>Track delivery</b><p class="muted">Processing → Shipping → Delivered.</p></li></ol></section>
    <section class="container section"><div class="cta-banner"><div><h2>Not sure which phone to pick?</h2><p>Tell us your budget and what you use your phone for. We will suggest the best options.</p></div><a class="btn btn-light btn-lg" href="#/contact">Talk to us ${icon('arrow-right')}</a></div></section>`, 'Premium phones in Cambodia', 'home');
  }

  /* ===================== products list ===================== */
  const F = (MS.F = { q: '', brands: [], min: '', max: '', storage: [], stock: false, deals: false, sort: 'featured' });

  function filterFromQuery(q) {
    F.q = q.q || ''; F.brands = q.brand ? q.brand.split(',').filter(Boolean) : []; F.min = q.min || ''; F.max = q.max || '';
    F.storage = q.storage ? q.storage.split(',').filter(Boolean) : []; F.stock = q.stock === '1'; F.deals = q.deals === '1'; F.sort = q.sort || 'featured';
  }
  function filterToHash() {
    const p = [];
    if (F.q) p.push('q=' + encodeURIComponent(F.q));
    if (F.brands.length) p.push('brand=' + encodeURIComponent(F.brands.join(',')));
    if (F.min !== '') p.push('min=' + F.min);
    if (F.max !== '') p.push('max=' + F.max);
    if (F.storage.length) p.push('storage=' + encodeURIComponent(F.storage.join(',')));
    if (F.stock) p.push('stock=1');
    if (F.deals) p.push('deals=1');
    if (F.sort !== 'featured') p.push('sort=' + F.sort);
    history.replaceState(null, '', '#/products' + (p.length ? '?' + p.join('&') : ''));
  }
  function filtered() {
    const q = F.q.trim().toLowerCase();
    let list = MS.visible().filter((p) => {
      if (q && !(p.name + ' ' + p.brand).toLowerCase().includes(q)) return false;
      if (F.brands.length && !F.brands.includes(p.brand)) return false;
      if (F.min !== '' && p.price < Number(F.min)) return false;
      if (F.max !== '' && p.price > Number(F.max)) return false;
      if (F.storage.length && !p.storages.some((s) => F.storage.includes(s.label))) return false;
      if (F.stock && p.stock <= 0) return false;
      if (F.deals && !p.oldPrice) return false;
      return true;
    });
    const by = { 'price-asc': (a, b) => a.price - b.price, 'price-desc': (a, b) => b.price - a.price, newest: (a, b) => b.created - a.created, name: (a, b) => a.name.localeCompare(b.name), featured: (a, b) => (b.featured - a.featured) || (a.id - b.id) };
    return list.sort(by[F.sort] || by.featured);
  }
  function renderResults() {
    const list = filtered();
    const chips = [];
    F.brands.forEach((b) => chips.push(`<button class="chip on" data-action="rm-brand" data-v="${esc(b)}">${esc(b)} ${icon('x')}</button>`));
    F.storage.forEach((s) => chips.push(`<button class="chip on" data-action="rm-storage" data-v="${esc(s)}">${esc(s)} ${icon('x')}</button>`));
    if (F.min !== '' || F.max !== '') chips.push(`<button class="chip on" data-action="rm-price">${F.min !== '' ? money(F.min) : '$0'} – ${F.max !== '' ? money(F.max) : 'any'} ${icon('x')}</button>`);
    if (F.deals) chips.push(`<button class="chip on" data-action="rm-deals">Deals ${icon('x')}</button>`);
    if (F.stock) chips.push(`<button class="chip on" data-action="rm-stock">In stock ${icon('x')}</button>`);
    if (F.q) chips.push(`<button class="chip on" data-action="rm-q">“${esc(F.q)}” ${icon('x')}</button>`);
    $('#pcount').textContent = list.length + (list.length === 1 ? ' phone' : ' phones');
    $('#pchips').innerHTML = chips.join('');
    $('#plist').innerHTML = list.length ? list.map(card).join('') : `<div class="empty wide"><div class="empty-ic">${icon('search')}</div><h4>No phones match</h4><p class="muted">Try removing a filter or searching for another name.</p><button class="btn btn-ghost" data-action="clear-filters">Clear filters</button></div>`;
    filterToHash();
  }
  function productsPage(q) {
    filterFromQuery(q);
    const all = MS.visible();
    const storages = [...new Set(all.flatMap((p) => p.storages.map((s) => s.label)))].sort((a, b) => parseInt(a) * (/TB/.test(a) ? 1000 : 1) - parseInt(b) * (/TB/.test(b) ? 1000 : 1));
    const prices = [['Under $300', '', 300], ['$300 – $800', 300, 800], ['$800 +', 800, '']];
    setPage(`<section class="container page-pad"><div class="page-head"><div><span class="eyebrow">Catalog</span><h1 class="h-xl">All phones</h1></div>
      <div class="head-tools"><span class="muted" id="pcount"></span>
        <select class="select" data-input="f-sort" aria-label="Sort">${[['featured', 'Featured'], ['price-asc', 'Price: low to high'], ['price-desc', 'Price: high to low'], ['newest', 'Newest'], ['name', 'Name A–Z']].map(([v, l]) => `<option value="${v}" ${F.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <button class="btn btn-ghost btn-sm filter-toggle" data-action="toggle-filters">${icon('sliders')} Filters</button></div></div>
      <div class="shop-grid">
        <aside class="filters glass" id="filters">
          <div class="f-group"><label class="f-title" for="fq">Search</label><input id="fq" class="input" data-input="f-q" type="search" value="${esc(F.q)}" placeholder="Model or brand"></div>
          <div class="f-group"><span class="f-title">Brand</span>${MS.brands().map((b) => `<label class="check"><input type="checkbox" data-input="f-brand" value="${esc(b)}" ${F.brands.includes(b) ? 'checked' : ''}><span>${esc(b)}</span><em>${all.filter((p) => p.brand === b).length}</em></label>`).join('')}</div>
          <div class="f-group"><span class="f-title">Price (USD)</span><div class="price-row"><input class="input" data-input="f-min" type="number" min="0" placeholder="Min" value="${esc(F.min)}" aria-label="Minimum price"><span>–</span><input class="input" data-input="f-max" type="number" min="0" placeholder="Max" value="${esc(F.max)}" aria-label="Maximum price"></div>
            <div class="chips">${prices.map(([l, a, b]) => `<button class="chip" data-action="price-chip" data-min="${a}" data-max="${b}">${l}</button>`).join('')}</div></div>
          <div class="f-group"><span class="f-title">Storage</span><div class="chips">${storages.map((s) => `<button class="chip ${F.storage.includes(s) ? 'on' : ''}" data-action="storage-chip" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>
          <div class="f-group"><label class="check"><input type="checkbox" data-input="f-stock" ${F.stock ? 'checked' : ''}><span>In stock only</span></label><label class="check"><input type="checkbox" data-input="f-deals" ${F.deals ? 'checked' : ''}><span>Deals only</span></label></div>
          <button class="btn btn-ghost btn-block" data-action="clear-filters">Clear all filters</button>
        </aside>
        <div><div class="chips applied" id="pchips"></div><div class="p-grid" id="plist"></div></div></div></section>`, 'Phones', 'products');
    renderResults();
  }
  function resetFilters() { Object.assign(F, { q: '', brands: [], min: '', max: '', storage: [], stock: false, deals: false, sort: 'featured' }); }
  function refreshFilterUI() {
    // re-render the sidebar controls without rebuilding the page
    const { query } = { query: {} };
    productsPage({ q: F.q, brand: F.brands.join(','), min: F.min, max: F.max, storage: F.storage.join(','), stock: F.stock ? '1' : '', deals: F.deals ? '1' : '', sort: F.sort });
  }

  /* ===================== product details ===================== */
  const PD = (MS.PD = { id: 0, color: 0, storage: 0, qty: 1, view: 'front' });

  function pdStage(p) {
    const col = p.colors[PD.color] || p.colors[0] || { hex: '#444', name: '' };
    const stage = p.image
      ? `<div class="pd-photo">${pimg(p, col.hex)}</div>`
      : phone3D(p, col.hex, { flip: PD.view === 'back', still: true });
    return `<div class="pd-glow" style="--pc:${esc(col.hex)}"></div>${badge(p)}${stage}
      ${p.image ? '' : `<div class="view-toggle"><button class="${PD.view === 'front' ? 'on' : ''}" data-action="pick-view" data-v="front">Front</button><button class="${PD.view === 'back' ? 'on' : ''}" data-action="pick-view" data-v="back">Back</button></div>`}
      <span class="stage-name">${esc(col.name)}</span>`;
  }
  function pdInfo(p) {
    const price = MS.priceOf(p, (p.storages[PD.storage] || {}).label);
    const d = MS.discount(p);
    const out = p.stock <= 0;
    return `<span class="p-brand">${esc(p.brand)} · ${esc(MS.categoryName(p.category_id))}</span>
      <h1 class="h-xl pd-name">${esc(p.name)}</h1><p class="muted">${esc(p.desc)}</p>
      <div class="pd-price"><b>${money(price)}</b>${p.oldPrice ? `<s>${money(p.oldPrice + (price - p.price))}</s><span class="badge badge-deal">Save ${d}%</span>` : ''}</div>
      <div class="stock-line ${out ? 'out' : p.stock <= MS.LOW_STOCK ? 'low' : 'in'}"><i></i>${out ? 'Sold out' : p.stock <= MS.LOW_STOCK ? `Only ${p.stock} left in stock` : `In stock · ${p.stock} available`}</div>
      <div class="opt"><span class="f-title">Storage</span><div class="chips">${p.storages.map((s, i) => `<button class="chip lg ${i === PD.storage ? 'on' : ''}" data-action="pick-storage" data-i="${i}">${esc(s.label)}${s.add ? `<em>+${money(s.add)}</em>` : ''}</button>`).join('')}</div></div>
      <div class="opt"><span class="f-title">Colour · <b>${esc((p.colors[PD.color] || {}).name || '')}</b></span><div class="color-pick">${p.colors.map((c, i) => `<button class="sw ${i === PD.color ? 'on' : ''}" style="--c:${esc(c.hex)}" data-action="pick-color" data-i="${i}" aria-label="${esc(c.name)}" title="${esc(c.name)}"></button>`).join('')}</div></div>
      <div class="buy-row"><div class="qty lg"><button data-action="pd-dec" aria-label="Decrease">${icon('minus')}</button><span>${PD.qty}</span><button data-action="pd-inc" aria-label="Increase">${icon('plus')}</button></div>
        <button class="btn btn-primary btn-lg grow" data-action="add-cart" data-id="${p.id}" ${out ? 'disabled' : ''}>${icon('bag')} Add to cart</button><button class="btn btn-ghost btn-lg" data-action="buy-now" data-id="${p.id}" ${out ? 'disabled' : ''}>Buy now</button></div>
      <ul class="perks"><li>${icon('truck')} Delivery in 2–3 days · same-day in Phnom Penh</li><li>${icon('shield')} Genuine, sealed and covered by warranty</li><li>${icon('card')} Pay with ABA, KHQR, bank transfer or cash on delivery</li></ul>`;
  }
  function productPage(id) {
    const p = MS.product(id);
    if (!p || p.hidden) return notFound();
    Object.assign(PD, { id, color: 0, storage: 0, qty: 1, view: 'front' });
    const related = MS.visible().filter((x) => x.id !== p.id && (x.brand === p.brand || x.category_id === p.category_id)).slice(0, 4);
    setPage(`<section class="container page-pad pd">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a>${icon('chevron')}<a href="#/products">Phones</a>${icon('chevron')}<a href="#/products?brand=${encodeURIComponent(p.brand)}">${esc(p.brand)}</a>${icon('chevron')}<span>${esc(p.name)}</span></nav>
      <div class="pd-grid"><div class="pd-stage glass" id="pdStage">${pdStage(p)}</div><div class="pd-info" id="pdInfo">${pdInfo(p)}</div></div>
      <div class="pd-detail"><div class="glass spec-card"><h3>Specifications</h3><dl class="specs">${Object.entries(p.specs || {}).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>
        <div class="glass spec-card"><h3>In the box</h3><ul class="box-list"><li>${icon('check')} ${esc(p.name)}</li><li>${icon('check')} USB-C cable</li><li>${icon('check')} SIM ejector tool</li><li>${icon('check')} Quick start guide &amp; warranty card</li></ul><p class="muted-sm">Charger availability depends on the model.</p></div></div>
      ${related.length ? `<div class="sec-head"><div><span class="eyebrow">You may also like</span><h2>Related phones</h2></div></div><div class="p-grid">${related.map(card).join('')}</div>` : ''}</section>`, p.name, 'products');
  }
  function pdRefresh(what) {
    const p = MS.product(PD.id); if (!p || p.hidden) return;
    if (what !== 'info') $('#pdStage').innerHTML = pdStage(p);
    $('#pdInfo').innerHTML = pdInfo(p);
  }

  /* ===================== cart page ===================== */
  function cartPage() {
    const lines = MS.Cart.lines();
    const sub = MS.Cart.subtotal();
    const fee = MS.deliveryFee('standard', sub);
    setPage(`<section class="container page-pad"><div class="page-head"><div><span class="eyebrow">Shopping cart</span><h1 class="h-xl">Your cart</h1></div></div>
      ${lines.length ? `<div class="cart-grid"><div class="glass cart-list">${lines.map((l) => cartLineHTML(l)).join('')}</div>
        <aside class="glass summary"><h3>Order summary</h3><div class="sum-row"><span>Subtotal</span><b>${money(sub)}</b></div>
          <div class="sum-row"><span>Delivery (standard)</span><b>${fee ? money(fee) : 'Free'}</b></div><div class="sum-row total"><span>Total</span><b>${money(sub + fee)}</b></div>
          <a class="btn btn-primary btn-lg btn-block" href="#/checkout">Checkout ${icon('arrow-right')}</a><a class="btn btn-ghost btn-block" href="#/products">Continue shopping</a>
          <p class="muted-sm">Delivery options and payment are chosen at checkout.</p></aside></div>`
        : `<div class="empty"><div class="empty-ic">${icon('bag')}</div><h3>Your cart is empty</h3><p class="muted">Looks like you haven't added a phone yet.</p><a class="btn btn-primary" href="#/products">Browse phones</a></div>`}</section>`, 'Cart', '');
  }

  /* ===================== checkout ===================== */
  const CO = (MS.CO = { delivery: 'standard', payment: 'aba' });

  function fakeQR(seed) {
    let h = 2166136261; for (const c of seed) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1000) / 1000; };
    const n = 25, cell = 8; let rects = '';
    const finder = (x, y) => `<rect x="${x * cell}" y="${y * cell}" width="${7 * cell}" height="${7 * cell}" fill="#000"/><rect x="${(x + 1) * cell}" y="${(y + 1) * cell}" width="${5 * cell}" height="${5 * cell}" fill="#fff"/><rect x="${(x + 2) * cell}" y="${(y + 2) * cell}" width="${3 * cell}" height="${3 * cell}" fill="#000"/>`;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if ((x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9)) continue;
      if (rnd() > 0.52) rects += `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}"/>`;
    }
    return `<svg viewBox="-8 -8 ${n * cell + 16} ${n * cell + 16}" class="qr" role="img" aria-label="Demo KHQR code"><rect x="-8" y="-8" width="${n * cell + 16}" height="${n * cell + 16}" fill="#fff"/><g fill="#000">${rects}</g>${finder(0, 0)}${finder(n - 7, 0)}${finder(0, n - 7)}</svg>`;
  }
  MS.fakeQR = fakeQR;

  function payPanel(method, amount, ref) {
    if (method === 'aba') return `<div class="pay-panel"><h4>ABA Pay</h4><p class="muted">Open the ABA Mobile app → <b>Pay</b> → enter the account below.</p><dl class="kv"><div><dt>Account name</dt><dd>LYT STORE CO., LTD</dd></div><div><dt>Account number</dt><dd>000 123 456</dd></div><div><dt>Amount</dt><dd>${money(amount)}</dd></div><div><dt>Reference</dt><dd>${esc(ref)}</dd></div></dl><p class="muted-sm">Demo details. Replace them with your real ABA account.</p></div>`;
    if (method === 'khqr') return `<div class="pay-panel qr-wrap">${fakeQR(ref)}<div><h4>KHQR</h4><p class="muted">Scan with ABA, ACLEDA, Wing or any Bakong-enabled app.</p><dl class="kv"><div><dt>Amount</dt><dd>${money(amount)}</dd></div><div><dt>Reference</dt><dd>${esc(ref)}</dd></div></dl><p class="muted-sm">Demo QR, not scannable. Real KHQR needs an approved payment provider.</p></div></div>`;
    if (method === 'bank') return `<div class="pay-panel"><h4>Bank transfer</h4><dl class="kv"><div><dt>Bank</dt><dd>ABA Bank</dd></div><div><dt>Account name</dt><dd>LYT STORE CO., LTD</dd></div><div><dt>Account number</dt><dd>000 123 456</dd></div><div><dt>Amount</dt><dd>${money(amount)}</dd></div><div><dt>Reference</dt><dd>${esc(ref)}</dd></div></dl><p class="muted-sm">After transferring, send the receipt to ${esc(MS.STORE.telegram)} on Telegram.</p></div>`;
    return `<div class="pay-panel"><h4>Cash on delivery</h4><p class="muted">Pay <b>${money(amount)}</b> in cash to our courier when you receive your phone. Please check the device before paying.</p></div>`;
  }

  function checkoutSummary() {
    const lines = MS.Cart.lines();
    const sub = MS.Cart.subtotal();
    const fee = MS.deliveryFee(CO.delivery, sub);
    return `<h3>Order summary</h3>${lines.map((l) => `<div class="mini-line"><span class="mini-art" style="--pc:${esc(l.color.hex)}">${pimg(l.product, l.color.hex)}</span><div><b>${esc(l.product.name)}</b><span class="muted-sm">${esc(l.item.storage)} · ${esc(l.item.color)} × ${l.item.quantity}</span></div><b>${money(l.total)}</b></div>`).join('')}
      <div class="sum-row"><span>Subtotal</span><b>${money(sub)}</b></div><div class="sum-row"><span>Delivery</span><b>${fee ? money(fee) : 'Free'}</b></div><div class="sum-row total"><span>Total</span><b>${money(sub + fee)}</b></div>`;
  }

  function checkoutPage() {
    const u = MS.Auth.user();
    if (!MS.Cart.count()) { setPage(`<section class="container narrow page-pad"><div class="empty"><div class="empty-ic">${icon('bag')}</div><h3>Your cart is empty</h3><a class="btn btn-primary" href="#/products">Browse phones</a></div></section>`, 'Checkout'); return; }
    if (!u) { setPage(`<section class="container narrow page-pad"><div class="glass gate"><div class="empty-ic">${icon('user')}</div><h2>Sign in to continue</h2><p class="muted">Create a free account or sign in to place your order and track your delivery.</p><div class="row-gap"><a class="btn btn-primary" href="#/login?next=/checkout">Sign in</a><a class="btn btn-ghost" href="#/register?next=/checkout">Create account</a></div></div></section>`, 'Checkout'); return; }
    CO.delivery = 'standard'; CO.payment = 'aba';
    const sub = MS.Cart.subtotal();
    setTimeout(() => MS.refreshPayPanel && MS.refreshPayPanel(), 0);
    setPage(`<section class="container page-pad"><div class="page-head"><div><span class="eyebrow">Checkout</span><h1 class="h-xl">Almost there</h1></div></div>
      <form class="cart-grid" data-form="checkout" novalidate>
        <div class="stack">
          <div class="glass form-card"><h3><span class="step-n sm">1</span> Customer information</h3><div class="grid-2">
            <label class="field"><span>Full name</span><input class="input" name="name" value="${esc(u.name)}" required autocomplete="name"></label>
            <label class="field"><span>Phone number</span><input class="input" name="phone" value="${esc(u.phone || '')}" placeholder="012 345 678" required autocomplete="tel"></label>
            <label class="field span-2"><span>Email</span><input class="input" type="email" name="email" value="${esc(u.email)}" required autocomplete="email"></label></div></div>
          <div class="glass form-card"><h3><span class="step-n sm">2</span> Delivery address</h3><div class="grid-2">
            <label class="field"><span>Province / city</span><select class="select" name="province">${MS.PROVINCES.map((x) => `<option>${esc(x)}</option>`).join('')}</select></label>
            <label class="field"><span>Street, house no., sangkat</span><input class="input" name="street" placeholder="Street 271, Sangkat Tuol Tumpung" required autocomplete="street-address"></label>
            <label class="field span-2"><span>Note for the courier (optional)</span><input class="input" name="note" placeholder="e.g. call before arriving"></label></div>
            <div class="radio-grid" role="radiogroup" aria-label="Delivery method">${Object.entries(MS.DELIVERY).map(([k, d]) => `<label class="radio-card ${k === CO.delivery ? 'on' : ''}"><input type="radio" name="delivery" value="${k}" data-input="co-delivery" ${k === CO.delivery ? 'checked' : ''}><span class="rc-ic">${icon(k === 'pickup' ? 'pin' : k === 'express' ? 'zap' : 'truck')}</span><span><b>${esc(d.label)}</b><em>${esc(d.note)}</em></span><b class="rc-price" data-fee="${k}">${MS.deliveryFee(k, sub) ? money(MS.deliveryFee(k, sub)) : 'Free'}</b></label>`).join('')}</div></div>
          <div class="glass form-card"><h3><span class="step-n sm">3</span> Payment method</h3>
            <div class="radio-grid" role="radiogroup" aria-label="Payment method">${Object.entries(MS.PAYMENTS).map(([k, d]) => `<label class="radio-card ${k === CO.payment ? 'on' : ''}"><input type="radio" name="payment" value="${k}" data-input="co-payment" ${k === CO.payment ? 'checked' : ''}><span class="rc-ic">${icon(k === 'cod' ? 'dollar' : 'card')}</span><span><b>${esc(d.label)}</b><em>${esc(d.note)}</em></span></label>`).join('')}</div>
            <div id="payPanel"><div class="pay-panel"><p class="muted">Payment details will be shown after you place the order.</p></div></div></div>
        </div>
        <aside class="glass summary sticky" id="coSummary">${checkoutSummary()}<button class="btn btn-primary btn-lg btn-block" type="submit">Place order ${icon('arrow-right')}</button><p class="muted-sm">By placing your order you agree to our terms. This is a demo store; no real payment is taken.</p></aside></form></section>`, 'Checkout', '');
  }

  function validPhone(v) { const d = String(v).replace(/\D/g, ''); return (d.startsWith('0') && d.length >= 8 && d.length <= 10) || (d.startsWith('855') && d.length >= 10 && d.length <= 12); }

  MS.forms.checkout = (form) => {
    const fd = new FormData(form);
    const name = (fd.get('name') || '').trim(), phone = (fd.get('phone') || '').trim(), email = (fd.get('email') || '').trim(), street = (fd.get('street') || '').trim();
    if (!name) return MS.toast('Please enter your name.', 'error');
    if (!validPhone(phone)) return MS.toast('Please enter a valid Cambodian phone number (e.g. 012 345 678).', 'error');
    if (!/^\S+@\S+\.\S+$/.test(email)) return MS.toast('Please enter a valid email.', 'error');
    if (fd.get('delivery') !== 'pickup' && street.length < 4) return MS.toast('Please enter your delivery address.', 'error');
    const res = MS.Orders.place({ customer: { name, phone, email }, address: { province: fd.get('province'), street: street || 'Store pickup' }, deliveryMethod: fd.get('delivery'), paymentMethod: fd.get('payment'), note: fd.get('note') });
    if (!res.ok) return MS.toast(res.error, 'error');
    MS.toast('Order placed. Thank you!');
    MS.go('/order/' + res.order.id + '?new=1');
  };

  /* ===================== order / invoice ===================== */
  function timeline(status) {
    if (status === 'Cancelled') return `<div class="timeline cancelled"><div class="tl-step on bad"><i>${icon('x')}</i><span>Cancelled</span></div></div>`;
    const idx = MS.STATUSES.indexOf(status);
    return `<div class="timeline">${MS.STATUSES.map((s, i) => `<div class="tl-step ${i <= idx ? 'on' : ''} ${i === idx ? 'now' : ''}"><i>${i < idx || (i === idx && status === 'Delivered') ? icon('check') : i + 1}</i><span>${s}</span></div>`).join('')}</div>`;
  }
  function orderTotalsHTML(o) {
    return `<div class="sum-row"><span>Subtotal</span><b>${money(o.subtotal)}</b></div><div class="sum-row"><span>Delivery · ${esc(MS.DELIVERY[o.delivery_method].label)}</span><b>${o.delivery_fee ? money(o.delivery_fee) : 'Free'}</b></div><div class="sum-row total"><span>Total</span><b>${money(o.total)}</b></div>`;
  }
  function orderPage(id, q) {
    const u = MS.Auth.user();
    const o = DB.find('orders', id);
    if (!u) return MS.go('/login?next=/order/' + id);
    if (!o || (o.user_id !== u.id && u.role !== 'admin')) return notFound();
    const items = MS.Orders.items(id), pay = MS.Orders.payment(id), del = MS.Orders.delivery(id);
    const pm = MS.PAYMENTS[pay.payment_method];
    const showPay = pay.payment_method !== 'cod' && pay.status === 'Pending' && o.status !== 'Cancelled';
    setPage(`<section class="container page-pad">
      ${q.new ? `<div class="success glass"><span class="success-ic">${icon('check')}</span><div><h2>Thank you, ${esc(o.customer.name.split(' ')[0])}!</h2><p class="muted">Your order <b>${esc(o.code)}</b> has been placed. We sent the confirmation to ${esc(o.customer.email)}.</p></div></div>` : ''}
      <div class="page-head"><div><span class="eyebrow">Order</span><h1 class="h-xl">${esc(o.code)}</h1></div><div class="head-tools"><button class="btn btn-ghost" data-action="print">${icon('printer')} Print invoice</button><a class="btn btn-ghost" href="${u.role === 'admin' && o.user_id !== u.id ? '#/admin/orders' : '#/orders'}">All orders</a></div></div>
      <div class="glass track-card"><div class="track-top"><span>Placed ${MS.fmtDateTime(o.created)}</span>${pill(o.status)}</div>${timeline(o.status)}</div>
      ${showPay ? `<div class="glass form-card pay-now"><h3>Complete your payment</h3>${payPanel(pay.payment_method, o.total, o.code)}<button class="btn btn-primary" data-action="pay-done" data-id="${o.id}">${icon('check')} I have paid (demo)</button></div>` : ''}
      <div class="invoice glass" id="invoice"><div class="inv-head"><div><div class="brand static"><span class="brand-mark">${icon('phone')}</span><span>LYT <b>Store</b></span></div><p class="muted-sm">${esc(MS.STORE.address)}<br>${esc(MS.STORE.phone)} · ${esc(MS.STORE.email)}</p></div><div class="inv-meta"><b>INVOICE</b><span>${esc(o.code)}</span><span>${MS.fmtDate(o.created)}</span></div></div>
        <div class="inv-cols"><div><h4>Billed to</h4><p>${esc(o.customer.name)}<br>${esc(o.customer.phone)}<br>${esc(o.customer.email)}</p></div><div><h4>Delivery address</h4><p>${esc(del.address.street)}<br>${esc(del.address.province)}${o.note ? `<br><i>“${esc(o.note)}”</i>` : ''}</p></div><div><h4>Payment</h4><p>${esc(pm.label)}<br>${pill(pay.status)}</p></div></div>
        <div class="table-wrap"><table class="table"><thead><tr><th>Item</th><th>Options</th><th class="num">Qty</th><th class="num">Price</th><th class="num">Total</th></tr></thead><tbody>${items.map((i) => `<tr><td><b>${esc(i.name)}</b></td><td>${esc(i.storage)} · ${esc(i.color)}</td><td class="num">${i.quantity}</td><td class="num">${money(i.price)}</td><td class="num">${money(i.price * i.quantity)}</td></tr>`).join('')}</tbody></table></div>
        <div class="inv-total">${orderTotalsHTML(o)}</div></div>
      <div class="row-gap"><a class="btn btn-primary" href="#/products">Continue shopping</a></div></section>`, o.code, '');
  }

  function ordersPage() {
    const u = MS.Auth.user();
    if (!u) return MS.go('/login?next=/orders');
    const list = MS.Orders.forUser(u.id);
    setPage(`<section class="container page-pad"><div class="page-head"><div><span class="eyebrow">Account</span><h1 class="h-xl">My orders</h1></div></div>
      ${list.length ? `<div class="stack">${list.map((o) => {
        const items = MS.Orders.items(o.id), pay = MS.Orders.payment(o.id);
        return `<article class="glass order-card"><div class="oc-top"><div><b>${esc(o.code)}</b><span class="muted-sm">${MS.fmtDateTime(o.created)} · ${items.reduce((s, i) => s + i.quantity, 0)} item(s)</span></div><div class="oc-right">${pill(o.status)}<b>${money(o.total)}</b></div></div>
          ${timeline(o.status)}<div class="oc-items">${items.map((i) => `<span class="oc-item"><i class="dot" style="background:${esc(i.color_hex)}"></i>${esc(i.name)} · ${esc(i.storage)} × ${i.quantity}</span>`).join('')}</div>
          <div class="oc-foot"><span class="muted-sm">${esc(MS.PAYMENTS[pay.payment_method].label)} · ${pill(pay.status)}</span><div class="row-gap"><a class="btn btn-ghost btn-sm" href="#/order/${o.id}">${icon('eye')} View invoice</a>${o.status === 'Processing' ? `<button class="btn btn-danger-ghost btn-sm" data-action="cancel-order" data-id="${o.id}">Cancel order</button>` : ''}</div></div></article>`;
      }).join('')}</div>` : `<div class="empty"><div class="empty-ic">${icon('package')}</div><h3>No orders yet</h3><p class="muted">When you place an order it will show up here.</p><a class="btn btn-primary" href="#/products">Shop phones</a></div>`}</section>`, 'My orders', '');
  }

  /* ===================== auth + contact ===================== */
  function authPage(mode, q) {
    if (MS.Auth.user()) return MS.go(q.next || '/');
    const reg = mode === 'register';
    const next = q.next ? esc(q.next) : '';
    setPage(`<section class="container narrow page-pad"><div class="glass auth-card"><span class="eyebrow">${reg ? 'Create account' : 'Welcome back'}</span><h1 class="h-xl">${reg ? 'Join LYT Store' : 'Sign in'}</h1>
      <form class="stack" data-form="${mode}" novalidate><input type="hidden" name="next" value="${next}">
        ${reg ? `<label class="field"><span>Full name</span><input class="input" name="name" required autocomplete="name"></label><label class="field"><span>Phone number</span><input class="input" name="phone" placeholder="012 345 678" required autocomplete="tel"></label>` : ''}
        <label class="field"><span>Email</span><input class="input" type="email" name="email" required autocomplete="email"></label>
        <label class="field"><span>Password</span><input class="input" type="password" name="password" required minlength="6" autocomplete="${reg ? 'new-password' : 'current-password'}" placeholder="${reg ? 'At least 6 characters' : ''}"></label>
        <button class="btn btn-primary btn-lg btn-block" type="submit">${reg ? 'Create account' : 'Sign in'}</button></form>
      <p class="muted center">${reg ? 'Already have an account?' : 'New here?'} <a href="#/${reg ? 'login' : 'register'}${next ? '?next=' + next : ''}">${reg ? 'Sign in' : 'Create an account'}</a></p>
      ${reg ? '' : `<div class="demo-box"><b>Demo accounts</b><span>Admin: admin@lytstore.com · admin123</span><span>Customer: sokha@example.com · demo123</span></div>`}</div></section>`, reg ? 'Create account' : 'Sign in', '');
  }
  MS.forms.login = (form) => {
    const fd = new FormData(form);
    const r = MS.Auth.login(fd.get('email'), fd.get('password'));
    if (!r.ok) return MS.toast(r.error, 'error');
    MS.toast('Welcome back, ' + r.user.name.split(' ')[0] + '!');
    renderHeader(); renderDrawer();
    MS.go(fd.get('next') || (r.user.role === 'admin' ? '/admin' : '/'));
  };
  MS.forms.register = (form) => {
    const fd = new FormData(form);
    const name = (fd.get('name') || '').trim(), phone = (fd.get('phone') || '').trim(), email = (fd.get('email') || '').trim(), password = fd.get('password') || '';
    if (name.length < 2) return MS.toast('Please enter your name.', 'error');
    if (!validPhone(phone)) return MS.toast('Please enter a valid phone number.', 'error');
    if (!/^\S+@\S+\.\S+$/.test(email)) return MS.toast('Please enter a valid email.', 'error');
    if (password.length < 6) return MS.toast('Password must be at least 6 characters.', 'error');
    const r = MS.Auth.register({ name, email, phone, password });
    if (!r.ok) return MS.toast(r.error, 'error');
    MS.toast('Account created. Welcome!');
    renderHeader(); renderDrawer();
    MS.go(fd.get('next') || '/');
  };

  function contactPage() {
    const s = MS.STORE;
    setPage(`<section class="container page-pad"><div class="page-head"><div><span class="eyebrow">Contact</span><h1 class="h-xl">We're here to help</h1></div></div>
      <div class="contact-grid"><div class="stack">
        <div class="glass info-card"><span class="b-ic">${icon('pin')}</span><div><b>Visit the store</b><p class="muted">${esc(s.address)}</p></div></div>
        <div class="glass info-card"><span class="b-ic">${icon('phone')}</span><div><b>Call us</b><p class="muted">${esc(s.phone)}</p></div></div>
        <div class="glass info-card"><span class="b-ic">${icon('mail')}</span><div><b>Email</b><p class="muted">${esc(s.email)}</p></div></div>
        <div class="glass info-card"><span class="b-ic">${icon('headset')}</span><div><b>Telegram</b><p class="muted">${esc(s.telegram)}</p></div></div>
        <div class="glass info-card"><span class="b-ic">${icon('clock')}</span><div><b>Opening hours</b><p class="muted">${esc(s.hours)}</p></div></div></div>
        <form class="glass form-card" data-form="contact" novalidate><h3>Send us a message</h3>
          <label class="field"><span>Your name</span><input class="input" name="name" required></label><label class="field"><span>Email or phone</span><input class="input" name="contact" required></label>
          <label class="field"><span>Message</span><textarea class="input" name="message" rows="5" required placeholder="Which phone are you interested in?"></textarea></label>
          <button class="btn btn-primary btn-lg" type="submit">Send message ${icon('arrow-right')}</button></form></div></section>`, 'Contact', 'contact');
  }
  MS.forms.contact = (form) => {
    const fd = new FormData(form);
    const name = (fd.get('name') || '').trim(), contact = (fd.get('contact') || '').trim(), message = (fd.get('message') || '').trim();
    if (!name || !contact || message.length < 5) return MS.toast('Please fill in all fields.', 'error');
    DB.insert('messages', { name, contact, message, created: Date.now() });
    form.reset();
    MS.toast('Message sent. We will get back to you soon!');
  };

  /* ===================== search suggestions ===================== */
  function renderSuggestions(q) {
    const box = $('#searchResults');
    if (!box) return;
    q = q.trim().toLowerCase();
    if (!q) { box.classList.remove('open'); box.innerHTML = ''; return; }
    const hits = MS.visible().filter((p) => (p.name + ' ' + p.brand).toLowerCase().includes(q)).slice(0, 5);
    box.innerHTML = hits.length
      ? hits.map((p) => `<a href="#/product/${p.id}" class="sg"><span class="sg-art" style="--pc:${esc((p.colors[0] || {}).hex)}">${pimg(p, (p.colors[0] || {}).hex)}</span><span><b>${esc(p.name)}</b><em>${esc(p.brand)}</em></span><b>${money(p.price)}</b></a>`).join('') + `<a class="sg-all" href="#/products?q=${encodeURIComponent(q)}">See all results for “${esc(q)}” ${icon('arrow-right')}</a>`
      : `<div class="sg-none">No phones found for “${esc(q)}”</div>`;
    box.classList.add('open');
  }

  /* ===================== drawer / theme / menus ===================== */
  function openCart() { renderDrawer(); $('#cartDrawer').classList.add('open'); $('#scrim').classList.add('open'); document.body.classList.add('no-scroll'); }
  function closeCart() { const d = $('#cartDrawer'); if (d) d.classList.remove('open'); const s = $('#scrim'); if (s) s.classList.remove('open'); if (!$('#modalRoot').classList.contains('open')) document.body.classList.remove('no-scroll'); }
  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('lytstore_theme', t); } catch (e) {}
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', t === 'light' ? '#f4fbfa' : '#04060c');
  }

  /* ===================== actions (click delegation) ===================== */
  const A = MS.actions;
  A.theme = () => {
    const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    const apply = () => { setTheme(next); renderHeader(); };
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(apply); else apply();
  };
  A['open-cart'] = openCart;
  A['close-cart'] = closeCart;
  A.menu = () => document.body.classList.toggle('menu-open');
  A['user-menu'] = () => $('#userMenu').classList.toggle('open');
  A.logout = () => { MS.Auth.logout(); renderHeader(); renderDrawer(); MS.toast('Signed out.'); MS.go('/'); };
  A['close-modal'] = () => MS.closeModal();
  A.print = () => window.print();
  A['quick-add'] = (el) => {
    const p = MS.product(el.dataset.id);
    const r = MS.Cart.add(p.id, 1, p.storages[0].label, p.colors[0].name);
    if (!r.ok) return MS.toast(r.error, 'error');
    MS.toast(p.name + ' added to cart');
    el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 500);
  };
  A['add-cart'] = (el) => {
    const p = MS.product(el.dataset.id);
    const r = MS.Cart.add(p.id, PD.qty, p.storages[PD.storage].label, p.colors[PD.color].name);
    if (!r.ok) return MS.toast(r.error, 'error');
    MS.toast(`${PD.qty} × ${p.name} added to cart`);
    openCart();
  };
  A['buy-now'] = (el) => {
    const p = MS.product(el.dataset.id);
    const r = MS.Cart.add(p.id, PD.qty, p.storages[PD.storage].label, p.colors[PD.color].name);
    if (!r.ok) return MS.toast(r.error, 'error');
    MS.go('/checkout');
  };
  A['pick-color'] = (el) => { PD.color = Number(el.dataset.i); pdRefresh(); };
  A['pick-storage'] = (el) => { PD.storage = Number(el.dataset.i); pdRefresh('info'); };
  A['pick-view'] = (el) => { PD.view = el.dataset.v; pdRefresh(); };
  A['pd-inc'] = () => { const p = MS.product(PD.id); if (PD.qty < p.stock) PD.qty++; else MS.toast(`Only ${p.stock} in stock.`, 'error'); pdRefresh('info'); };
  A['pd-dec'] = () => { if (PD.qty > 1) PD.qty--; pdRefresh('info'); };
  const cartChanged = () => { renderDrawer(); if (parseHash().path === '/cart') cartPage(); };
  A['cart-inc'] = (el) => { const it = DB.find('cart_items', Number(el.dataset.id)); const r = MS.Cart.setQty(it.id, it.quantity + 1); if (!r.ok && r.error) MS.toast(r.error, 'error'); cartChanged(); };
  A['cart-dec'] = (el) => { const it = DB.find('cart_items', Number(el.dataset.id)); MS.Cart.setQty(it.id, it.quantity - 1); cartChanged(); };
  A['cart-rm'] = (el) => { MS.Cart.remove(Number(el.dataset.id)); cartChanged(); };
  A['cancel-order'] = (el) => MS.confirm('Cancel this order?', 'The phones go back into stock. You can place a new order any time.', () => { MS.Orders.setStatus(Number(el.dataset.id), 'Cancelled'); MS.toast('Order cancelled.'); ordersPage(); }, 'Cancel order');
  A['pay-done'] = (el) => { MS.Orders.markPaid(Number(el.dataset.id)); MS.toast('Payment marked as received (demo).'); orderPage(Number(el.dataset.id), {}); };
  A['toggle-filters'] = () => $('#filters').classList.toggle('open');
  A['clear-filters'] = () => { resetFilters(); refreshFilterUI(); };
  A['price-chip'] = (el) => { F.min = el.dataset.min; F.max = el.dataset.max; refreshFilterUI(); };
  A['storage-chip'] = (el) => { const v = el.dataset.v; F.storage = F.storage.includes(v) ? F.storage.filter((x) => x !== v) : [...F.storage, v]; el.classList.toggle('on'); renderResults(); };
  A['rm-brand'] = (el) => { F.brands = F.brands.filter((x) => x !== el.dataset.v); refreshFilterUI(); };
  A['rm-storage'] = (el) => { F.storage = F.storage.filter((x) => x !== el.dataset.v); refreshFilterUI(); };
  A['rm-price'] = () => { F.min = ''; F.max = ''; refreshFilterUI(); };
  A['rm-deals'] = () => { F.deals = false; refreshFilterUI(); };
  A['rm-stock'] = () => { F.stock = false; refreshFilterUI(); };
  A['rm-q'] = () => { F.q = ''; refreshFilterUI(); };

  /* ===================== inputs (input/change delegation) ===================== */
  const I = MS.inputs;
  I['f-q'] = MS.debounce((el) => { F.q = el.value; renderResults(); }, 150);
  I['f-brand'] = (el) => { F.brands = $$('input[data-input="f-brand"]:checked').map((x) => x.value); renderResults(); };
  I['f-min'] = MS.debounce((el) => { F.min = el.value; renderResults(); }, 250);
  I['f-max'] = MS.debounce((el) => { F.max = el.value; renderResults(); }, 250);
  I['f-stock'] = (el) => { F.stock = el.checked; renderResults(); };
  I['f-deals'] = (el) => { F.deals = el.checked; renderResults(); };
  I['f-sort'] = (el) => { F.sort = el.value; renderResults(); };
  I.search = (el) => renderSuggestions(el.value);
  I['co-delivery'] = (el) => { CO.delivery = el.value; $$('input[name="delivery"]').forEach((r) => r.closest('.radio-card').classList.toggle('on', r.checked)); refreshPayPanel(); $('#coSummary').firstElementChild && ($('#coSummary').innerHTML = checkoutSummary() + `<button class="btn btn-primary btn-lg btn-block" type="submit">Place order ${icon('arrow-right')}</button><p class="muted-sm">By placing your order you agree to our terms. This is a demo store; no real payment is taken.</p>`); };
  I['co-payment'] = (el) => { CO.payment = el.value; $$('input[name="payment"]').forEach((r) => r.closest('.radio-card').classList.toggle('on', r.checked)); refreshPayPanel(); };
  function refreshPayPanel() {
    const box = document.getElementById('payPanel');
    if (!box) return;
    const sub = MS.Cart.subtotal();
    const total = sub + MS.deliveryFee(CO.delivery, sub);
    box.innerHTML = payPanel(CO.payment, total, 'Shown after you place your order');
  }
  MS.refreshPayPanel = refreshPayPanel;

  /* ===================== boot ===================== */
  function bindGlobal() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-action]');
      if (a) {
        const fn = MS.actions[a.dataset.action];
        if (fn) {
          // only stop real buttons; links (e.g. drawer "Checkout") must still navigate
          if (a.tagName === 'BUTTON') e.preventDefault();
          fn(a, e);
        }
      }
      if (!e.target.closest('#userMenu')) { const um = $('#userMenu'); if (um) um.classList.remove('open'); }
      if (!e.target.closest('#searchBox')) { const sr = $('#searchResults'); if (sr) sr.classList.remove('open'); }
      if (e.target.closest('#searchResults a')) { const si = $('#searchInput'); if (si) si.value = ''; }
      if (e.target.closest('#navLinks a')) document.body.classList.remove('menu-open');
    });
    document.addEventListener('submit', (e) => {
      const f = e.target.closest('[data-form]');
      if (!f) return;
      e.preventDefault();
      const fn = MS.forms[f.dataset.form];
      if (fn) fn(f, e);
    });
    const onInput = (e) => { const el = e.target.closest('[data-input]'); if (el && MS.inputs[el.dataset.input]) MS.inputs[el.dataset.input](el, e); };
    document.addEventListener('input', onInput);
    document.addEventListener('change', (e) => { const el = e.target.closest('[data-input]'); if (el && el.type !== 'text' && el.type !== 'search' && el.type !== 'number' && MS.inputs[el.dataset.input]) MS.inputs[el.dataset.input](el, e); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeCart(); MS.closeModal(); document.body.classList.remove('menu-open'); }
      if (e.key === 'Enter' && e.target.id === 'searchInput') { const v = e.target.value.trim(); if (v) { MS.go('/products?q=' + encodeURIComponent(v)); $('#searchResults').classList.remove('open'); } }
    });
    // 3D tilt for the phone
    document.addEventListener('pointermove', (e) => {
      const t = e.target.closest && e.target.closest('[data-tilt]');
      if (!t || e.pointerType === 'touch') return;
      const r = t.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      t.style.setProperty('--ry', (x * 26).toFixed(1) + 'deg'); t.style.setProperty('--rx', (-y * 18).toFixed(1) + 'deg');
    });
    document.addEventListener('pointerout', (e) => { const t = e.target.closest && e.target.closest('[data-tilt]'); if (t && !t.contains(e.relatedTarget)) { t.style.setProperty('--ry', '0deg'); t.style.setProperty('--rx', '0deg'); } });
    window.addEventListener('hashchange', route);
    window.addEventListener('scroll', () => document.getElementById('siteHeader').classList.toggle('scrolled', window.scrollY > 8), { passive: true });
  }

  MS.refreshChrome = () => { renderHeader(); renderDrawer(); };
  MS.start = function () {
    DB.load();
    let theme = 'dark';
    try { theme = localStorage.getItem('lytstore_theme') || 'dark'; } catch (e) {}
    setTheme(theme);
    MS.Cart.onChange(() => { updateCartBadge(); });
    renderHeader(); renderFooter(); renderDrawer();
    bindGlobal();
    route();
  };
})();
