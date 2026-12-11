import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { STORE } from '../lib/data.js';
import { Auth, DB, useDB } from '../lib/db.js';
import { money, todayISO, validPhone } from '../lib/util.js';
import Icon from '../components/Icon.jsx';
import { useUI } from '../components/UIContext.jsx';

const SERVICES = [
  { name: 'iPhone screen replacement', price: 35, time: '30–60 min', note: 'Genuine or high-quality display, tested before you leave' },
  { name: 'iPhone battery replacement', price: 25, time: '30 min', note: 'Restores battery health, same-day in most cases' },
  { name: 'Samsung screen replacement', price: 45, time: '60 min', note: 'Galaxy S and A series displays' },
  { name: 'Charging port repair', price: 20, time: '30–45 min', note: 'Fixes slow or loose charging' },
  { name: 'Camera repair', price: 40, time: '45 min', note: 'Front or rear camera module' },
  { name: 'Water damage check', price: 10, time: '20 min', note: 'Inspection and clean-up of liquid damage' },
  { name: 'Apple Watch screen or battery', price: 39, time: '45 min', note: 'Parts and labour, with a 30-day warranty' },
  { name: 'Software and data recovery', price: 8, time: '30 min', note: 'Reset, update and backup support' }
];

const TIMES = ['Morning (9:00 – 12:00)', 'Afternoon (13:00 – 17:00)', 'Evening (17:00 – 20:00)'];

export default function ServicePage() {
  useDB();
  const { toast } = useUI();
  const user = Auth.user();

  const [name, setName] = useState(user ? user.name : '');
  const [phone, setPhone] = useState(user ? user.phone || '' : '');
  const [device, setDevice] = useState('');
  const [service, setService] = useState(SERVICES[0].name);
  const [date, setDate] = useState('');
  const [time, setTime] = useState(TIMES[0]);
  const [note, setNote] = useState('');

  useEffect(() => { document.title = 'Repair service · LYT Store'; }, []);

  const submit = (e) => {
    e.preventDefault();
    const n = name.trim(), ph = phone.trim(), dev = device.trim();
    if (n.length < 2) return toast('Please enter your name.', 'error');
    if (!validPhone(ph)) return toast('Please enter a valid phone number.', 'error');
    if (dev.length < 2) return toast('Please tell us the device.', 'error');
    if (!date) return toast('Please choose a date.', 'error');
    if (date < todayISO()) return toast('Please choose today or a future date.', 'error');
    const text = `REPAIR BOOKING · ${service} · ${dev} · ${date} ${time}${note.trim() ? ' · ' + note.trim() : ''}`;
    DB.insert('messages', { name: n, contact: ph, message: text, created: Date.now() });
    setDevice('');
    setDate('');
    setNote('');
    toast('Booking sent. We will confirm on Telegram or by phone.');
  };

  return (
    <section className="container page-pad">
      <div className="page-head">
        <div>
          <span className="eyebrow">Repair service</span>
          <h1 className="h-xl">Fast, genuine repairs</h1>
          <p className="muted lead-sm">Apple and Samsung repairs by our technicians. Prices are starting prices; we confirm the final cost before we start.</p>
        </div>
        <Link className="btn btn-ghost" to="/contact"><Icon name="pin" /> Visit the store</Link>
      </div>

      <div className="svc-grid">
        {SERVICES.map((s) => (
          <article key={s.name} className="glass svc">
            <span className="cat-ic"><Icon name="refresh" /></span>
            <h3>{s.name}</h3>
            <p className="muted">{s.note}</p>
            <div className="svc-foot">
              <span><b>from {money(s.price)}</b></span>
              <span className="muted-sm"><Icon name="clock" /> {s.time}</span>
            </div>
          </article>
        ))}
      </div>

      <div className="cols-2 section">
        <form className="glass form-card" onSubmit={submit} noValidate>
          <h3>Book a repair</h3>
          <div className="grid-2">
            <label className="field">
              <span>Your name</span>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
            </label>
            <label className="field">
              <span>Phone number</span>
              <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="012 345 678" required autoComplete="tel" />
            </label>
            <label className="field span-2">
              <span>Device</span>
              <input className="input" value={device} onChange={(e) => setDevice(e.target.value)} placeholder="e.g. iPhone 13 Pro, Galaxy A54" required />
            </label>
            <label className="field span-2">
              <span>Repair needed</span>
              <select className="select" value={service} onChange={(e) => setService(e.target.value)}>
                {SERVICES.map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Preferred date</span>
              <input className="input" type="date" min={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} required />
            </label>
            <label className="field">
              <span>Preferred time</span>
              <select className="select" value={time} onChange={(e) => setTime(e.target.value)}>
                {TIMES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label className="field span-2">
              <span>Describe the problem (optional)</span>
              <textarea className="input" rows="3" value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
          </div>
          <button className="btn btn-primary btn-lg" type="submit">Send booking <Icon name="arrow-right" /></button>
        </form>

        <div className="stack">
          <div className="glass info-card">
            <span className="b-ic"><Icon name="shield" /></span>
            <div><b>Genuine parts</b><p className="muted">We use genuine or tested high-quality parts, with a warranty on every repair.</p></div>
          </div>
          <div className="glass info-card">
            <span className="b-ic"><Icon name="clock" /></span>
            <div><b>Most repairs in one visit</b><p className="muted">Many screen and battery repairs are finished while you wait.</p></div>
          </div>
          <div className="glass info-card">
            <span className="b-ic"><Icon name="telegram" /></span>
            <div>
              <b>Track by Telegram</b>
              <p className="muted">
                We confirm your booking and update you on{' '}
                <a className="link-arrow" href={STORE.telegramUrl} target="_blank" rel="noopener noreferrer">{STORE.telegram}</a>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
