import { useEffect } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { STORE, deliveryLabel, paymentLabel } from '../lib/data.js';
import { Auth, DB, Orders, useDB } from '../lib/db.js';
import { fmtDate, fmtDateTime, money } from '../lib/util.js';
import Icon from '../components/Icon.jsx';
import { OrderTimeline, StatusPill, TelegramPayPanel, telegramPayUrl } from '../components/OrderWidgets.jsx';
import { useUI } from '../components/UIContext.jsx';
import NotFoundPage from './NotFoundPage.jsx';

export default function OrderPage() {
  useDB();
  const { id } = useParams();
  const [params] = useSearchParams();
  const { toast } = useUI();

  const user = Auth.user();
  const orderId = Number(id);
  const o = DB.find('orders', orderId);

  useEffect(() => {
    if (o) document.title = `${o.code} · LYT Store`;
  }, [o]);

  if (!o) return <NotFoundPage />;
  if (!Orders.canView(o)) {
    return !user ? <Navigate to={`/login?next=/order/${orderId}`} replace /> : <NotFoundPage />;
  }

  const items = Orders.items(orderId);
  const pay = Orders.payment(orderId);
  const del = Orders.delivery(orderId);
  const showPay = pay.status === 'Pending' && o.status !== 'Cancelled';
  const isNew = params.get('new') === '1';
  const tgUrl = telegramPayUrl(o.total, o, items);

  const markPaid = () => {
    Orders.markPaid(o.id);
    toast('Payment confirmation submitted. We will verify on Telegram shortly.');
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(o.code);
      toast(`Copied ${o.code}`);
    } catch (e) {
      toast(`Order code: ${o.code}`);
    }
  };

  return (
    <section className="container page-pad">
      {isNew && (
        <div className="success glass">
          <span className="success-ic"><Icon name="check" /></span>
          <div>
            <h2>Thank you, {o.customer.name.split(' ')[0]}!</h2>
            <p className="muted">
              Your order <b>{o.code}</b> has been placed. Contact us on Telegram (
              <a className="link-arrow" href={tgUrl} target="_blank" rel="noopener noreferrer">{STORE.telegram}</a>
              ) to complete payment.
            </p>
          </div>
        </div>
      )}

      <div className="page-head">
        <div>
          <span className="eyebrow">Order</span>
          <h1 className="h-xl">{o.code}</h1>
        </div>
        <div className="head-tools">
          <button type="button" className="btn btn-ghost" onClick={copyCode}>
            <Icon name="tag" /> Copy code
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => window.print()}>
            <Icon name="printer" /> Print invoice
          </button>
          <Link className="btn btn-ghost" to={user && user.role === 'admin' && o.user_id !== user.id ? '/admin/orders' : '/orders'}>
            All orders
          </Link>
        </div>
      </div>

      <div className="glass track-card">
        <div className="track-top">
          <span>Placed {fmtDateTime(o.created)}</span>
          <StatusPill status={o.status} />
        </div>
        <OrderTimeline status={o.status} />
      </div>

      {showPay && (
        <div className="glass form-card pay-now">
          <h3>Complete payment via Telegram</h3>
          <TelegramPayPanel amount={o.total} reference={o.code} order={o} items={items} />
          <div className="row-gap">
            <a className="btn btn-primary" href={tgUrl} target="_blank" rel="noopener noreferrer">
              <Icon name="telegram" /> Contact {STORE.telegram} on Telegram
            </a>
            <button type="button" className="btn btn-ghost" onClick={markPaid}>
              <Icon name="check" /> I&apos;ve sent payment
            </button>
          </div>
        </div>
      )}

      <div className="invoice glass" id="invoice">
        <div className="inv-head">
          <div>
            <div className="brand static">
              <span className="brand-mark"><Icon name="phone" /></span>
              <span>LYT <b>Store</b></span>
            </div>
            <p className="muted-sm">{STORE.address}<br />{STORE.phone} · {STORE.email}</p>
          </div>
          <div className="inv-meta">
            <b>INVOICE</b>
            <span>{o.code}</span>
            <span>{fmtDate(o.created)}</span>
          </div>
        </div>

        <div className="inv-cols">
          <div>
            <h4>Billed to</h4>
            <p>{o.customer.name}<br />{o.customer.phone}<br />{o.customer.email}</p>
          </div>
          <div>
            <h4>Delivery address</h4>
            <p>
              {del.address.street}<br />
              {del.address.province}
              {o.note && <><br /><i>“{o.note}”</i></>}
            </p>
          </div>
          <div>
            <h4>Payment</h4>
            <p>{paymentLabel(pay.payment_method)}<br /><StatusPill status={pay.status} /></p>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Item</th><th>Options</th><th className="num">Qty</th><th className="num">Price</th><th className="num">Total</th></tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <td><b>{i.name}</b></td>
                  <td>{i.storage} · {i.color}</td>
                  <td className="num">{i.quantity}</td>
                  <td className="num">{money(i.price)}</td>
                  <td className="num">{money(i.price * i.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="inv-total">
          <div className="sum-row"><span>Subtotal</span><b>{money(o.subtotal)}</b></div>
          <div className="sum-row"><span>Delivery · {deliveryLabel(o.delivery_method)}</span><b>{o.delivery_fee ? money(o.delivery_fee) : 'Free'}</b></div>
          <div className="sum-row total"><span>Total</span><b>{money(o.total)}</b></div>
        </div>
      </div>

      <div className="row-gap">
        <Link className="btn btn-primary" to="/products">Continue shopping</Link>
      </div>
    </section>
  );
}
