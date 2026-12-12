/* Main site layout: background layer, header + search, footer, mobile tab bar, cart drawer. */
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { STORE } from '../lib/data.js';
import { Auth, Cart, useDB, visibleProducts } from '../lib/db.js';
import { money } from '../lib/util.js';
import { ProductImage } from './Art.jsx';
import CartDrawer from './CartDrawer.jsx';
import Icon from './Icon.jsx';
import { useUI } from './UIContext.jsx';

const NAV = [
  ['home', 'Home', '/'],
  ['phone', 'Phones', '/products/phone'],
  ['watch', 'Watches', '/products/watch'],
  ['airpod', 'AirPods', '/products/airpod'],
  ['airtag', 'AirTags', '/products/airtag'],
  ['accessory', 'Accessories', '/products/accessory'],
  ['service', 'Repair', '/service']
];

function BrandLogo() {
  return (
    <>
      <span className="brand-mark"><Icon name="phone" /></span>
      <span>LYT <b>Store</b></span>
    </>
  );
}

export default function Layout({ children }) {
  useDB();
  const { theme, toggleTheme, openCart, closeCart, toast } = useUI();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const headerRef = useRef(null);
  const userRef = useRef(null);
  const searchRef = useRef(null);

  const user = Auth.user();
  const cartCount = Cart.count();
  const path = location.pathname;

  // Determine active nav key
  let activeNav = '';
  if (path === '/') activeNav = 'home';
  else if (path.startsWith('/products/')) activeNav = path.split('/')[2] || '';
  else if (path === '/service') activeNav = 'service';
  else if (path.startsWith('/admin')) activeNav = 'admin';
  else if (path === '/contact') activeNav = 'contact';

  // Close menus & drawer on page navigation, and scroll to top ONLY when pathname changes
  const prevPath = useRef(location.pathname);
  useEffect(() => {
    if (prevPath.current !== location.pathname) {
      prevPath.current = location.pathname;
      setMenuOpen(false);
      setUserOpen(false);
      setSearchOpen(false);
      closeCart();
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  }, [location.pathname, closeCart]);

  useEffect(() => {
    document.body.classList.toggle('menu-open', menuOpen);
    return () => document.body.classList.remove('menu-open');
  }, [menuOpen]);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      if (headerRef.current) headerRef.current.classList.toggle('scrolled', window.scrollY > 8);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    const onClick = (e) => {
      if (userRef.current && !userRef.current.contains(e.target)) setUserOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') { setMenuOpen(false); setUserOpen(false); setSearchOpen(false); } };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); };
  }, []);

  const qTrim = searchQ.trim().toLowerCase();
  const suggestions = qTrim
    ? visibleProducts().filter((p) => (p.name + ' ' + p.brand).toLowerCase().includes(qTrim)).slice(0, 5)
    : [];

  const handleSearchKey = (e) => {
    if (e.key === 'Enter' && searchQ.trim()) {
      setSearchOpen(false);
      navigate('/products?q=' + encodeURIComponent(searchQ.trim()));
    }
  };

  const handleLogout = () => {
    Auth.logout();
    setUserOpen(false);
    toast('Signed out.');
    navigate('/');
  };

  return (
    <>
      <div className="bg-grid" aria-hidden="true" />

      <header ref={headerRef} className="site-header">
        <div className="topbar">
          <div className="container tb-in">
            <a href={`tel:${STORE.phoneLink}`}><Icon name="phone" /> {STORE.phone}</a>
            <span className="tb-hide"><Icon name="clock" /> {STORE.hours}</span>
            <Link className="tb-hide" to="/contact"><Icon name="pin" /> {STORE.city}</Link>
            <a className="tb-tg" href={STORE.telegramUrl} target="_blank" rel="noopener noreferrer"><Icon name="telegram" /> {STORE.telegram}</a>
          </div>
        </div>
        <div className="container nav">
          <Link className="brand" to="/" aria-label="LYT Store home"><BrandLogo /></Link>
          <nav className="nav-links" aria-label="Main">
            {NAV.map(([k, label, to]) => (
              <Link key={k} to={to} className={activeNav === k ? 'active' : ''}>{label}</Link>
            ))}
            {user && user.role === 'admin' && (
              <Link to="/admin" className={activeNav === 'admin' ? 'active' : ''}>Admin</Link>
            )}
          </nav>
          <div className="nav-actions">
            <div className="search" ref={searchRef}>
              <span className="search-ic"><Icon name="search" /></span>
              <input
                type="search"
                value={searchQ}
                onChange={(e) => { setSearchQ(e.target.value); setSearchOpen(true); }}
                onFocus={() => { if (searchQ.trim()) setSearchOpen(true); }}
                onKeyDown={handleSearchKey}
                placeholder="Search phones, watches, accessories…"
                autoComplete="off"
                aria-label="Search products"
              />
              <div className={`search-results ${searchOpen && qTrim ? 'open' : ''}`}>
                {suggestions.length > 0 ? (
                  <>
                    {suggestions.map((p) => {
                      const hex = (p.colors[0] || {}).hex || '#444';
                      return (
                        <Link key={p.id} to={`/product/${p.id}`} className="sg" onClick={() => { setSearchQ(''); setSearchOpen(false); }}>
                          <span className="sg-art" style={{ '--pc': hex }}><ProductImage product={p} color={hex} /></span>
                          <span><b>{p.name}</b><em>{p.brand}</em></span>
                          <b>{money(p.price)}</b>
                        </Link>
                      );
                    })}
                    <Link className="sg-all" to={`/products?q=${encodeURIComponent(searchQ.trim())}`} onClick={() => setSearchOpen(false)}>
                      See all results for “{searchQ.trim()}” <Icon name="arrow-right" />
                    </Link>
                  </>
                ) : (
                  <div className="sg-none">No products found for “{searchQ.trim()}”</div>
                )}
              </div>
            </div>

            <button type="button" className="icon-btn" onClick={toggleTheme} aria-label="Toggle theme">
              <Icon name={theme === 'light' ? 'moon' : 'sun'} />
            </button>

            <button type="button" className="icon-btn cart-btn" onClick={openCart} aria-label="Open cart">
              <Icon name="bag" />
              <span className={`count ${cartCount > 0 ? 'on' : ''}`}>{cartCount}</span>
            </button>

            <div className={`user-menu ${userOpen ? 'open' : ''}`} ref={userRef}>
              {user ? (
                <>
                  <button type="button" className="avatar" onClick={() => setUserOpen((v) => !v)} aria-label="Account menu">
                    {user.name.trim().charAt(0).toUpperCase()}
                  </button>
                  <div className="menu-pop glass">
                    <div className="menu-head"><b>{user.name}</b><span>{user.email}</span></div>
                    <Link to="/orders"><Icon name="package" /> My orders</Link>
                    {user.role === 'admin' && <Link to="/admin"><Icon name="chart" /> Admin dashboard</Link>}
                    <button type="button" onClick={handleLogout}><Icon name="logout" /> Sign out</button>
                  </div>
                </>
              ) : (
                <Link className="btn btn-ghost btn-sm" to="/login">Sign in</Link>
              )}
            </div>

            <button type="button" className="icon-btn menu-btn" onClick={() => setMenuOpen((v) => !v)} aria-label="Open menu">
              <Icon name={menuOpen ? 'x' : 'menu'} />
            </button>
          </div>
        </div>
      </header>

      <main className="app enter" key={location.pathname}>
        {children}
      </main>

      <footer className="site-footer">
        <div className="container foot-grid">
          <div className="foot-brand">
            <Link className="brand" to="/"><BrandLogo /></Link>
            <p className="muted">
              Genuine iPhone, Samsung, watches, AirPods and accessories in Cambodia, plus repair services.
              Order online and contact us on Telegram ({STORE.telegram}) to pay.
            </p>
            <div className="socials">
              <a href="#/" onClick={(e) => e.preventDefault()} aria-label="Facebook"><Icon name="facebook" /></a>
              <a href="#/" onClick={(e) => e.preventDefault()} aria-label="TikTok"><Icon name="tiktok" /></a>
              <a href={STORE.telegramUrl} aria-label="Telegram" target="_blank" rel="noopener noreferrer"><Icon name="telegram" /></a>
              <a href="#/" onClick={(e) => e.preventDefault()} aria-label="YouTube"><Icon name="youtube" /></a>
            </div>
          </div>
          <div>
            <h4>Shop</h4>
            {NAV.slice(1, 6).map(([k, label, to]) => <Link key={k} to={to}>{label}</Link>)}
          </div>
          <div>
            <h4>Information</h4>
            <Link to="/service">Repair service</Link>
            <Link to="/contact">About us</Link>
            <Link to="/contact">Contact us</Link>
            <Link to="/orders">My orders</Link>
            <Link to="/cart">Cart</Link>
          </div>
          <div>
            <h4>Contact us</h4>
            <a className="foot-line" href={`tel:${STORE.phoneLink}`}><Icon name="phone" /> {STORE.phone}</a>
            <a className="foot-line" href={STORE.telegramUrl} target="_blank" rel="noopener noreferrer"><Icon name="telegram" /> Telegram: {STORE.telegram}</a>
            <a className="foot-line" href="https://maps.google.com/?q=Phnom+Penh+Cambodia" target="_blank" rel="noopener noreferrer"><Icon name="pin" /> {STORE.city}</a>
            <span className="foot-line muted"><Icon name="clock" /> {STORE.hours}</span>
          </div>
        </div>
        <div className="container pay-row">
          <span className="muted-sm">Order &amp; payment</span>
          <a className="pay-badge" href={STORE.telegramUrl} target="_blank" rel="noopener noreferrer">
            <Icon name="telegram" /> Contact on Telegram ({STORE.telegram})
          </a>
        </div>
        <div className="container foot-bottom">
          <span>© {new Date().getFullYear()} {STORE.name}. All rights reserved. Genuine devices &amp; official warranty in Cambodia.</span>
          <span>Phnom Penh, Cambodia · Open daily 8:00 – 20:00</span>
        </div>
      </footer>

      <nav className="tabbar" aria-label="Quick navigation">
        <Link to="/" className={path === '/' ? 'on' : ''}><Icon name="home" /><span>Home</span></Link>
        <Link to="/products" className={path.startsWith('/products') ? 'on' : ''}><Icon name="grid" /><span>Shop</span></Link>
        <Link to="/cart" className={path === '/cart' ? 'on' : ''}>
          <Icon name="bag" /><span>Cart</span>{cartCount > 0 && <em className="tab-count">{cartCount}</em>}
        </Link>
        <Link to={user ? '/orders' : '/login'} className={path === '/orders' || path === '/login' ? 'on' : ''}>
          <Icon name="user" /><span>{user ? 'Account' : 'Sign in'}</span>
        </Link>
        <a href={STORE.telegramUrl} target="_blank" rel="noopener noreferrer"><Icon name="telegram" /><span>Support</span></a>
      </nav>

      <CartDrawer />
    </>
  );
}
