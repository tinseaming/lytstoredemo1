import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { IN_THE_BOX, LOW_STOCK, STORE, TYPE_LABEL } from '../lib/data.js';
import { Cart, categoryName, discount, getProduct, priceOf, useDB, visibleProducts } from '../lib/db.js';
import { money } from '../lib/util.js';
import { Phone3D, ProductImage } from '../components/Art.jsx';
import Icon from '../components/Icon.jsx';
import ProductCard, { ProductBadge } from '../components/ProductCard.jsx';
import { useUI } from '../components/UIContext.jsx';
import NotFoundPage from './NotFoundPage.jsx';

export default function ProductDetailPage() {
  useDB();
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast, openCart } = useUI();

  const p = getProduct(id);
  const [colorIdx, setColorIdx] = useState(0);
  const [storageIdx, setStorageIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [view, setView] = useState('front');

  // Reset selections when switching products
  useEffect(() => {
    setColorIdx(0);
    setStorageIdx(0);
    setQty(1);
    setView('front');
  }, [id]);

  useEffect(() => {
    if (p && !p.hidden) document.title = `${p.name} · LYT Store`;
  }, [p]);

  if (!p || p.hidden) return <NotFoundPage />;

  const col = p.colors[colorIdx] || p.colors[0] || { hex: '#444', name: '' };
  const st = p.storages[storageIdx] || p.storages[0] || { label: 'Standard', add: 0 };
  const unitPrice = priceOf(p, st.label);
  const disc = discount(p);
  const out = p.stock <= 0;
  const isPhone = !p.type || p.type === 'phone';
  const safeQty = out ? 1 : Math.min(qty, p.stock);
  const typeLabel = TYPE_LABEL[p.type || 'phone'] || 'Products';
  const boxItems = IN_THE_BOX[p.type || 'phone'] || IN_THE_BOX.phone;

  const related = visibleProducts()
    .filter((x) => x.id !== p.id && (x.type === p.type || x.brand === p.brand))
    .sort((a, b) => Number(b.brand === p.brand) - Number(a.brand === p.brand))
    .slice(0, 4);

  const addToCart = () => {
    const r = Cart.add(p.id, safeQty, st.label, col.name);
    if (!r.ok) return toast(r.error, 'error');
    toast(`${safeQty} × ${p.name} added to cart`);
    openCart();
  };

  const buyNow = () => {
    const r = Cart.add(p.id, safeQty, st.label, col.name);
    if (!r.ok) return toast(r.error, 'error');
    navigate('/checkout');
  };

  const directTelegramUrl = `${STORE.telegramUrl}?text=${encodeURIComponent(
    `Hi ${STORE.name}! I'd like to order:\n` +
    `Product: ${p.name}\n` +
    `Option: ${st.label} · ${col.name}\n` +
    `Qty: ${safeQty}\n` +
    `Total: ${money(unitPrice * safeQty)}`
  )}`;

  const incQty = () => {
    if (safeQty < p.stock) setQty(safeQty + 1);
    else toast(`Only ${p.stock} in stock.`, 'error');
  };

  return (
    <section className="container page-pad pd">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link><Icon name="chevron" />
        <Link to={`/products/${p.type || 'phone'}`}>{typeLabel}</Link><Icon name="chevron" />
        <Link to={`/products?brand=${encodeURIComponent(p.brand)}`}>{p.brand}</Link><Icon name="chevron" />
        <span>{p.name}</span>
      </nav>

      <div className="pd-grid">
        <div className="pd-stage glass">
          <div className="pd-glow" style={{ '--pc': col.hex }} />
          <ProductBadge product={p} />
          {p.image ? (
            <div className="pd-photo"><ProductImage product={p} color={col.hex} /></div>
          ) : isPhone ? (
            <Phone3D product={p} color={col.hex} flip={view === 'back'} still />
          ) : (
            <div className="pd-prod"><ProductImage product={p} color={col.hex} /></div>
          )}
          {!p.image && isPhone && (
            <div className="view-toggle">
              <button type="button" className={view === 'front' ? 'on' : ''} onClick={() => setView('front')}>Front</button>
              <button type="button" className={view === 'back' ? 'on' : ''} onClick={() => setView('back')}>Back</button>
            </div>
          )}
          <span className="stage-name">{col.name}</span>
        </div>

        <div className="pd-info">
          <span className="p-brand">{p.brand} · {categoryName(p.category_id)}</span>
          <h1 className="h-xl pd-name">{p.name}</h1>
          <p className="muted">{p.desc}</p>

          <div className="pd-price">
            <b>{money(unitPrice)}</b>
            {p.oldPrice && (
              <>
                <s>{money(p.oldPrice + (unitPrice - p.price))}</s>
                <span className="save-tag">Save {disc}%</span>
              </>
            )}
          </div>

          <div className={`stock-line ${out ? 'out' : p.stock <= LOW_STOCK ? 'low' : 'in'}`}>
            <i />
            {out ? 'Sold out' : p.stock <= LOW_STOCK ? `Only ${p.stock} left in stock` : `In stock · ${p.stock} available`}
          </div>

          {p.storages.length > 1 && (
            <div className="opt">
              <span className="f-title">{p.type === 'watch' ? 'Case size' : p.type === 'phone' ? 'Storage' : 'Option'}</span>
              <div className="chips">
                {p.storages.map((s, i) => (
                  <button key={s.label} type="button" className={`chip lg ${i === storageIdx ? 'on' : ''}`} onClick={() => setStorageIdx(i)}>
                    {s.label}{s.add > 0 && <em>+{money(s.add)}</em>}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="opt">
            <span className="f-title">Colour · <b>{col.name}</b></span>
            <div className="color-pick">
              {p.colors.map((c, i) => (
                <button
                  key={c.name + i}
                  type="button"
                  className={`sw ${i === colorIdx ? 'on' : ''}`}
                  style={{ '--c': c.hex }}
                  onClick={() => setColorIdx(i)}
                  aria-label={c.name}
                  title={c.name}
                />
              ))}
            </div>
          </div>

          <div className="buy-row">
            <div className="qty lg">
              <button type="button" onClick={() => setQty(Math.max(1, safeQty - 1))} disabled={out || safeQty <= 1} aria-label="Decrease">
                <Icon name="minus" />
              </button>
              <span>{safeQty}</span>
              <button type="button" onClick={incQty} disabled={out} aria-label="Increase">
                <Icon name="plus" />
              </button>
            </div>
            <button type="button" className="btn btn-primary btn-lg grow" onClick={addToCart} disabled={out}>
              <Icon name="bag" /> Add to cart
            </button>
            <button type="button" className="btn btn-ghost btn-lg" onClick={buyNow} disabled={out}>
              Buy now
            </button>
          </div>

          {!out && (
            <a className="btn btn-telegram btn-lg btn-block" href={directTelegramUrl} target="_blank" rel="noopener noreferrer">
              <Icon name="telegram" /> Quick order on Telegram ({STORE.telegram})
            </a>
          )}

          <ul className="perks">
            <li><Icon name="truck" /> Same-day delivery in Phnom Penh · 2–3 days nationwide</li>
            <li><Icon name="shield" /> 100% genuine sealed box with official 1-year warranty</li>
            <li>
              <Icon name="send" /> Pay &amp; confirm directly on{' '}
              <a className="link-arrow" href={STORE.telegramUrl} target="_blank" rel="noopener noreferrer">
                Telegram ({STORE.telegram})
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="pd-detail">
        <div className="glass spec-card">
          <h3>Specifications</h3>
          <dl className="specs">
            {Object.entries(p.specs || {}).map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </div>
        <div className="glass spec-card">
          <h3>In the box</h3>
          <ul className="box-list">
            <li><Icon name="check" /> {p.name}</li>
            {boxItems.map((item) => <li key={item}><Icon name="check" /> {item}</li>)}
          </ul>
          {isPhone && <p className="muted-sm">Charger availability depends on the model.</p>}
        </div>
      </div>

      {related.length > 0 && (
        <>
          <div className="sec-head">
            <div>
              <span className="eyebrow">You may also like</span>
              <h2>Related products</h2>
            </div>
          </div>
          <div className="p-grid">{related.map((x) => <ProductCard key={x.id} product={x} />)}</div>
        </>
      )}
    </section>
  );
}
