/* Modal form to add or edit a product (supports type, condition, options, colors, specs, image). */
import { useState } from 'react';
import { BRANDS, TYPES, TYPE_LABEL } from '../lib/data.js';
import { DB } from '../lib/db.js';
import Icon from '../components/Icon.jsx';
import { useUI } from '../components/UIContext.jsx';

const SPEC_KEYS = ['Display', 'Chip', 'Camera', 'Battery', 'Memory', 'OS', 'Connectivity'];

export default function ProductFormModal({ product, onDone }) {
  const { toast, closeModal } = useUI();
  const isNew = !product;
  const cats = DB.data.categories;

  const [name, setName] = useState(product ? product.name : '');
  const [type, setType] = useState(product ? product.type || 'phone' : 'phone');
  const [brand, setBrand] = useState(product ? product.brand : 'iPhone');
  const [categoryId, setCategoryId] = useState(product ? product.category_id : (cats[0] ? cats[0].id : 1));
  const [condition, setCondition] = useState(product ? product.condition || '' : '');
  const [price, setPrice] = useState(product ? String(product.price) : '');
  const [oldPrice, setOldPrice] = useState(product && product.oldPrice ? String(product.oldPrice) : '');
  const [stock, setStock] = useState(product ? String(product.stock) : '10');
  const [desc, setDesc] = useState(product ? product.desc || '' : '');
  const [featured, setFeatured] = useState(product ? !!product.featured : false);
  const [isNewFlag, setIsNewFlag] = useState(product ? !!product.isNew : true);
  const [image, setImage] = useState(product ? product.image || null : null);
  const [storages, setStorages] = useState(
    product && product.storages && product.storages.length
      ? product.storages.map((s) => ({ label: s.label, add: String(s.add || 0) }))
      : [{ label: '128GB', add: '0' }]
  );
  const [colors, setColors] = useState(
    product && product.colors && product.colors.length
      ? product.colors.map((c) => ({ name: c.name, hex: c.hex || '#888888' }))
      : [{ name: 'Black', hex: '#2a2b30' }]
  );
  const [specs, setSpecs] = useState(() => {
    const init = {};
    SPEC_KEYS.forEach((k) => { init[k] = (product && product.specs && product.specs[k]) || ''; });
    return init;
  });

  const onFile = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 400 * 1024) {
      toast('Photo is too big. Please use an image under 400 KB.', 'error');
      e.target.value = '';
      return;
    }
    const r = new FileReader();
    r.onload = () => setImage(r.result);
    r.readAsDataURL(file);
  };

  const updateStorage = (idx, key, val) => setStorages((arr) => arr.map((x, i) => (i === idx ? { ...x, [key]: val } : x)));
  const rmStorage = (idx) => {
    if (storages.length <= 1) return toast('Keep at least one option.', 'error');
    setStorages((arr) => arr.filter((_, i) => i !== idx));
  };
  const updateColor = (idx, key, val) => setColors((arr) => arr.map((x, i) => (i === idx ? { ...x, [key]: val } : x)));
  const rmColor = (idx) => {
    if (colors.length <= 1) return toast('Keep at least one colour.', 'error');
    setColors((arr) => arr.filter((_, i) => i !== idx));
  };

  const submit = (e) => {
    e.preventDefault();
    const n = name.trim(), br = brand.trim();
    const pr = Number(price);
    const oldPr = Number(oldPrice) || null;
    const st = Math.max(0, parseInt(stock, 10) || 0);
    const cleanStorages = storages.map((s) => ({ label: s.label.trim(), add: Math.max(0, Number(s.add) || 0) })).filter((s) => s.label);
    const cleanColors = colors.map((c) => ({ name: c.name.trim(), hex: c.hex || '#888888' })).filter((c) => c.name);

    if (!n || !br) return toast('Please enter a name and brand.', 'error');
    if (!(pr > 0)) return toast('Price must be more than 0.', 'error');
    if (!cleanStorages.length || !cleanColors.length) return toast('Add at least one storage/size option and one colour.', 'error');

    const cleanSpecs = {};
    if (product && product.specs) {
      Object.entries(product.specs).forEach(([k, v]) => { if (!SPEC_KEYS.includes(k) && v) cleanSpecs[k] = v; });
    }
    SPEC_KEYS.forEach((k) => { const v = (specs[k] || '').trim(); if (v) cleanSpecs[k] = v; });

    const patch = {
      name: n,
      type,
      brand: br,
      category_id: Number(categoryId),
      condition: condition.trim() || null,
      price: pr,
      oldPrice: oldPr && oldPr > pr ? oldPr : null,
      stock: st,
      featured,
      isNew: isNewFlag,
      storages: cleanStorages,
      colors: cleanColors,
      specs: cleanSpecs,
      desc: desc.trim(),
      image
    };

    if (product) {
      DB.update('products', product.id, patch);
      toast('Changes saved.');
    } else {
      DB.insert('products', { hidden: false, created: Date.now(), ...patch });
      toast('Product added to the store.');
    }
    closeModal();
    if (onDone) onDone();
  };

  return (
    <>
      <h3>{isNew ? 'Add a product' : 'Edit product'}</h3>
      <form className="stack" onSubmit={submit} noValidate>
        <div className="grid-2">
          <label className="field span-2">
            <span>Product name</span>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} />
          </label>
          <label className="field">
            <span>Type</span>
            <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
              {TYPES.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Brand</span>
            <input className="input" list="brandList" value={brand} onChange={(e) => setBrand(e.target.value)} required />
            <datalist id="brandList">{BRANDS.map((b) => <option key={b} value={b} />)}</datalist>
          </label>
          <label className="field">
            <span>Category</span>
            <select className="select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.category_name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Condition (optional)</span>
            <input className="input" value={condition} onChange={(e) => setCondition(e.target.value)} placeholder="Leave blank for New, or e.g. Used · 98%" />
          </label>
          <label className="field">
            <span>Price (USD)</span>
            <input className="input" type="number" min="1" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required />
          </label>
          <label className="field">
            <span>Old price (optional)</span>
            <input className="input" type="number" min="0" step="0.01" value={oldPrice} onChange={(e) => setOldPrice(e.target.value)} />
          </label>
          <label className="field">
            <span>Stock</span>
            <input className="input" type="number" min="0" step="1" value={stock} onChange={(e) => setStock(e.target.value)} required />
          </label>
          <label className="field">
            <span>Photo (optional, PNG/JPG &lt; 400 KB)</span>
            <input className="input" type="file" accept="image/*" onChange={onFile} />
            {image && (
              <button type="button" className="link-danger" onClick={() => setImage(null)} style={{ marginTop: 4 }}>
                <Icon name="trash" /> Remove uploaded photo
              </button>
            )}
          </label>
          <label className="field span-2">
            <span>Description</span>
            <textarea className="input" rows="3" value={desc} onChange={(e) => setDesc(e.target.value)} />
          </label>
        </div>

        <div className="field">
          <span>Storage / size options <em className="muted-sm">(name, extra price)</em></span>
          <div className="dyn">
            {storages.map((s, i) => (
              <div key={i} className="dyn-row">
                <input className="input" value={s.label} onChange={(e) => updateStorage(i, 'label', e.target.value)} placeholder="e.g. 256GB" required />
                <input className="input" type="number" min="0" step="1" value={s.add} onChange={(e) => updateStorage(i, 'add', e.target.value)} placeholder="+$" />
                <button type="button" className="icon-btn sm danger" onClick={() => rmStorage(i)} aria-label="Remove"><Icon name="x" /></button>
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStorages((a) => [...a, { label: '', add: '0' }])}>
            <Icon name="plus" /> Add option
          </button>
        </div>

        <div className="field">
          <span>Colours <em className="muted-sm">(name, colour)</em></span>
          <div className="dyn">
            {colors.map((c, i) => (
              <div key={i} className="dyn-row">
                <input className="input" value={c.name} onChange={(e) => updateColor(i, 'name', e.target.value)} placeholder="Colour name" required />
                <input className="input color-in" type="color" value={c.hex} onChange={(e) => updateColor(i, 'hex', e.target.value)} />
                <button type="button" className="icon-btn sm danger" onClick={() => rmColor(i)} aria-label="Remove"><Icon name="x" /></button>
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setColors((a) => [...a, { name: '', hex: '#888888' }])}>
            <Icon name="plus" /> Add colour
          </button>
        </div>

        <div className="grid-2">
          {SPEC_KEYS.map((k) => (
            <label key={k} className="field">
              <span>{k}</span>
              <input className="input" value={specs[k]} onChange={(e) => setSpecs((s) => ({ ...s, [k]: e.target.value }))} />
            </label>
          ))}
        </div>

        <div className="row-gap">
          <label className="check"><input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} /><span>Featured on home</span></label>
          <label className="check"><input type="checkbox" checked={isNewFlag} onChange={(e) => setIsNewFlag(e.target.checked)} /><span>Mark as New</span></label>
        </div>

        <div className="row-end">
          <button type="button" className="btn btn-ghost" onClick={closeModal}>Cancel</button>
          <button className="btn btn-primary" type="submit"><Icon name="check" /> {isNew ? 'Add product' : 'Save changes'}</button>
        </div>
      </form>
    </>
  );
}
