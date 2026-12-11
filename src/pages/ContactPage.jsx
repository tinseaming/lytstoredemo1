import { useEffect, useState } from 'react';
import { STORE } from '../lib/data.js';
import { DB } from '../lib/db.js';
import Icon from '../components/Icon.jsx';
import { useUI } from '../components/UIContext.jsx';

export default function ContactPage() {
  const { toast } = useUI();
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => { document.title = 'Contact · LYT Store'; }, []);

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim() || !contact.trim() || message.trim().length < 5) {
      return toast('Please fill in all fields (message at least 5 characters).', 'error');
    }
    DB.insert('messages', { name: name.trim(), contact: contact.trim(), message: message.trim(), created: Date.now() });
    setName('');
    setContact('');
    setMessage('');
    toast('Message sent. We will get back to you soon!');
  };

  return (
    <section className="container page-pad">
      <div className="page-head">
        <div>
          <span className="eyebrow">Contact</span>
          <h1 className="h-xl">We&apos;re here to help</h1>
        </div>
      </div>

      <div className="contact-grid">
        <div className="stack">
          <div className="glass info-card">
            <span className="b-ic"><Icon name="pin" /></span>
            <div><b>Visit the store</b><p className="muted">{STORE.address}</p></div>
          </div>
          <div className="glass info-card">
            <span className="b-ic"><Icon name="phone" /></span>
            <div><b>Call us</b><p className="muted"><a href={`tel:${STORE.phoneLink}`}>{STORE.phone}</a></p></div>
          </div>
          <div className="glass info-card">
            <span className="b-ic"><Icon name="mail" /></span>
            <div><b>Email</b><p className="muted"><a href={`mailto:${STORE.email}`}>{STORE.email}</a></p></div>
          </div>
          <div className="glass info-card">
            <span className="b-ic"><Icon name="telegram" /></span>
            <div>
              <b>Telegram</b>
              <p className="muted">
                <a className="link-arrow" href={STORE.telegramUrl} target="_blank" rel="noopener noreferrer">{STORE.telegram}</a>
              </p>
            </div>
          </div>
          <div className="glass info-card">
            <span className="b-ic"><Icon name="clock" /></span>
            <div><b>Opening hours</b><p className="muted">{STORE.hours}</p></div>
          </div>
        </div>

        <form className="glass form-card" onSubmit={submit} noValidate>
          <h3>Send us a message</h3>
          <label className="field">
            <span>Your name</span>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label className="field">
            <span>Email, phone, or Telegram</span>
            <input className="input" value={contact} onChange={(e) => setContact(e.target.value)} required />
          </label>
          <label className="field">
            <span>Message</span>
            <textarea className="input" rows="5" value={message} onChange={(e) => setMessage(e.target.value)} required placeholder="Which product are you interested in?" />
          </label>
          <button className="btn btn-primary btn-lg" type="submit">Send message <Icon name="arrow-right" /></button>
        </form>
      </div>
    </section>
  );
}
