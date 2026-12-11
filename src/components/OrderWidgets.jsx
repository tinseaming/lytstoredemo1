/* Shared order helpers: status pill, delivery timeline, and Telegram payment panel. */
import { STATUSES, STORE } from '../lib/data.js';
import { money, statusClass } from '../lib/util.js';
import Icon from './Icon.jsx';

export function StatusPill({ status }) {
  return <span className={`status ${statusClass(status)}`}>{status}</span>;
}

export function OrderTimeline({ status }) {
  if (status === 'Cancelled') {
    return (
      <div className="timeline cancelled">
        <div className="tl-step on bad"><i><Icon name="x" /></i><span>Cancelled</span></div>
      </div>
    );
  }
  const idx = STATUSES.indexOf(status);
  return (
    <div className="timeline">
      {STATUSES.map((s, i) => (
        <div key={s} className={`tl-step ${i <= idx ? 'on' : ''} ${i === idx ? 'now' : ''}`}>
          <i>{i < idx || (i === idx && status === 'Delivered') ? <Icon name="check" /> : i + 1}</i>
          <span>{s}</span>
        </div>
      ))}
    </div>
  );
}

export function telegramPayUrl(amount, order, items = []) {
  const base = STORE.telegramUrl || 'https://t.me/lytstore';
  if (!order) return base;
  const lines = [
    `Hi ${STORE.name}! I'd like to confirm & pay for my order.`,
    `Order: ${order.code}`,
    `Total: ${money(amount)}`,
    `Name: ${order.customer.name}`,
    `Phone: ${order.customer.phone}`
  ];
  if (items.length) {
    lines.push('Items: ' + items.map((i) => `${i.name} (${i.storage}, ${i.color}) x${i.quantity}`).join(', '));
  }
  return `${base}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function TelegramPayPanel({ amount, reference, order, items }) {
  const url = telegramPayUrl(amount, order, items);
  return (
    <div className="pay-panel">
      <h4>Contact via Telegram</h4>
      <p className="muted">
        {order
          ? 'Message us on Telegram with your order code to complete payment and confirm delivery.'
          : <>Place your order, then message us on Telegram (<b>{STORE.telegram}</b>) to complete payment and confirm delivery.</>}
      </p>
      <dl className="kv">
        <div>
          <dt>Telegram</dt>
          <dd><a className="link-arrow" href={url} target="_blank" rel="noopener noreferrer">{STORE.telegram}</a></dd>
        </div>
        <div><dt>Amount</dt><dd>{money(amount)}</dd></div>
        <div><dt>Reference</dt><dd>{reference}</dd></div>
      </dl>
      {!order && (
        <p className="muted-sm">You will get a direct Telegram link with your order code right after placing the order.</p>
      )}
    </div>
  );
}
