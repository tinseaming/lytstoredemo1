/* Pagination component. */
import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';

export const PAGE_SIZE = 12;

export default function Pager({ total, page, buildUrl }) {
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages <= 1) return null;
  const nums = [];
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - page) <= 1) nums.push(n);
    else if (nums[nums.length - 1] !== '…') nums.push('…');
  }
  return (
    <nav className="pager" aria-label="Pages">
      {page > 1
        ? <Link className="pg" to={buildUrl(page - 1)}><Icon name="chevron" /><span>Previous</span></Link>
        : <span className="pg disabled">Previous</span>}
      {nums.map((n, i) => (
        n === '…'
          ? <span key={'d' + i} className="pg dots">…</span>
          : <Link key={n} className={`pg ${n === page ? 'on' : ''}`} to={buildUrl(n)} aria-current={n === page ? 'page' : undefined}>{n}</Link>
      ))}
      {page < pages
        ? <Link className="pg" to={buildUrl(page + 1)}><span>Next</span><Icon name="chevron" /></Link>
        : <span className="pg disabled">Next</span>}
    </nav>
  );
}
