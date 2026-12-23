/* Shared loading / error / empty states for list and page bodies. */
import { Icon } from './Icon';
import './states.css';

export function Loading({ label = 'جارٍ التحميل…' }: { label?: string }) {
  return (
    <div className="state">
      <span className="spinner"><Icon name="spinner" size={22} /></span>
      <p className="muted">{label}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="state">
      <span className="state-ic state-ic-danger"><Icon name="x" size={20} /></span>
      <p>{message}</p>
      {onRetry && <button className="btn btn-ghost btn-sm" onClick={onRetry}>إعادة المحاولة</button>}
    </div>
  );
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="state">
      <span className="state-ic"><Icon name="search" size={20} /></span>
      <p>{title}</p>
      {hint && <p className="muted" style={{ fontSize: 'var(--fs-sm)' }}>{hint}</p>}
    </div>
  );
}
