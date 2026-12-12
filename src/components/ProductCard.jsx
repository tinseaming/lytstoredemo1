/* Shared product card, badges, and stock indicators. */
import { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import { LOW_STOCK } from '../lib/data.js';
import { Cart, discount } from '../lib/db.js';
import { money } from '../lib/util.js';
import { ProductImage } from './Art.jsx';
import Icon from './Icon.jsx';
import { useUI } from './UIContext.jsx';

export function ProductBadge({ product: p }) {
  const d = discount(p);
  if (p.stock <= 0) return <span className="badge badge-out">Sold out</span>;
  if (d) return <span className="badge badge-deal">-{d}%</span>;
  if (p.isNew) return <span className="badge badge-new">New</span>;
  return null;
}

export function ConditionPill({ product: p }) {
  if (p.condition) return <span className="cond">{p.condition}</span>;
  return <span className="cond cond-new">New</span>;
}

export function StockText({ product: p }) {
  if (p.stock <= 0) return <span className="st-txt out">Out of stock</span>;
  if (p.stock <= LOW_STOCK) return <span className="st-txt low">Only {p.stock} left</span>;
  return <span className="st-txt">{p.stock} in stock</span>;
}

const ProductCard = memo(function ProductCard({ product: p }) {
  const { toast } = useUI();
  const [pop, setPop] = useState(false);
  const col = p.colors[0] || { name: 'Default', hex: '#444' };

  const quickAdd = () => {
    const r = Cart.add(p.id, 1, (p.storages[0] || {}).label || 'Standard', col.name);
    if (!r.ok) return toast(r.error, 'error');
    toast(`${p.name} added to cart`);
    setPop(true);
    setTimeout(() => setPop(false), 500);
  };

  return (
    <article className={`p-card ${p.stock <= 0 ? 'is-out' : ''}`} style={{ '--pc': col.hex }}>
      <Link className="p-media" to={`/product/${p.id}`} aria-label={p.name}>
        <ProductBadge product={p} />
        <ConditionPill product={p} />
        <div className="p-art"><ProductImage product={p} color={col.hex} /></div>
      </Link>
      <div className="p-body">
        <span className="p-brand">{p.brand}</span>
        <h3 className="p-name"><Link to={`/product/${p.id}`}>{p.name}</Link></h3>
        <div className="p-meta">
          <StockText product={p} />
          {p.colors.length > 1 && (
            <span className="swatches">
              {p.colors.slice(0, 4).map((c, i) => (
                <i key={i} style={{ background: c.hex }} title={c.name} />
              ))}
            </span>
          )}
        </div>
        <div className="p-foot">
          <div className="p-price">
            <b>{money(p.price)}</b>
            {p.oldPrice && <s>{money(p.oldPrice)}</s>}
          </div>
          <button
            type="button"
            className={`icon-btn add-btn ${pop ? 'pop' : ''}`}
            onClick={quickAdd}
            aria-label={`Add ${p.name} to cart`}
            disabled={p.stock <= 0}
          >
            <Icon name="plus" />
          </button>
        </div>
      </div>
    </article>
  );
});

export default ProductCard;
