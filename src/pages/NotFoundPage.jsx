import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';

export default function NotFoundPage() {
  useEffect(() => { document.title = 'Not found · LYT Store'; }, []);
  return (
    <section className="container narrow center page-pad">
      <div className="empty">
        <div className="empty-ic"><Icon name="alert" /></div>
        <h2>Page not found</h2>
        <p className="muted">The page you are looking for does not exist.</p>
        <Link className="btn btn-primary" to="/">Back to home</Link>
      </div>
    </section>
  );
}
