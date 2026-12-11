import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DELIVERY, PAYMENTS, PROVINCES, deliveryFee } from '../lib/data.js';
import { Auth, Cart, Orders, useDB } from '../lib/db.js';
import { money, validEmail, validPhone } from '../lib/util.js';
import { ProductImage } from '../components/Art.jsx';
import Icon from '../components/Icon.jsx';
import { TelegramPayPanel } from '../components/OrderWidgets.jsx';
import { useUI } from '../components/UIContext.jsx';

export default function CheckoutPage() {
  useDB();
  const navigate = useNavigate();
  const { toast } = useUI();
  const user = Auth.user();
  const lines = Cart.lines();

  const [name, setName] = useState(user ? user.name : '');
  const [phone, setPhone] = useState(user ? user.phone || '' : '');
  const [email, setEmail] = useState(user ? user.email : '');
  const [province, setProvince] = useState(PROVINCES[0]);
  const [street, setStreet] = useState('');
  const [note, setNote] = useState('');
  const [delivery, setDelivery] = useState('standard');

  useEffect(() => { document.title = 'Checkout · LYT Store'; }, []);

  useEffect(() => {
    if (user) {
      setName((v) => v || user.name);
      setPhone((v) => v || user.phone || '');
      setEmail((v) => v || user.email);
    }
  }, [user]);

  if (!lines.length) {
    return (
      <section className="container narrow page-pad">
        <div className="empty">
          <div className="empty-ic"><Icon name="bag" /></div>
          <h3>Your cart is empty</h3>
          <Link className="btn btn-primary" to="/products">Browse shop</Link>
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="container narrow page-pad">
        <div className="glass gate">
          <div className="empty-ic"><Icon name="user" /></div>
          <h2>Sign in to continue</h2>
          <p className="muted">Create a free account or sign in to place your order and track your delivery.</p>
          <div className="row-gap">
            <Link className="btn btn-primary" to="/login?next=/checkout">Sign in</Link>
            <Link className="btn btn-ghost" to="/register?next=/checkout">Create account</Link>
          </div>
        </div>
      </section>
    );
  }

  const sub = Cart.subtotal();
  const fee = deliveryFee(delivery, sub);
  const total = sub + fee;

  const submit = (e) => {
    e.preventDefault();
    const n = name.trim(), ph = phone.trim(), em = email.trim(), st = street.trim();
    if (n.length < 2) return toast('Please enter your name.', 'error');
    if (!validPhone(ph)) return toast('Please enter a valid Cambodian phone number (e.g. 012 345 678).', 'error');
    if (!validEmail(em)) return toast('Please enter a valid email.', 'error');
    if (delivery !== 'pickup' && st.length < 4) return toast('Please enter your delivery address.', 'error');
    const res = Orders.place({
      customer: { name: n, phone: ph, email: em },
      address: { province: delivery === 'pickup' ? 'Phnom Penh' : province, street: delivery === 'pickup' ? 'Store pickup' : st },
      deliveryMethod: delivery,
      note: note.trim()
    });
    if (!res.ok) return toast(res.error, 'error');
    toast('Order placed. Contact us on Telegram to complete payment!');
    navigate(`/order/${res.order.id}?new=1`);
  };

  return (
    <section className="container page-pad">
      <div className="page-head">
        <div>
          <span className="eyebrow">Checkout</span>
          <h1 className="h-xl">Almost there</h1>
        </div>
      </div>

      <form className="cart-grid" onSubmit={submit} noValidate>
        <div className="stack">
          <div className="glass form-card">
            <h3><span className="step-n sm">1</span> Customer information</h3>
            <div className="grid-2">
              <label className="field">
                <span>Full name</span>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
              </label>
              <label className="field">
                <span>Phone number</span>
                <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="012 345 678" required autoComplete="tel" />
              </label>
              <label className="field span-2">
                <span>Email</span>
                <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
              </label>
            </div>
          </div>

          <div className="glass form-card">
            <h3><span className="step-n sm">2</span> Delivery</h3>
            <div className="radio-grid" role="radiogroup" aria-label="Delivery method">
              {Object.entries(DELIVERY).map(([k, d]) => {
                const df = deliveryFee(k, sub);
                return (
                  <label key={k} className={`radio-card ${k === delivery ? 'on' : ''}`}>
                    <input type="radio" name="delivery" value={k} checked={k === delivery} onChange={() => setDelivery(k)} />
                    <span className="rc-ic"><Icon name={k === 'pickup' ? 'pin' : k === 'express' ? 'zap' : 'truck'} /></span>
                    <span><b>{d.label}</b><em>{d.note}</em></span>
                    <b className="rc-price">{df ? money(df) : 'Free'}</b>
                  </label>
                );
              })}
            </div>
            {delivery !== 'pickup' && (
              <div className="grid-2">
                <label className="field">
                  <span>Province / city</span>
                  <select className="select" value={province} onChange={(e) => setProvince(e.target.value)}>
                    {PROVINCES.map((x) => <option key={x} value={x}>{x}</option>)}
                  </select>
                </label>
                <label className="field">
                  <span>Street, house no., sangkat</span>
                  <input className="input" value={street} onChange={(e) => setStreet(e.target.value)} placeholder="Street 271, Sangkat Tuol Tumpung" required autoComplete="street-address" />
                </label>
              </div>
            )}
            <label className="field">
              <span>Note for the courier (optional)</span>
              <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. call before arriving" />
            </label>
          </div>

          <div className="glass form-card">
            <h3><span className="step-n sm">3</span> Payment</h3>
            <div className="radio-grid" role="radiogroup" aria-label="Payment method">
              <label className="radio-card on">
                <input type="radio" name="payment" value="telegram" checked readOnly />
                <span className="rc-ic"><Icon name="telegram" /></span>
                <span><b>{PAYMENTS.telegram.label}</b><em>{PAYMENTS.telegram.note}</em></span>
              </label>
            </div>
            <TelegramPayPanel amount={total} reference="Shown after you place your order" />
          </div>
        </div>

        <aside className="glass summary sticky">
          <h3>Order summary</h3>
          {lines.map((l) => (
            <div key={l.item.id} className="mini-line">
              <span className="mini-art" style={{ '--pc': l.color.hex }}>
                <ProductImage product={l.product} color={l.color.hex} />
              </span>
              <div>
                <b>{l.product.name}</b>
                <span className="muted-sm">{l.item.storage} · {l.item.color} × {l.item.quantity}</span>
              </div>
              <b>{money(l.total)}</b>
            </div>
          ))}
          <div className="sum-row"><span>Subtotal</span><b>{money(sub)}</b></div>
          <div className="sum-row"><span>Delivery</span><b>{fee ? money(fee) : 'Free'}</b></div>
          <div className="sum-row total"><span>Total</span><b>{money(total)}</b></div>
          <button className="btn btn-primary btn-lg btn-block" type="submit">
            Place order <Icon name="arrow-right" />
          </button>
          <p className="muted-sm">By placing your order you agree to our terms. You will confirm and pay via Telegram.</p>
        </aside>
      </form>
    </section>
  );
}
