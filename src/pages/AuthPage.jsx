import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Auth, useDB } from '../lib/db.js';
import { validEmail, validPhone } from '../lib/util.js';
import { useUI } from '../components/UIContext.jsx';

export default function AuthPage({ mode = 'login' }) {
  useDB();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useUI();

  const reg = mode === 'register';
  const next = params.get('next') || '';
  const user = Auth.user();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => { document.title = `${reg ? 'Create account' : 'Sign in'} · LYT Store`; }, [reg]);

  if (user) return <Navigate to={next || '/'} replace />;

  const submit = (e) => {
    e.preventDefault();
    if (reg) {
      if (name.trim().length < 2) return toast('Please enter your name.', 'error');
      if (!validPhone(phone)) return toast('Please enter a valid Cambodian phone number.', 'error');
      if (!validEmail(email)) return toast('Please enter a valid email.', 'error');
      if (password.length < 6) return toast('Password must be at least 6 characters.', 'error');
      const r = Auth.register({ name, email, phone, password });
      if (!r.ok) return toast(r.error, 'error');
      toast('Account created. Welcome!');
      navigate(next || '/');
    } else {
      const r = Auth.login(email, password);
      if (!r.ok) return toast(r.error, 'error');
      toast(`Welcome back, ${r.user.name.split(' ')[0]}!`);
      navigate(next || (r.user.role === 'admin' ? '/admin' : '/'));
    }
  };

  return (
    <section className="container narrow page-pad">
      <div className="glass auth-card">
        <span className="eyebrow">{reg ? 'Create account' : 'Welcome back'}</span>
        <h1 className="h-xl">{reg ? 'Join LYT Store' : 'Sign in'}</h1>
        <form className="stack" onSubmit={submit} noValidate>
          {reg && (
            <>
              <label className="field">
                <span>Full name</span>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
              </label>
              <label className="field">
                <span>Phone number</span>
                <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="012 345 678" required autoComplete="tel" />
              </label>
            </>
          )}
          <label className="field">
            <span>Email</span>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete={reg ? 'new-password' : 'current-password'}
              placeholder={reg ? 'At least 6 characters' : ''}
            />
          </label>
          <button className="btn btn-primary btn-lg btn-block" type="submit">
            {reg ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <p className="muted center">
          {reg ? 'Already have an account?' : 'New here?'}{' '}
          <Link to={`/${reg ? 'login' : 'register'}${next ? '?next=' + encodeURIComponent(next) : ''}`}>
            {reg ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
        {!reg && (
          <div className="demo-box">
            <b>Demo accounts</b>
            <span>Admin: admin@lytstore.com · admin123</span>
            <span>Customer: sokha@example.com · demo123</span>
          </div>
        )}
      </div>
    </section>
  );
}
