import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { LOW_STOCK, PAYMENTS, STATUSES, TYPE_LABEL, deliveryLabel, paymentLabel } from '../lib/data.js';
import { Auth, DB, Orders, brands, categoryName, getProduct, useDB } from '../lib/db.js';
import { fmtDate, fmtDateTime, money } from '../lib/util.js';
import { ProductImage } from '../components/Art.jsx';
import Icon from '../components/Icon.jsx';
import { StatusPill } from '../components/OrderWidgets.jsx';
import { useUI } from '../components/UIContext.jsx';
import { BarChart, DonutChart, LineChart } from './Charts.jsx';
import ProductFormModal from './ProductFormModal.jsx';

const TABS = [
  ['dashboard', 'Dashboard', 'grid'],
  ['products', 'Products', 'box'],
  ['inventory', 'Inventory', 'package'],
  ['orders', 'Orders', 'bag'],
  ['customers', 'Customers', 'users'],
  ['reports', 'Reports', 'chart'],
  ['messages', 'Messages', 'mail']
];

const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0);
const lastDays = (n) => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (n - 1 - i)); return d; });
const dayKey = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const shortDay = (d) => d.getDate() + '/' + (d.getMonth() + 1);

function StockPill({ n }) {
  if (n <= 0) return <span className="status st-cancelled">Sold out</span>;
  if (n <= LOW_STOCK) return <span className="status st-shipping">{n} low</span>;
  return <span className="status st-delivered">{n}</span>;
}

function PageHead({ eyebrow, title, right }) {
  return (
    <div className="page-head">
      <div><span className="eyebrow">{eyebrow}</span><h1 className="h-xl">{title}</h1></div>
      <div className="head-tools">{right}</div>
    </div>
  );
}

export default function AdminPage() {
  useDB();
  const { tab: rawTab = 'dashboard' } = useParams();
  const navigate = useNavigate();
  const { openModal, confirm, toast } = useUI();

  const [prodQ, setProdQ] = useState('');
  const [prodBrand, setProdBrand] = useState('');
  const [orderFilter, setOrderFilter] = useState('All');
  const [orderQ, setOrderQ] = useState('');

  const tab = TABS.some((t) => t[0] === rawTab) ? rawTab : 'dashboard';
  const tabLabel = TABS.find((t) => t[0] === tab)[1];

  useEffect(() => { document.title = `Admin · ${tabLabel} · LYT Store`; }, [tabLabel]);

  const user = Auth.user();
  if (!user) return <Navigate to={`/login?next=/admin/${tab}`} replace />;
  if (user.role !== 'admin') {
    return (
      <section className="container narrow page-pad">
        <div className="empty">
          <div className="empty-ic"><Icon name="shield" /></div>
          <h3>Admins only</h3>
          <p className="muted">You need an admin account to open this page.</p>
          <Link className="btn btn-primary" to="/">Back to store</Link>
        </div>
      </section>
    );
  }

  const liveOrders = DB.data.orders.filter((o) => o.status !== 'Cancelled');
  const revenue = sum(liveOrders, (o) => o.total);
  const paidRevenue = sum(DB.data.payments.filter((p) => p.status === 'Paid'), (p) => p.amount);

  const topSellers = (() => {
    const map = {};
    DB.data.order_items.forEach((i) => {
      const o = DB.find('orders', i.order_id);
      if (!o || o.status === 'Cancelled') return;
      const k = i.product_id;
      map[k] = map[k] || { id: k, name: i.name, hex: i.color_hex, qty: 0, revenue: 0 };
      map[k].qty += i.quantity;
      map[k].revenue += i.price * i.quantity;
    });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue);
  })();

  const openNewProduct = () => openModal(<ProductFormModal product={null} />, { wide: true });
  const openEditProduct = (p) => openModal(<ProductFormModal product={p} />, { wide: true });

  const deleteProduct = (p) => {
    const used = DB.data.order_items.some((i) => i.product_id === p.id);
    confirm(
      `Delete ${p.name}?`,
      used
        ? 'This product appears in past orders, so it will be hidden from the store instead of deleted from order history.'
        : 'This removes the product from the store.',
      () => {
        if (used) { DB.update('products', p.id, { stock: 0, hidden: true, featured: false }); toast('Product hidden from the store.'); }
        else { DB.remove('products', p.id); toast('Product deleted.'); }
      }
    );
  };

  const resetStore = () => {
    confirm(
      'Reset store data?',
      'All products, orders and accounts will be restored to default settings. Your changes will be lost.',
      () => { DB.reset(); toast('Store data reset. Please sign in again.'); navigate('/login?next=/admin'); },
      'Reset'
    );
  };

  const exportOrders = () => {
    const rows = [['Order', 'Date', 'Customer', 'Phone', 'Items', 'Payment', 'Payment status', 'Delivery', 'Status', 'Total (USD)']];
    DB.data.orders.forEach((o) => {
      const items = Orders.items(o.id).map((i) => `${i.name} ${i.storage} x${i.quantity}`).join('; ');
      const pay = Orders.payment(o.id);
      rows.push([o.code, fmtDate(o.created), o.customer.name, o.customer.phone, items, paymentLabel(pay.payment_method), pay.status, deliveryLabel(o.delivery_method), o.status, o.total]);
    });
    const csv = rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n');
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'lytstore-orders.csv'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Orders exported to CSV.');
  };

  function renderDashboard() {
    const days = lastDays(14);
    const byDay = days.map((d) => sum(liveOrders.filter((o) => dayKey(o.created) === d.getTime()), (o) => o.total));
    const today = byDay[byDay.length - 1], yday = byDay[byDay.length - 2];
    const pending = DB.data.orders.filter((o) => o.status === 'Processing').length;
    const lowStock = DB.data.products.filter((p) => !p.hidden && p.stock > 0 && p.stock <= LOW_STOCK).length;
    const outStock = DB.data.products.filter((p) => !p.hidden && p.stock <= 0).length;
    const recent = DB.data.orders.slice().sort((a, b) => b.created - a.created).slice(0, 6);
    const change = yday ? Math.round(((today - yday) / yday) * 100) : null;
    const statusParts = STATUSES.map((s) => ({ label: s, value: DB.data.orders.filter((o) => o.status === s).length }))
      .concat([{ label: 'Cancelled', value: DB.data.orders.filter((o) => o.status === 'Cancelled').length }]);

    return (
      <>
        <PageHead eyebrow="Overview" title="Dashboard" right={<span className="muted-sm">Updated {fmtDateTime(Date.now())}</span>} />
        <div className="kpis">
          <div className="kpi glass">
            <span className="kpi-ic"><Icon name="dollar" /></span>
            <span className="muted-sm">Revenue (all time)</span>
            <b>{money(revenue)}</b>
            <em className={change === null ? '' : change >= 0 ? 'up' : 'down'}>
              {change === null ? 'Today: ' + money(today) : `${change >= 0 ? '▲ ' : '▼ '}${Math.abs(change)}% vs yesterday`}
            </em>
          </div>
          <div className="kpi glass">
            <span className="kpi-ic"><Icon name="bag" /></span>
            <span className="muted-sm">Orders</span>
            <b>{DB.data.orders.length}</b>
            <em>{pending} waiting to be processed</em>
          </div>
          <div className="kpi glass">
            <span className="kpi-ic"><Icon name="check" /></span>
            <span className="muted-sm">Paid revenue</span>
            <b>{money(paidRevenue)}</b>
            <em>{DB.data.payments.filter((p) => p.status === 'Pending').length} payments pending</em>
          </div>
          <div className="kpi glass">
            <span className="kpi-ic"><Icon name="alert" /></span>
            <span className="muted-sm">Stock alerts</span>
            <b>{lowStock + outStock}</b>
            <em>{outStock} sold out · {lowStock} low</em>
          </div>
        </div>

        <div className="dash-grid">
          <div className="glass panel span-2">
            <div className="panel-head"><h3>Revenue · last 14 days</h3><span className="muted-sm">{money(sum(byDay, (x) => x))} total</span></div>
            <LineChart values={byDay} labels={days.map(shortDay)} />
          </div>
          <div className="glass panel">
            <div className="panel-head"><h3>Order status</h3></div>
            <DonutChart parts={statusParts} />
          </div>
          <div className="glass panel span-3">
            <div className="panel-head"><h3>Recent orders</h3><Link className="link-arrow" to="/admin/orders">All orders <Icon name="arrow-right" /></Link></div>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th className="num">Total</th></tr></thead>
                <tbody>
                  {recent.map((o) => (
                    <tr key={o.id}>
                      <td><Link to={`/order/${o.id}`}><b>{o.code}</b></Link></td>
                      <td>{o.customer.name}</td>
                      <td>{fmtDate(o.created)}</td>
                      <td><StatusPill status={o.status} /></td>
                      <td className="num">{money(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="glass panel">
            <div className="panel-head"><h3>Top sellers</h3></div>
            {topSellers.length ? topSellers.slice(0, 5).map((t) => (
              <div key={t.id} className="rank">
                <span className="rank-art" style={{ '--pc': t.hex }} />
                <div><b>{t.name}</b><em>{t.qty} sold</em></div>
                <b>{money(t.revenue)}</b>
              </div>
            )) : <p className="muted">No sales yet.</p>}
          </div>
          <div className="glass panel">
            <div className="panel-head"><h3>Quick actions</h3></div>
            <div className="qa">
              <button type="button" className="btn btn-primary btn-block" onClick={openNewProduct}><Icon name="plus" /> Add product</button>
              <Link className="btn btn-ghost btn-block" to="/admin/inventory"><Icon name="package" /> Update stock</Link>
              <Link className="btn btn-ghost btn-block" to="/admin/orders"><Icon name="bag" /> Process orders</Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  function renderProducts() {
    const q = prodQ.trim().toLowerCase();
    const list = DB.data.products.filter((p) => (!q || (p.name + ' ' + p.brand).toLowerCase().includes(q)) && (!prodBrand || p.brand === prodBrand));
    const allBrands = brands();
    return (
      <>
        <PageHead eyebrow="Catalogue" title="Products" right={<button type="button" className="btn btn-primary" onClick={openNewProduct}><Icon name="plus" /> Add product</button>} />
        <div className="toolbar glass">
          <div className="search-box">
            <Icon name="search" />
            <input className="input" type="search" placeholder="Search products" value={prodQ} onChange={(e) => setProdQ(e.target.value)} aria-label="Search products" />
          </div>
          <select className="select" value={prodBrand} onChange={(e) => setProdBrand(e.target.value)} aria-label="Filter by brand">
            <option value="">All brands</option>
            {allBrands.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
          <span className="muted-sm">{list.length} of {DB.data.products.length}</span>
        </div>
        <div className="glass table-card">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Product</th><th>Type</th><th>Brand</th><th className="num">Price</th><th className="num">Stock</th><th>Status</th><th /></tr></thead>
              <tbody>
                {list.length ? list.map((p) => {
                  const hex = (p.colors[0] || {}).hex || '#444';
                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="cell-prod">
                          <span className="thumb" style={{ '--pc': hex }}><ProductImage product={p} color={hex} /></span>
                          <div><b>{p.name}</b><em>{p.storages.length} options · {p.colors.length} colours{p.hidden ? ' · hidden' : ''}</em></div>
                        </div>
                      </td>
                      <td>{TYPE_LABEL[p.type || 'phone'] || 'Phone'}</td>
                      <td>{p.brand} <span className="muted-sm">({categoryName(p.category_id)})</span></td>
                      <td className="num"><b>{money(p.price)}</b>{p.oldPrice && <> <s className="muted-sm">{money(p.oldPrice)}</s></>}</td>
                      <td className="num"><StockPill n={p.stock} /></td>
                      <td>{p.featured && <span className="tag">Featured</span>}{p.isNew && <span className="tag">New</span>}</td>
                      <td className="actions">
                        <button type="button" className="icon-btn sm" onClick={() => openEditProduct(p)} aria-label="Edit"><Icon name="edit" /></button>
                        <button type="button" className="icon-btn sm danger" onClick={() => deleteProduct(p)} aria-label="Delete"><Icon name="trash" /></button>
                      </td>
                    </tr>
                  );
                }) : <tr><td colSpan="7" className="center muted">No products match.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  }

  function renderInventory() {
    const list = DB.data.products.slice().sort((a, b) => a.stock - b.stock);
    const totalUnits = DB.data.products.reduce((s, p) => s + p.stock, 0);
    return (
      <>
        <PageHead eyebrow="Stock" title="Inventory" right={<span className="muted-sm">{totalUnits} units in total</span>} />
        <div className="glass table-card">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Product</th><th className="num">Units in stock</th><th className="num">Sold</th><th>Adjust</th></tr></thead>
              <tbody>
                {list.map((p) => {
                  const hex = (p.colors[0] || {}).hex || '#444';
                  const sold = sum(DB.data.order_items.filter((i) => i.product_id === p.id && (DB.find('orders', i.order_id) || {}).status !== 'Cancelled'), (i) => i.quantity);
                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="cell-prod">
                          <span className="thumb" style={{ '--pc': hex }}><ProductImage product={p} color={hex} /></span>
                          <div><b>{p.name}</b><em>{p.brand}{p.hidden ? ' · hidden' : ''}</em></div>
                        </div>
                      </td>
                      <td className="num"><StockPill n={p.stock} /></td>
                      <td className="num">{sold}</td>
                      <td>
                        <div className="stepper">
                          <button type="button" className="icon-btn sm" onClick={() => DB.update('products', p.id, { stock: Math.max(0, p.stock - 1) })} aria-label="Minus one"><Icon name="minus" /></button>
                          <input
                            className="input stock-in"
                            type="number"
                            min="0"
                            value={p.stock}
                            onChange={(e) => DB.update('products', p.id, { stock: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                            aria-label={`Stock for ${p.name}`}
                          />
                          <button type="button" className="icon-btn sm" onClick={() => DB.update('products', p.id, { stock: p.stock + 1 })} aria-label="Plus one"><Icon name="plus" /></button>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => DB.update('products', p.id, { stock: p.stock + 10 })}>+10</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  }

  function renderOrders() {
    const q = orderQ.trim().toLowerCase();
    const list = DB.data.orders.slice().sort((a, b) => b.created - a.created).filter((o) =>
      (orderFilter === 'All' || o.status === orderFilter) &&
      (!q || (o.code + ' ' + o.customer.name + ' ' + o.customer.phone).toLowerCase().includes(q))
    );
    const counts = ['All', ...STATUSES, 'Cancelled'].map((s) => [s, s === 'All' ? DB.data.orders.length : DB.data.orders.filter((o) => o.status === s).length]);

    return (
      <>
        <PageHead eyebrow="Fulfilment" title="Orders" right={<button type="button" className="btn btn-ghost" onClick={exportOrders}><Icon name="download" /> Export CSV</button>} />
        <div className="toolbar glass">
          <div className="search-box">
            <Icon name="search" />
            <input className="input" type="search" placeholder="Search order, name or phone" value={orderQ} onChange={(e) => setOrderQ(e.target.value)} aria-label="Search orders" />
          </div>
          <div className="chips">
            {counts.map(([s, n]) => (
              <button key={s} type="button" className={`chip ${orderFilter === s ? 'on' : ''}`} onClick={() => setOrderFilter(s)}>
                {s} <em>{n}</em>
              </button>
            ))}
          </div>
        </div>

        <div className="glass table-card">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Payment</th><th>Status</th><th className="num">Total</th><th>Update</th></tr></thead>
              <tbody>
                {list.length ? list.map((o) => {
                  const items = Orders.items(o.id);
                  const pay = Orders.payment(o.id);
                  return (
                    <tr key={o.id}>
                      <td><Link to={`/order/${o.id}`}><b>{o.code}</b></Link><em className="muted-sm block">{fmtDate(o.created)}</em></td>
                      <td><b>{o.customer.name}</b><em className="muted-sm block">{o.customer.phone}</em></td>
                      <td className="muted-sm">{items.map((i, idx) => <span key={idx} className="block">{i.name} {i.storage} ×{i.quantity}</span>)}</td>
                      <td>
                        <span className="muted-sm">{paymentLabel(pay.payment_method)}</span><br />
                        <StatusPill status={pay.status} />
                        {pay.status === 'Pending' && (
                          <> <button type="button" className="link-btn" onClick={() => { Orders.markPaid(o.id); toast('Marked as paid.'); }}>Mark paid</button></>
                        )}
                      </td>
                      <td><StatusPill status={o.status} /></td>
                      <td className="num"><b>{money(o.total)}</b></td>
                      <td>
                        <select
                          className="select sm"
                          value={o.status}
                          onChange={(e) => { Orders.setStatus(o.id, e.target.value); toast(`Order updated to ${e.target.value}.`); }}
                          aria-label={`Status for ${o.code}`}
                        >
                          {['Processing', 'Shipping', 'Delivered', 'Cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                    </tr>
                  );
                }) : <tr><td colSpan="7" className="center muted">No orders match.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  }

  function renderCustomers() {
    const rows = DB.data.users.filter((u) => u.role === 'customer').map((u) => {
      const os = DB.data.orders.filter((o) => o.user_id === u.id);
      return { u, count: os.length, spent: sum(os.filter((o) => o.status !== 'Cancelled'), (o) => o.total), last: os.length ? Math.max(...os.map((o) => o.created)) : null };
    }).sort((a, b) => b.spent - a.spent);

    return (
      <>
        <PageHead eyebrow="People" title="Customers" right={<span className="muted-sm">{rows.length} customers</span>} />
        <div className="glass table-card">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Customer</th><th>Contact</th><th>Joined</th><th className="num">Orders</th><th>Last order</th><th className="num">Spent</th></tr></thead>
              <tbody>
                {rows.length ? rows.map((r) => (
                  <tr key={r.u.id}>
                    <td><div className="cell-prod"><span className="avatar sm">{r.u.name.charAt(0)}</span><b>{r.u.name}</b></div></td>
                    <td><span className="block">{r.u.email}</span><span className="muted-sm">{r.u.phone || ''}</span></td>
                    <td>{fmtDate(r.u.created)}</td>
                    <td className="num">{r.count}</td>
                    <td>{r.last ? fmtDate(r.last) : <span className="muted-sm">—</span>}</td>
                    <td className="num"><b>{money(r.spent)}</b></td>
                  </tr>
                )) : <tr><td colSpan="6" className="center muted">No customers yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  }

  function renderReports() {
    const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); d.setMonth(d.getMonth() - (5 - i)); return d; });
    const monthRev = months.map((m) => ({
      label: m.toLocaleString('en-US', { month: 'short' }),
      short: m.toLocaleString('en-US', { month: 'short' }),
      value: sum(liveOrders.filter((o) => { const d = new Date(o.created); return d.getMonth() === m.getMonth() && d.getFullYear() === m.getFullYear(); }), (o) => o.total)
    }));
    const byBrand = brands().map((b) => ({
      label: b,
      short: b.slice(0, 4),
      value: sum(DB.data.order_items.filter((i) => i.brand === b && (DB.find('orders', i.order_id) || {}).status !== 'Cancelled'), (i) => i.price * i.quantity)
    })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
    const byPay = Object.keys(PAYMENTS).map((k) => ({
      label: PAYMENTS[k].label,
      value: DB.data.payments.filter((p) => (PAYMENTS[p.payment_method] ? p.payment_method : 'telegram') === k && p.status !== 'Cancelled').length
    }));
    const avg = liveOrders.length ? revenue / liveOrders.length : 0;
    const unitsSold = sum(liveOrders.flatMap((o) => Orders.items(o.id)), (i) => i.quantity);

    return (
      <>
        <PageHead eyebrow="Insights" title="Reports" right={<button type="button" className="btn btn-ghost" onClick={() => window.print()}><Icon name="printer" /> Print</button>} />
        <div className="kpis">
          <div className="kpi glass"><span className="kpi-ic"><Icon name="dollar" /></span><span className="muted-sm">Net revenue</span><b>{money(revenue)}</b><em>excludes cancelled orders</em></div>
          <div className="kpi glass"><span className="kpi-ic"><Icon name="bag" /></span><span className="muted-sm">Average order</span><b>{money(avg)}</b><em>{liveOrders.length} live orders</em></div>
          <div className="kpi glass"><span className="kpi-ic"><Icon name="box" /></span><span className="muted-sm">Units sold</span><b>{unitsSold}</b><em>{topSellers.length} different models</em></div>
          <div className="kpi glass"><span className="kpi-ic"><Icon name="x" /></span><span className="muted-sm">Cancelled</span><b>{DB.data.orders.filter((o) => o.status === 'Cancelled').length}</b><em>stock was returned</em></div>
        </div>
        <div className="dash-grid">
          <div className="glass panel span-2"><div className="panel-head"><h3>Monthly revenue</h3></div><BarChart items={monthRev} unit="money" /></div>
          <div className="glass panel"><div className="panel-head"><h3>Revenue by brand</h3></div><BarChart items={byBrand} unit="money" /></div>
          <div className="glass panel"><div className="panel-head"><h3>Payment methods</h3></div><DonutChart parts={byPay} /></div>
          <div className="glass panel span-3">
            <div className="panel-head"><h3>Best sellers</h3></div>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>#</th><th>Product</th><th className="num">Units</th><th className="num">Revenue</th></tr></thead>
                <tbody>
                  {topSellers.length ? topSellers.slice(0, 8).map((t, i) => {
                    const prod = getProduct(t.id);
                    return (
                      <tr key={t.id}>
                        <td>{i + 1}</td>
                        <td>
                          <div className="cell-prod">
                            <span className="thumb" style={{ '--pc': t.hex }}>{prod && <ProductImage product={prod} color={t.hex} />}</span>
                            <b>{t.name}</b>
                          </div>
                        </td>
                        <td className="num">{t.qty}</td>
                        <td className="num"><b>{money(t.revenue)}</b></td>
                      </tr>
                    );
                  }) : <tr><td colSpan="4" className="center muted">No sales yet.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </>
    );
  }

  function renderMessages() {
    const list = DB.data.messages.slice().sort((a, b) => b.created - a.created);
    return (
      <>
        <PageHead eyebrow="Inbox" title="Messages" />
        {list.length ? (
          <div className="stack">
            {list.map((m) => (
              <article key={m.id} className="glass msg">
                <div className="msg-top">
                  <b>{m.name}</b>
                  <span className="muted-sm">{m.contact} · {fmtDateTime(m.created)}</span>
                </div>
                <p>{m.message}</p>
                <div className="row-end">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => { DB.remove('messages', m.id); toast('Message deleted.'); }}>
                    <Icon name="trash" /> Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty">
            <div className="empty-ic"><Icon name="mail" /></div>
            <h3>No messages</h3>
            <p className="muted">Messages from the contact and repair forms appear here.</p>
          </div>
        )}
      </>
    );
  }

  const views = { dashboard: renderDashboard, products: renderProducts, inventory: renderInventory, orders: renderOrders, customers: renderCustomers, reports: renderReports, messages: renderMessages };

  return (
    <section className="container admin-wrap page-pad">
      <aside className="admin-nav glass">
        <div className="an-head"><span className="eyebrow">Admin</span><b>Store manager</b></div>
        {TABS.map(([k, label, ic]) => (
          <Link key={k} to={`/admin/${k}`} className={k === tab ? 'on' : ''}>
            <Icon name={ic} />
            <span>
              {label}
              {k === 'messages' && DB.data.messages.length > 0 && (
                <> <em className="mini-count">{DB.data.messages.length}</em></>
              )}
            </span>
          </Link>
        ))}
        <div className="an-foot">
          <button type="button" className="btn btn-ghost btn-sm btn-block" onClick={resetStore}>
            <Icon name="refresh" /> Reset store data
          </button>
        </div>
      </aside>
      <div className="admin-main">{views[tab]()}</div>
    </section>
  );
}
