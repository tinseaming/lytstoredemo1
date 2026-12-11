import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { deliveryFee } from '../lib/data.js';
import { Cart, useDB } from '../lib/db.js';
import { money } from '../lib/util.js';
import { CartLine } from '../components/CartDrawer.jsx';
import Icon from '../components/Icon.jsx';

export default function CartPage() {
  useDB();
  useEffect(() => { document.title = 'Cart · LYT Store'; }, []);

  const lines = Cart.lines();
  const sub = Cart.subtotal();
  const fee = deliveryFee('standard', sub);
  const hasUnavailable = lines.some((l) => l.unavailable);

  return (
    <section className="container page-pad">
      <div className="page-head">
        <div>
          <span className="eyebrow">Shopping cart</span>
          <h1 className="h-xl">Your cart</h1>
        </div>
      </div>
      {lines.length > 0 ? (
        <div className="cart-grid">
          <div className="glass cart-list">
            {lines.map((l) => <CartLine key={l.item.id} line={l} />)}
          </div>
          <aside className="glass summary">
            <h3>Order summary</h3>
            <div className="sum-row"><span>Subtotal</span><b>{money(sub)}</b></div>
            <div className="sum-row"><span>Delivery (standard)</span><b>{fee ? money(fee) : 'Free'}</b></div>
            <div className="sum-row total"><span>Total</span><b>{money(sub + fee)}</b></div>
            <Link
              className="btn btn-primary btn-lg btn-block"
              to="/checkout"
              aria-disabled={hasUnavailable}
              onClick={(e) => { if (hasUnavailable) e.preventDefault(); }}
            >
              Checkout <Icon name="arrow-right" />
            </Link>
            <Link className="btn btn-ghost btn-block" to="/products">Continue shopping</Link>
            <p className="muted-sm">
              {hasUnavailable
                ? 'Please remove unavailable items before checking out.'
                : 'Delivery options are chosen at checkout. Payment is completed via Telegram.'}
            </p>
          </aside>
        </div>
      ) : (
        <div className="empty">
          <div className="empty-ic"><Icon name="bag" /></div>
          <h3>Your cart is empty</h3>
          <p className="muted">Looks like you haven&apos;t added anything yet.</p>
          <Link className="btn btn-primary" to="/products">Browse shop</Link>
        </div>
      )}
    </section>
  );
}
