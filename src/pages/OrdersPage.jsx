import { useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { paymentLabel } from '../lib/data.js';
import { Auth, Orders, useDB } from '../lib/db.js';
import { fmtDateTime, money } from '../lib/util.js';
import Icon from '../components/Icon.jsx';
import { OrderTimeline, StatusPill } from '../components/OrderWidgets.jsx';
import { useUI } from '../components/UIContext.jsx';

export default function OrdersPage() {
  useDB();
  const { confirm, toast } = useUI();
  const user = Auth.user();

  useEffect(() => { document.title = 'My orders · LYT Store'; }, []);

  const list = user ? Orders.forUser(user.id) : Orders.forGuest();

  if (!user && !list.length) return <Navigate to="/login?next=/orders" replace />;

  const cancelOrder = (id) => {
    confirm(
      'Cancel this order?',
      'The items go back into stock. You can place a new order any time.',
      () => { Orders.setStatus(id, 'Cancelled'); toast('Order cancelled.'); },
      'Cancel order'
    );
  };

  return (
    <section className="container page-pad">
      <div className="page-head">
        <div>
          <span className="eyebrow">Account</span>
          <h1 className="h-xl">My orders</h1>
        </div>
      </div>

      {list.length > 0 ? (
        <div className="stack">
          {list.map((o) => {
            const items = Orders.items(o.id);
            const pay = Orders.payment(o.id);
            const count = items.reduce((s, i) => s + i.quantity, 0);
            return (
              <article key={o.id} className="glass order-card">
                <div className="oc-top">
                  <div>
                    <b>{o.code}</b>
                    <span className="muted-sm">{fmtDateTime(o.created)} · {count} item(s)</span>
                  </div>
                  <div className="oc-right">
                    <StatusPill status={o.status} />
                    <b>{money(o.total)}</b>
                  </div>
                </div>
                <OrderTimeline status={o.status} />
                <div className="oc-items">
                  {items.map((i) => (
                    <span key={i.id} className="oc-item">
                      <i className="dot" style={{ background: i.color_hex }} />
                      {i.name} · {i.storage} × {i.quantity}
                    </span>
                  ))}
                </div>
                <div className="oc-foot">
                  <span className="muted-sm">{paymentLabel(pay.payment_method)} · <StatusPill status={pay.status} /></span>
                  <div className="row-gap">
                    <Link className="btn btn-ghost btn-sm" to={`/order/${o.id}`}><Icon name="eye" /> View invoice</Link>
                    {o.status === 'Processing' && (
                      <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => cancelOrder(o.id)}>
                        Cancel order
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty">
          <div className="empty-ic"><Icon name="package" /></div>
          <h3>No orders yet</h3>
          <p className="muted">When you place an order it will show up here.</p>
          <Link className="btn btn-primary" to="/products">Shop now</Link>
        </div>
      )}
    </section>
  );
}
