import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { TYPES, TYPE_ICON, TYPE_LABEL } from '../lib/data.js';
import { brands, useDB, visibleProducts } from '../lib/db.js';
import { money } from '../lib/util.js';
import Icon from '../components/Icon.jsx';
import Pager, { PAGE_SIZE } from '../components/Pager.jsx';
import ProductCard from '../components/ProductCard.jsx';

const PRICE_CHIPS = [
  ['Under $300', '', '300'],
  ['$300 – $800', '300', '800'],
  ['$800 +', '800', '']
];

const SORTS = [
  ['featured', 'Featured'],
  ['price-asc', 'Price: low to high'],
  ['price-desc', 'Price: high to low'],
  ['newest', 'Newest'],
  ['name', 'Name A–Z']
];

export default function ProductsPage() {
  useDB();
  const { type: rawType = '' } = useParams();
  const type = TYPES.includes(rawType) ? rawType : '';
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const q = params.get('q') || '';
  const selectedBrands = (params.get('brand') || '').split(',').filter(Boolean);
  const min = params.get('min') || '';
  const max = params.get('max') || '';
  const selectedStorages = (params.get('storage') || '').split(',').filter(Boolean);
  const stockOnly = params.get('stock') === '1';
  const dealsOnly = params.get('deals') === '1';
  const sort = params.get('sort') || 'featured';
  const rawPage = Math.max(1, parseInt(params.get('page'), 10) || 1);

  const title = type ? TYPE_LABEL[type] : 'All products';

  useEffect(() => {
    document.title = `${title} · LYT Store`;
  }, [title]);

  const updateParams = (patch, resetPage = true) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => {
      if (v === '' || v === false || v == null || (Array.isArray(v) && !v.length)) next.delete(k);
      else if (Array.isArray(v)) next.set(k, v.join(','));
      else next.set(k, v === true ? '1' : String(v));
    });
    if (resetPage) next.delete('page');
    setParams(next, { replace: true });
  };

  const all = visibleProducts();
  const scoped = type ? all.filter((p) => p.type === type) : all;
  const allBrands = brands();

  const storageOptions = useMemo(() => {
    const set = [...new Set(scoped.flatMap((p) => (p.storages || []).map((s) => s.label)))];
    return set.sort((a, b) => {
      const numA = (parseInt(a, 10) || 0) * (/TB/i.test(a) ? 1000 : 1);
      const numB = (parseInt(b, 10) || 0) * (/TB/i.test(b) ? 1000 : 1);
      return numA - numB || a.localeCompare(b);
    });
  }, [scoped]);

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const list = scoped.filter((p) => {
      if (ql && !(p.name + ' ' + p.brand).toLowerCase().includes(ql)) return false;
      if (selectedBrands.length && !selectedBrands.includes(p.brand)) return false;
      if (min !== '' && p.price < Number(min)) return false;
      if (max !== '' && p.price > Number(max)) return false;
      if (selectedStorages.length && !(p.storages || []).some((s) => selectedStorages.includes(s.label))) return false;
      if (stockOnly && p.stock <= 0) return false;
      if (dealsOnly && !p.oldPrice) return false;
      return true;
    });
    const by = {
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
      newest: (a, b) => b.created - a.created,
      name: (a, b) => a.name.localeCompare(b.name),
      featured: (a, b) => (Number(b.featured) - Number(a.featured)) || (a.id - b.id)
    };
    return list.slice().sort(by[sort] || by.featured);
  }, [scoped, q, selectedBrands, min, max, selectedStorages, stockOnly, dealsOnly, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(rawPage, pages);
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const toggleBrand = (b) => {
    const next = selectedBrands.includes(b) ? selectedBrands.filter((x) => x !== b) : [...selectedBrands, b];
    updateParams({ brand: next });
  };
  const toggleStorage = (s) => {
    const next = selectedStorages.includes(s) ? selectedStorages.filter((x) => x !== s) : [...selectedStorages, s];
    updateParams({ storage: next });
  };
  const clearAll = () => setParams(new URLSearchParams(), { replace: true });

  const buildPageUrl = (n) => {
    const next = new URLSearchParams(params);
    if (n > 1) next.set('page', String(n)); else next.delete('page');
    const qs = next.toString();
    return `/products${type ? '/' + type : ''}${qs ? '?' + qs : ''}`;
  };

  const hasFilters = q || selectedBrands.length || min !== '' || max !== '' || selectedStorages.length || stockOnly || dealsOnly;

  return (
    <section className="container page-pad">
      <div className="page-head">
        <div>
          <span className="eyebrow">Shop</span>
          <h1 className="h-xl">{title}</h1>
        </div>
        <div className="head-tools">
          <span className="muted">{filtered.length} item{filtered.length === 1 ? '' : 's'}</span>
          <select className="select" value={sort} onChange={(e) => updateParams({ sort: e.target.value === 'featured' ? '' : e.target.value })} aria-label="Sort">
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <button type="button" className="btn btn-ghost btn-sm filter-toggle" onClick={() => setFiltersOpen((v) => !v)}>
            <Icon name="sliders" /> Filters
          </button>
        </div>
      </div>

      <div className="cat-pills">
        <Link className={`cat-pill ${type === '' ? 'on' : ''}`} to="/products"><Icon name="grid" /> All</Link>
        {TYPES.map((t) => (
          <Link key={t} className={`cat-pill ${type === t ? 'on' : ''}`} to={`/products/${t}`}>
            <Icon name={TYPE_ICON[t]} /> {TYPE_LABEL[t]}
          </Link>
        ))}
      </div>

      <div className="shop-grid">
        {filtersOpen && <div className="filter-scrim" onClick={() => setFiltersOpen(false)} />}
        <aside className={`filters glass ${filtersOpen ? 'open' : ''}`}>
          <div className="filter-head">
            <b>Filters</b>
            <button type="button" className="icon-btn sm" onClick={() => setFiltersOpen(false)} aria-label="Close filters">
              <Icon name="x" />
            </button>
          </div>
          <div className="f-group">
            <label className="f-title" htmlFor="fq">Search</label>
            <input id="fq" className="input" type="search" value={q} onChange={(e) => updateParams({ q: e.target.value })} placeholder="Name or brand" />
          </div>

          <div className="f-group">
            <span className="f-title">Brand</span>
            {allBrands.map((b) => {
              const cnt = scoped.filter((p) => p.brand === b).length;
              if (!cnt && !selectedBrands.includes(b)) return null;
              return (
                <label key={b} className="check">
                  <input type="checkbox" checked={selectedBrands.includes(b)} onChange={() => toggleBrand(b)} />
                  <span>{b}</span>
                  <em>{cnt}</em>
                </label>
              );
            })}
          </div>

          <div className="f-group">
            <span className="f-title">Price (USD)</span>
            <div className="price-row">
              <input className="input" type="number" min="0" placeholder="Min" value={min} onChange={(e) => updateParams({ min: e.target.value })} aria-label="Minimum price" />
              <span>–</span>
              <input className="input" type="number" min="0" placeholder="Max" value={max} onChange={(e) => updateParams({ max: e.target.value })} aria-label="Maximum price" />
            </div>
            <div className="chips">
              {PRICE_CHIPS.map(([l, a, b]) => (
                <button
                  key={l}
                  type="button"
                  className={`chip ${min === a && max === b ? 'on' : ''}`}
                  onClick={() => updateParams({ min: a, max: b })}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          {storageOptions.length > 1 && (
            <div className="f-group">
              <span className="f-title">Storage / size</span>
              <div className="chips">
                {storageOptions.map((s) => (
                  <button key={s} type="button" className={`chip ${selectedStorages.includes(s) ? 'on' : ''}`} onClick={() => toggleStorage(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="f-group">
            <label className="check">
              <input type="checkbox" checked={stockOnly} onChange={(e) => updateParams({ stock: e.target.checked })} />
              <span>In stock only</span>
            </label>
            <label className="check">
              <input type="checkbox" checked={dealsOnly} onChange={(e) => updateParams({ deals: e.target.checked })} />
              <span>Deals only</span>
            </label>
          </div>

          <button type="button" className="btn btn-ghost btn-block" onClick={clearAll} disabled={!hasFilters}>
            Clear all filters
          </button>
        </aside>

        <div>
          {hasFilters && (
            <div className="chips applied">
              {selectedBrands.map((b) => (
                <button key={'b' + b} type="button" className="chip on" onClick={() => toggleBrand(b)}>{b} <Icon name="x" /></button>
              ))}
              {selectedStorages.map((s) => (
                <button key={'s' + s} type="button" className="chip on" onClick={() => toggleStorage(s)}>{s} <Icon name="x" /></button>
              ))}
              {(min !== '' || max !== '') && (
                <button type="button" className="chip on" onClick={() => updateParams({ min: '', max: '' })}>
                  {min !== '' ? money(min) : '$0'} – {max !== '' ? money(max) : 'any'} <Icon name="x" />
                </button>
              )}
              {dealsOnly && <button type="button" className="chip on" onClick={() => updateParams({ deals: false })}>Deals <Icon name="x" /></button>}
              {stockOnly && <button type="button" className="chip on" onClick={() => updateParams({ stock: false })}>In stock <Icon name="x" /></button>}
              {q && <button type="button" className="chip on" onClick={() => updateParams({ q: '' })}>“{q}” <Icon name="x" /></button>}
            </div>
          )}

          <div className="p-grid">
            {pageItems.length > 0 ? (
              pageItems.map((p) => <ProductCard key={p.id} product={p} />)
            ) : (
              <div className="empty wide">
                <div className="empty-ic"><Icon name="search" /></div>
                <h4>No products match</h4>
                <p className="muted">Try removing a filter or searching for another name.</p>
                <button type="button" className="btn btn-ghost" onClick={clearAll}>Clear filters</button>
              </div>
            )}
          </div>
          <Pager total={filtered.length} page={page} buildUrl={buildPageUrl} />
        </div>
      </div>
    </section>
  );
}
