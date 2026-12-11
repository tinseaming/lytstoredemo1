/* Lightweight SVG charts for the admin dashboard (no chart library needed). */
import { useId } from 'react';
import { money } from '../lib/util.js';

const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0);

export function LineChart({ values, labels }) {
  const id = 'lc' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const W = 640, H = 220, pad = 28;
  const max = Math.max(1, ...values), n = values.length;
  const pts = values.map((v, i) => [pad + (i * (W - pad * 2)) / Math.max(1, n - 1), H - pad - (v / max) * (H - pad * 2)]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = d + ` L ${pts[n - 1][0].toFixed(1)} ${H - pad} L ${pts[0][0].toFixed(1)} ${H - pad} Z`;

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Revenue over time">
      <defs>
        <linearGradient id={id + 'a'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--accent-primary)" stopOpacity=".4" />
          <stop offset="1" stopColor="var(--accent-primary)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id + 'l'} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#38bdf8" />
          <stop offset="1" stopColor="#2dd4bf" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((t) => {
        const y = H - pad - t * (H - pad * 2);
        return <line key={t} x1={pad} x2={W - pad} y1={y} y2={y} className="gl" />;
      })}
      <path d={area} fill={`url(#${id}a)`} />
      <path d={d} className="line" stroke={`url(#${id}l)`} />
      {pts.map((p, i) => (
        <circle key={i} cx={p[0].toFixed(1)} cy={p[1].toFixed(1)} r={values[i] ? 3.5 : 2} className="dot">
          <title>{labels[i]}: {money(values[i])}</title>
        </circle>
      ))}
      {labels.map((l, i) => (
        (i % Math.ceil(n / 7) === 0 || i === n - 1) ? (
          <text key={i} x={pts[i][0].toFixed(1)} y={H - 6} textAnchor="middle">{l}</text>
        ) : null
      ))}
    </svg>
  );
}

export function BarChart({ items, unit }) {
  if (!items.length) return <p className="muted">No data yet.</p>;
  const W = 640, H = 240, pad = 34;
  const max = Math.max(1, ...items.map((x) => x.value));
  const bw = (W - pad * 2) / items.length;
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Bar chart">
      {items.map((it, i) => {
        const h = (it.value / max) * (H - pad * 2);
        const x = pad + i * bw + bw * 0.18;
        const w = bw * 0.64;
        const y = H - pad - h;
        return (
          <g key={it.label + i}>
            <rect x={x.toFixed(1)} y={y.toFixed(1)} width={w.toFixed(1)} height={Math.max(2, h).toFixed(1)} rx="8" className="bar" style={{ '--d': `${i * 60}ms` }}>
              <title>{it.label}: {unit === 'money' ? money(it.value) : it.value}</title>
            </rect>
            <text x={(x + w / 2).toFixed(1)} y={H - 12} textAnchor="middle">{it.short || it.label}</text>
            <text x={(x + w / 2).toFixed(1)} y={(y - 6).toFixed(1)} textAnchor="middle" className="val">
              {it.value ? (unit === 'money' ? '$' + Math.round(it.value) : it.value) : ''}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function DonutChart({ parts }) {
  const totalRaw = sum(parts, (p) => p.value);
  const total = Math.max(1, totalRaw);
  const R = 58, C = 2 * Math.PI * R;
  const colors = ['#38bdf8', '#2dd4bf', '#a78bfa', '#f472b6', '#fbbf24'];
  let off = 0;

  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 180 180" className="donut" role="img" aria-label="Breakdown">
        <circle r={R} cx="90" cy="90" fill="none" stroke="var(--line)" strokeWidth="22" />
        {parts.map((p, i) => {
          const len = (p.value / total) * C;
          const dashOffset = -off;
          off += len;
          if (!p.value) return null;
          return (
            <circle
              key={p.label + i}
              r={R}
              cx="90"
              cy="90"
              fill="none"
              stroke={colors[i % colors.length]}
              strokeWidth="22"
              strokeDasharray={`${len.toFixed(2)} ${C.toFixed(2)}`}
              strokeDashoffset={dashOffset.toFixed(2)}
              transform="rotate(-90 90 90)"
            >
              <title>{p.label}: {p.value}</title>
            </circle>
          );
        })}
      </svg>
      <ul className="legend">
        {parts.map((p, i) => (
          <li key={p.label + i}>
            <i style={{ background: colors[i % colors.length] }} />
            <span>{p.label}</span>
            <b>{p.value}</b>
            <em>{totalRaw ? Math.round((p.value / total) * 100) : 0}%</em>
          </li>
        ))}
      </ul>
    </div>
  );
}
