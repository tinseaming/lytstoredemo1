import { memo, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { STORE, TYPES, TYPE_ICON, TYPE_LABEL } from '../lib/data.js';
import { brands, useDB, visibleProducts } from '../lib/db.js';
import { PhoneArt, ProductImage } from '../components/Art.jsx';
import Icon from '../components/Icon.jsx';
import Pager, { PAGE_SIZE } from '../components/Pager.jsx';
import ProductCard from '../components/ProductCard.jsx';

const SLIDES = [
  { tag: 'New arrivals', title: 'iPhone 16 Pro. Pro performance.', text: 'Titanium design, A18 Pro chip and a pro camera system.', cta: 'Shop phones', to: '/products/phone', cls: 's1' },
  { tag: 'Accessories', title: 'Genuine chargers & cables', text: 'Fast 20W and 60W charging for iPhone and iPad.', cta: 'Shop accessories', to: '/products/accessory', cls: 's2' },
  { tag: 'Repair service', title: 'Screen, battery & more', text: 'Apple and Samsung repairs with a quick turnaround.', cta: 'Book a repair', to: '/service', cls: 's3' }
];

const HeroBanner = memo(function HeroBanner({ cableProd }) {
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setSlide((i) => (i + 1) % SLIDES.length), 5200);
    return () => clearInterval(t);
  }, []);

  function slideVisual(i) {
    if (i === 0) return <PhoneArt brand="iPhone" color="#2a2a2c" view="front" title="iPhone 16 Pro" />;
    if (i === 1 && cableProd) return <ProductImage product={cableProd} color={(cableProd.colors[0] || {}).hex} />;
    return <span className="slide-ic"><Icon name="refresh" /></span>;
  }

  return (
    <div className="banner" aria-roledescription="carousel">
      {SLIDES.map((s, i) => (
        <div key={s.cls} className={`slide ${s.cls} ${i === slide ? 'on' : ''}`}>
          <div className="slide-copy">
            <span className="pill"><i className="dot" /> {s.tag}</span>
            <h1>{s.title}</h1>
            <p>{s.text}</p>
            <Link className="btn btn-light btn-lg" to={s.to}>{s.cta} <Icon name="arrow-right" /></Link>
          </div>
          <div className="slide-art">{slideVisual(i)}</div>
        </div>
      ))}
      <div className="dots">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            type="button"
            className={`dot-b ${i === slide ? 'on' : ''}`}
            onClick={() => setSlide(i)}
            aria-label={`Slide ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
});

export default function HomePage() {
  useDB();
  const [params] = useSearchParams();

  useEffect(() => {
    document.title = 'LYT Store · Phones, watches & accessories in Cambodia';
  }, []);

  const ps = visibleProducts();
  const inStock = (arr) => arr.filter((p) => p.stock > 0);
  const popular = inStock(ps.filter((p) => p.featured)).slice(0, 8);
  const accessories = inStock(ps.filter((p) => p.type === 'accessory')).slice(0, 4);
  const sorted = ps.slice().sort((a, b) => (Number(b.featured) - Number(a.featured)) || (a.id - b.id));
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, parseInt(params.get('page'), 10) || 1));
  const pageItems = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const counts = (t) => ps.filter((p) => p.type === t).length;
  const brandList = brands().slice(0, 4);
  const cableProd = ps.find((x) => x.name.startsWith('60W'));

  return (
    <>
      <section className="container home-top">
        <HeroBanner cableProd={cableProd} />
        <div className="trust-strip">
          <span><Icon name="shield" /> Genuine products</span>
          <span><Icon name="truck" /> Free delivery over $300</span>
          <span><Icon name="send" /> Order &amp; pay via Telegram</span>
          <span><Icon name="telegram" /> Support {STORE.telegram}</span>
        </div>
      </section>

      <section className="container section">
        <div className="cat-grid">
          {TYPES.map((t) => (
            <Link key={t} className="cat-tile glass" to={`/products/${t}`}>
              <span className="cat-ic"><Icon name={TYPE_ICON[t]} /></span>
              <b>{TYPE_LABEL[t]}</b>
              <em>{counts(t)} items</em>
            </Link>
          ))}
          <Link className="cat-tile glass cat-service" to="/service">
            <span className="cat-ic"><Icon name="refresh" /></span>
            <b>Repair</b>
            <em>Apple &amp; Samsung</em>
          </Link>
        </div>
      </section>

      <section className="container section">
        <div className="sec-head">
          <div>
            <span className="eyebrow">Official brands</span>
            <h2>Shop by brand</h2>
          </div>
          <Link className="link-arrow" to="/products">All brands <Icon name="arrow-right" /></Link>
        </div>
        <div className="brand-row">
          {brandList.map((b) => (
            <Link key={b} className="brand-tile glass" to={`/products?brand=${encodeURIComponent(b)}`}>
              <b>{b}</b>
              <span>{ps.filter((p) => p.brand === b).length} products</span>
              <Icon name="arrow-right" />
            </Link>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="sec-head">
          <div>
            <span className="eyebrow">Best sellers</span>
            <h2>Popular products</h2>
          </div>
          <Link className="link-arrow" to="/products">View all <Icon name="arrow-right" /></Link>
        </div>
        <div className="p-grid">{popular.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      </section>

      {accessories.length > 0 && (
        <section className="container section">
          <div className="sec-head">
            <div><h2>Accessories</h2></div>
            <Link className="link-arrow" to="/products/accessory">View all <Icon name="arrow-right" /></Link>
          </div>
          <div className="p-grid">{accessories.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}

      <section className="container section">
        <div className="repair-band glass">
          <div>
            <span className="eyebrow">Repair service</span>
            <h2>Broken screen or weak battery?</h2>
            <p className="muted">Apple and Samsung repairs with genuine parts. Book online and we will confirm your time by Telegram.</p>
          </div>
          <Link className="btn btn-primary btn-lg" to="/service">Book a repair <Icon name="arrow-right" /></Link>
        </div>
      </section>

      <section className="container section" id="all">
        <div className="sec-head">
          <div>
            <span className="eyebrow">Catalog</span>
            <h2>All products</h2>
            <span className="muted-sm">{sorted.length} items · page {page} of {pages}</span>
          </div>
        </div>
        <div className="p-grid">{pageItems.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        <Pager total={sorted.length} page={page} buildUrl={(n) => (n > 1 ? `/?page=${n}` : '/')} />
      </section>

      <section className="container section">
        <div className="bento">
          <div className="bento-tile glass b-wide">
            <span className="b-ic"><Icon name="truck" /></span>
            <h3>Same-day delivery in Phnom Penh</h3>
            <p className="muted">Order before 3 PM for express delivery in Phnom Penh, or 2–3 days nationwide across Cambodia. Free standard delivery on orders over $300.</p>
          </div>
          <div className="bento-tile glass">
            <span className="b-ic"><Icon name="shield" /></span>
            <h3>Official 1-year warranty</h3>
            <p className="muted">100% authentic, factory-sealed devices with full local warranty support.</p>
          </div>
          <div className="bento-tile glass">
            <span className="b-ic"><Icon name="telegram" /></span>
            <h3>Fast Telegram checkout</h3>
            <p className="muted">Confirm your order directly with our team at {STORE.telegram} in minutes.</p>
          </div>
          <div className="bento-tile glass b-wide">
            <span className="b-ic"><Icon name="pin" /></span>
            <h3>Visit our Phnom Penh showroom</h3>
            <p className="muted">Try devices in person or pick up your online order in 2 hours at {STORE.address} ({STORE.hours}).</p>
          </div>
        </div>
      </section>
    </>
  );
}
