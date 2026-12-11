/* Cart line item (used in drawer and full cart page) + slide-out CartDrawer. */
import { Link } from 'react-router-dom';
import { FREE_DELIVERY_OVER } from '../lib/data.js';
import { Cart, useDB } from '../lib/db.js';
import { money } from '../lib/util.js';
import { ProductImage } from './Art.jsx';
import Icon from './Icon.jsx';
import { useUI } from './UIContext.jsx';

export function CartLine({ line, compact = false, onNavigate }) {
  const { toast } = useUI();
  const { product: p, item, color, unit, total, unavailable } = line;

  const dec = () => Cart.setQty(item.id, item.quantity - 1);
  const inc = () => {
    const r = Cart.setQty(item.id, item.quantity + 1);
    if (!r.ok && r.error) toast(r.error, 'error');
  };
  const rm = () => Cart.remove(item.id);

  return (
    <div className="cart-line">
      <Link className="cl-art" to={`/product/${p.id}`} style={{ '--pc': color.hex }} onClick={onNavigate}>
        <ProductImage product={p} color={color.hex} />
      </Link>
      <div className="cl-info">
        <Link className="cl-name" to={`/product/${p.id}`} onClick={onNavigate}>{p.name}</Link>
        <span className="muted-sm">{item.storage} · {item.color}</span>
        {unavailable && <span className="st-txt out">Unavailable — please remove</span>}
        <div className="qty">
          <button type="button" onClick={dec} aria-label="Decrease"><Icon name="minus" /></button>
          <span>{item.quantity}</span>
          <button type="button" onClick={inc} disabled={unavailable} aria-label="Increase"><Icon name="plus" /></button>
        </div>
      </div>
      <div className="cl-price">
        <b>{money(total)}</b>
        {item.quantity > 1 && <span className="muted-sm">{money(unit)} each</span>}
        <button type="button" className="link-danger" onClick={rm}>
          <Icon name="trash" />{!compact && ' Remove'}
        </button>
      </div>
    </div>
  );
}

export default function CartDrawer() {
  useDB();
  const { cartOpen, closeCart } = useUI();
  const lines = Cart.lines();
  const count = Cart.count();
  const sub = Cart.subtotal();
  const left = Math.max(0, FREE_DELIVERY_OVER - sub);
  const pct = Math.min(100, (sub / FREE_DELIVERY_OVER) * 100);

  return (
    <>
      <div className={`scrim ${cartOpen ? 'open' : ''}`} onClick={closeCart} />
      <aside className={`drawer glass ${cartOpen ? 'open' : ''}`} aria-label="Shopping cart">
        <div className="drawer-head">
          <h3>Your cart <span className="muted-sm">({count})</span></h3>
          <button type="button" className="icon-btn" onClick={closeCart} aria-label="Close cart"><Icon name="x" /></button>
        </div>
        <div className="drawer-body">
          {lines.length ? (
            <>
              <div className="free-bar">
                {left > 0
                  ? <>Add <b>{money(left)}</b> more for free delivery</>
                  : <><Icon name="check" /> You get free delivery!</>}
                <i><u style={{ width: `${pct}%` }} /></i>
              </div>
              {lines.map((l) => <CartLine key={l.item.id} line={l} compact onNavigate={closeCart} />)}
            </>
          ) : (
            <div className="empty">
              <div className="empty-ic"><Icon name="bag" /></div>
              <h4>Your cart is empty</h4>
              <p className="muted">Find a product you love.</p>
              <Link className="btn btn-primary" to="/products" onClick={closeCart}>Browse shop</Link>
            </div>
          )}
        </div>
        {lines.length > 0 && (
          <div className="drawer-foot">
            <div className="sum-row"><span>Subtotal</span><b>{money(sub)}</b></div>
            <div className="row-gap">
              <Link className="btn btn-ghost" to="/cart" onClick={closeCart}>View cart</Link>
              <Link className="btn btn-primary" to="/checkout" onClick={closeCart}>Checkout</Link>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
