/* Super-admin sign-in. Password is entered by the operator — never stored
   in code. On success the session token is persisted and we go to the app. */
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { config } from '@/lib/config';
import { useAuth } from './AuthContext';
import './login.css';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from ?? '/';

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر تسجيل الدخول');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card card" onSubmit={onSubmit}>
        <div className="login-brand">
          <span className="brand-mark" aria-hidden="true">O</span>
          <div>
            <div className="brand-name wordmark-latin">OmlyDesk</div>
            <div className="brand-tag muted">لوحة الإدارة المركزية</div>
          </div>
        </div>

        <h1 className="login-title">تسجيل دخول المشرف</h1>
        <p className="muted login-lead">الوصول مخصّص لمشرفي نظام OmlyDesk فقط.</p>

        <div className="field">
          <label htmlFor="email">البريد الإلكتروني</label>
          <input
            id="email" className="input" type="email" autoComplete="username"
            value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@omly.finance" required dir="ltr"
          />
        </div>

        <div className="field">
          <label htmlFor="password">كلمة المرور</label>
          <input
            id="password" className="input" type="password" autoComplete="current-password"
            value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••" required
          />
        </div>

        {error && <div className="login-error"><Icon name="x" size={14} /> {error}</div>}

        <button className="btn btn-primary login-submit" type="submit" disabled={busy}>
          {busy ? 'جارٍ الدخول…' : 'دخول'}
        </button>

        {config.useMocks && (
          <p className="login-hint muted">
            وضع العرض التجريبي مُفعّل — أي بريد وكلمة مرور يفتحان اللوحة.
          </p>
        )}
      </form>
      <p className="login-foot muted">OMLY Accounting &amp; Bookkeeping · أوملي</p>
    </div>
  );
}
