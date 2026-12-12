/* Procedural product illustrations (no photos needed), as React components. */
import { memo, useEffect, useId, useRef } from 'react';

const clamp = (n) => Math.max(0, Math.min(255, n));
const toRgb = (h) => {
  h = String(h || '#444').replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const toHex = (r, g, b) => '#' + [r, g, b].map((v) => clamp(Math.round(v)).toString(16).padStart(2, '0')).join('');
export const shade = (hex, amt) => {
  const [r, g, b] = toRgb(hex);
  return amt >= 0
    ? toHex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt)
    : toHex(r * (1 + amt), g * (1 + amt), b * (1 + amt));
};
const useSvgId = () => 'a' + useId().replace(/[^a-zA-Z0-9]/g, '');

const WALL = {
  iPhone: ['#5b2fd0', '#2b6fff', '#ff5ea8'],
  Samsung: ['#0b6e6a', '#2dd4bf', '#a3e635'],
  Xiaomi: ['#ff7a3d', '#ff3d7f', '#7c3aed'],
  OPPO: ['#0a7d4f', '#22d3ee', '#3b82f6']
};
const FONT = '-apple-system,Segoe UI,Helvetica,Arial,sans-serif';

function Lens({ cx, cy, r }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#0c0d12" stroke="#2f3138" strokeWidth="2" />
      <circle cx={cx} cy={cy} r={r * 0.66} fill="#10162a" stroke="#1f2a4d" strokeWidth="1.2" />
      <circle cx={cx} cy={cy} r={r * 0.34} fill="#1a2c63" />
      <circle cx={cx - r * 0.28} cy={cy - r * 0.3} r={r * 0.14} fill="#fff" opacity=".55" />
    </g>
  );
}

function CameraBlock({ brand, color }) {
  const plate = shade(color, -0.22);
  if (brand === 'iPhone') return (
    <g>
      <rect x="26" y="26" width="90" height="92" rx="24" fill={plate} stroke={shade(color, 0.18)} strokeWidth="1.5" />
      <Lens cx={56} cy={54} r={17} /><Lens cx={56} cy={92} r={17} /><Lens cx={92} cy={73} r={17} />
      <circle cx="94" cy="42" r="5" fill="#fff6d6" opacity=".9" /><circle cx="96" cy="104" r="4" fill="#0c0d12" />
    </g>
  );
  if (brand === 'Samsung') return (
    <g>
      <Lens cx={48} cy={56} r={16} /><Lens cx={48} cy={98} r={16} /><Lens cx={48} cy={140} r={16} />
      <circle cx="84" cy="52" r="4.5" fill="#fff6d6" opacity=".85" /><circle cx="84" cy="70" r="3.5" fill="#0c0d12" />
    </g>
  );
  if (brand === 'Xiaomi') return (
    <g>
      <circle cx="110" cy="98" r="62" fill={plate} stroke={shade(color, 0.2)} strokeWidth="2" />
      <circle cx="110" cy="98" r="54" fill="#0b0c11" />
      <Lens cx={88} cy={76} r={17} /><Lens cx={132} cy={76} r={17} /><Lens cx={88} cy={120} r={17} /><Lens cx={132} cy={120} r={12} />
      <circle cx="110" cy="98" r="5" fill="#222633" />
    </g>
  );
  return (
    <g>
      <circle cx="72" cy="72" r="50" fill={plate} stroke={shade(color, 0.2)} strokeWidth="2" />
      <circle cx="72" cy="72" r="43" fill="#0b0c11" />
      <Lens cx={56} cy={56} r={15} /><Lens cx={56} cy={90} r={15} /><Lens cx={92} cy={73} r={15} />
      <circle cx="94" cy="44" r="4" fill="#fff6d6" opacity=".85" />
    </g>
  );
}

export const PhoneArt = memo(function PhoneArt({ brand = 'iPhone', color = '#2a2a2c', view = 'front', title = '' }) {
  const id = useSvgId();
  const hi = shade(color, 0.28), lo = shade(color, -0.3);
  const w = WALL[brand] || WALL.iPhone;
  const side = shade(color, -0.15);
  return (
    <svg className="phone-svg" viewBox="0 0 220 440" role="img" aria-label={title || brand + ' phone'}>
      <defs>
        <linearGradient id={id + 'b'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={hi} /><stop offset=".5" stopColor={color} /><stop offset="1" stopColor={lo} /></linearGradient>
        <linearGradient id={id + 'w'} x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stopColor={w[0]} /><stop offset=".55" stopColor={w[1]} /><stop offset="1" stopColor={w[2]} /></linearGradient>
        <linearGradient id={id + 's'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".28" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id={id + 'c'}><rect x="19" y="15" width="182" height="410" rx="25" /></clipPath>
      </defs>
      <rect x="10" y="6" width="200" height="428" rx="34" fill={`url(#${id}b)`} stroke={shade(color, 0.35)} strokeOpacity=".55" strokeWidth="1.5" />
      <rect x="5" y="104" width="5" height="32" rx="2" fill={side} /><rect x="5" y="150" width="5" height="32" rx="2" fill={side} />
      <rect x="210" y="132" width="5" height="62" rx="2" fill={side} />
      {view === 'back' ? (
        <g>
          <CameraBlock brand={brand} color={color} />
          <path d="M10 60 L120 6 L210 6 L210 150 Z" fill={`url(#${id}s)`} opacity=".55" />
        </g>
      ) : (
        <g>
          <rect x="16" y="12" width="188" height="416" rx="28" fill="#05060a" />
          <g clipPath={`url(#${id}c)`}>
            <rect x="19" y="15" width="182" height="410" fill={`url(#${id}w)`} />
            <circle cx="60" cy="110" r="90" fill="#fff" opacity=".13" /><circle cx="190" cy="330" r="110" fill="#000" opacity=".16" />
            <text x="110" y="132" textAnchor="middle" fontFamily={FONT} fontSize="46" fontWeight="700" fill="#fff" opacity=".95">9:41</text>
            <text x="110" y="156" textAnchor="middle" fontFamily={FONT} fontSize="12" fill="#fff" opacity=".8">Wednesday, 18 November</text>
            <rect x="34" y="320" width="74" height="58" rx="16" fill="#fff" opacity=".2" /><rect x="118" y="320" width="74" height="58" rx="16" fill="#fff" opacity=".14" />
            <rect x="34" y="388" width="158" height="22" rx="11" fill="#fff" opacity=".12" />
            <rect x="78" y="414" width="64" height="4" rx="2" fill="#fff" opacity=".85" />
            <path d="M19 15 L120 15 L19 160 Z" fill={`url(#${id}s)`} />
          </g>
          {brand === 'iPhone'
            ? <rect x="80" y="26" width="60" height="19" rx="9.5" fill="#000" />
            : <circle cx="110" cy="34" r="6" fill="#000" />}
        </g>
      )}
    </svg>
  );
});

/** Flat body shape used to give the 3D phone some thickness. */
function Silhouette({ color }) {
  return <svg viewBox="0 0 220 440" aria-hidden="true"><rect x="10" y="6" width="200" height="428" rx="34" fill={shade(color, -0.35)} /></svg>;
}

/** Watches, AirPods, AirTags and accessories. */
export const ProductArt = memo(function ProductArt({ product: p, color }) {
  const id = useSvgId();
  const c = color || '#e9e9ee';
  const hi = shade(c, 0.35), lo = shade(c, -0.25);
  const g = `url(#${id}g)`, s = `url(#${id}s)`;
  let body;
  if (p.type === 'watch') {
    body = (<g>
      <rect x="78" y="10" width="64" height="40" rx="12" fill={shade(c, -0.4)} /><rect x="78" y="150" width="64" height="40" rx="12" fill={shade(c, -0.4)} />
      <rect x="88" y="40" width="44" height="120" rx="14" fill={g} stroke={shade(c, -0.3)} strokeWidth="1.5" />
      <circle cx="110" cy="100" r="34" fill="#0b0c11" /><circle cx="110" cy="100" r="30" fill="#111827" />
      <path d="M110 80 V100 L124 108" stroke="#f8fafc" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="110" cy="100" r="34" fill={s} /><rect x="146" y="82" width="5" height="18" rx="2" fill={shade(c, -0.2)} />
    </g>);
  } else if (p.type === 'airpod') {
    body = (<g>
      <ellipse cx="78" cy="88" rx="30" ry="34" fill={g} stroke={shade(c, -0.2)} strokeWidth="1.5" />
      <ellipse cx="142" cy="88" rx="30" ry="34" fill={g} stroke={shade(c, -0.2)} strokeWidth="1.5" />
      <rect x="74" y="110" width="8" height="58" rx="4" fill={shade(c, -0.1)} /><rect x="138" y="110" width="8" height="58" rx="4" fill={shade(c, -0.1)} />
      <ellipse cx="78" cy="88" rx="30" ry="34" fill={s} /><ellipse cx="142" cy="88" rx="30" ry="34" fill={s} />
      <circle cx="78" cy="170" r="2.5" fill="#b8bcc6" /><circle cx="142" cy="170" r="2.5" fill="#b8bcc6" />
    </g>);
  } else if (p.type === 'airtag') {
    body = (<g>
      <circle cx="110" cy="110" r="66" fill={g} stroke={shade(c, -0.2)} strokeWidth="2" />
      <circle cx="110" cy="110" r="66" fill={s} /><circle cx="110" cy="110" r="40" fill="none" stroke={shade(c, -0.2)} strokeWidth="1.5" opacity=".6" />
      <circle cx="110" cy="110" r="10" fill={shade(c, -0.25)} />
      <text x="110" y="200" textAnchor="middle" fontFamily="Inter,Arial" fontSize="11" fill="#7b7f8a">AirTag</text>
    </g>);
  } else if (p.type === 'accessory' && /cable|lightning|pencil|earpod/i.test(p.name)) {
    body = (<g>
      <path d="M30 150 C 70 60, 150 220, 190 70" fill="none" stroke={shade(c, -0.25)} strokeWidth="12" strokeLinecap="round" />
      <path d="M30 150 C 70 60, 150 220, 190 70" fill="none" stroke={shade(c, 0.15)} strokeWidth="4" strokeLinecap="round" opacity=".7" />
      <rect x="16" y="136" width="28" height="28" rx="6" fill={shade(c, -0.15)} /><rect x="176" y="56" width="28" height="28" rx="6" fill={shade(c, -0.15)} />
    </g>);
  } else {
    body = (<g>
      <rect x="58" y="60" width="104" height="96" rx="22" fill={g} stroke={shade(c, -0.2)} strokeWidth="1.5" />
      <rect x="58" y="60" width="104" height="96" rx="22" fill={s} />
      <rect x="88" y="36" width="8" height="26" rx="3" fill="#b8bcc6" /><rect x="124" y="36" width="8" height="26" rx="3" fill="#b8bcc6" />
      <circle cx="110" cy="108" r="12" fill={shade(c, -0.3)} opacity=".5" />
    </g>);
  }
  return (
    <svg className="prod-svg" viewBox="0 0 220 220" role="img" aria-label={p.name || 'product'}>
      <defs>
        <linearGradient id={id + 'g'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={hi} /><stop offset="1" stopColor={lo} /></linearGradient>
        <radialGradient id={id + 's'} cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".6" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>
      {body}
    </svg>
  );
});

/** Photo if uploaded, otherwise the right illustration for the product type. */
export const ProductImage = memo(function ProductImage({ product: p, color, view }) {
  const hex = color || (p.colors[0] || {}).hex;
  if (p.image) return <img className="p-photo" src={p.image} alt={p.name} loading="lazy" decoding="async" />;
  if (p.type && p.type !== 'phone') return <ProductArt product={p} color={hex} />;
  return <PhoneArt brand={p.brand} color={hex} view={view || 'front'} title={p.name} />;
});

/** Layered phone that tilts with the pointer at display refresh rate (120Hz rAF). */
export const Phone3D = memo(function Phone3D({ product: p, color, flip, still }) {
  const ref = useRef(null);
  const rectRef = useRef(null);
  const rafRef = useRef(0);

  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);

  const enter = (e) => {
    if (e.pointerType === 'touch' || !ref.current) return;
    rectRef.current = ref.current.getBoundingClientRect();
  };
  const move = (e) => {
    if (e.pointerType === 'touch' || !ref.current) return;
    const cx = e.clientX, cy = e.clientY;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      if (!ref.current) return;
      const r = rectRef.current || ref.current.getBoundingClientRect();
      const x = (cx - r.left) / r.width - 0.5, y = (cy - r.top) / r.height - 0.5;
      ref.current.style.setProperty('--ry', (x * 26).toFixed(1) + 'deg');
      ref.current.style.setProperty('--rx', (-y * 18).toFixed(1) + 'deg');
      rafRef.current = 0;
    });
  };
  const leave = () => {
    rectRef.current = null;
    if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = 0; }
    if (ref.current) { ref.current.style.setProperty('--ry', '0deg'); ref.current.style.setProperty('--rx', '0deg'); }
  };
  return (
    <div ref={ref} className={`phone3d ${flip ? 'is-back' : ''} ${still ? 'still' : ''}`} onPointerEnter={enter} onPointerMove={move} onPointerLeave={leave}>
      <div className="phone3d-inner">
        <div className="ph-face ph-front"><PhoneArt brand={p.brand} color={color} view="front" title={p.name} /></div>
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="ph-layer" style={{ transform: `translateZ(${-(i + 1) * 1.3}px)` }}><Silhouette color={color} /></div>
        ))}
        <div className="ph-face ph-back"><PhoneArt brand={p.brand} color={color} view="back" title={p.name} /></div>
      </div>
    </div>
  );
});
