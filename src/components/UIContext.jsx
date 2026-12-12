/* Global UI state: theme, cart drawer, toasts, and confirm/custom modals. */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import Icon from './Icon.jsx';
import { setStorageErrorHandler } from '../lib/db.js';

const UICtx = createContext(null);
export const useUI = () => useContext(UICtx);

let toastSeq = 0;

function readInitialTheme() {
  try { return localStorage.getItem('lytstore_theme') || 'dark'; } catch (e) { return 'dark'; }
}

export function UIProvider({ children }) {
  const [theme, setThemeState] = useState(readInitialTheme);
  const [cartOpen, setCartOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [modal, setModal] = useState(null); // { content, wide }

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('lytstore_theme', theme); } catch (e) {}
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f6f8fa' : '#0b0d12');
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const openCart = useCallback(() => setCartOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);

  const toast = useCallback((msg, type = 'ok') => {
    const id = ++toastSeq;
    setToasts((prev) => [...prev, { id, msg, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  useEffect(() => {
    setStorageErrorHandler((msg) => toast(msg, 'error'));
  }, [toast]);

  const closeModal = useCallback(() => setModal(null), []);
  const openModal = useCallback((content, opts = {}) => setModal({ content, wide: !!opts.wide }), []);

  const confirm = useCallback((title, text, onYes, yesLabel = 'Delete') => {
    openModal(
      <>
        <h3>{title}</h3>
        <p className="muted">{text}</p>
        <div className="row-end">
          <button type="button" className="btn btn-ghost" onClick={closeModal}>Cancel</button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => { closeModal(); onYes(); }}
          >
            {yesLabel}
          </button>
        </div>
      </>
    );
  }, [openModal, closeModal]);

  useEffect(() => {
    const locked = cartOpen || !!modal;
    document.body.classList.toggle('no-scroll', locked);
    return () => document.body.classList.remove('no-scroll');
  }, [cartOpen, modal]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setCartOpen(false);
        setModal(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const value = useMemo(
    () => ({ theme, toggleTheme, cartOpen, openCart, closeCart, toast, openModal, closeModal, confirm }),
    [theme, toggleTheme, cartOpen, openCart, closeCart, toast, openModal, closeModal, confirm]
  );

  return (
    <UICtx.Provider value={value}>
      {children}

      <div className={`modal-root ${modal ? 'open' : ''}`}>
        {modal && (
          <>
            <div className="modal-scrim" onClick={closeModal} />
            <div className={`modal glass ${modal.wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true">
              <button type="button" className="icon-btn modal-x" onClick={closeModal} aria-label="Close">
                <Icon name="x" />
              </button>
              {modal.content}
            </div>
          </>
        )}
      </div>

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type} show`} role="status">
            <span className="toast-ic"><Icon name={t.type === 'error' ? 'alert' : 'check'} /></span>
            <span>{t.msg}</span>
          </div>
        ))}
      </div>
    </UICtx.Provider>
  );
}
