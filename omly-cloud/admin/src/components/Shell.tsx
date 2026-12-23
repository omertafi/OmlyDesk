/* App shell: fixed RTL sidebar + topbar, with the page outlet in between. */
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Icon, type IconName } from './Icon';
import { useAuth } from '@/features/auth/AuthContext';
import { config } from '@/lib/config';
import './shell.css';

interface NavItem { to: string; label: string; icon: IconName; }

const NAV: NavItem[] = [
  { to: '/', label: 'لوحة التحكم', icon: 'dashboard' },
  { to: '/licenses', label: 'التراخيص والأكواد', icon: 'license' },
  { to: '/devices', label: 'الأجهزة', icon: 'devices' },
  { to: '/blocked', label: 'الأجهزة المحظورة', icon: 'blocked' },
  { to: '/users', label: 'المستخدمون', icon: 'users' },
  { to: '/plans', label: 'الخطط', icon: 'plans' },
];

export function Shell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = () => { logout(); navigate('/login', { replace: true }); };
  const initials = (user?.name ?? 'م ن').trim().slice(0, 2);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">O</span>
          <div className="brand-text">
            <span className="brand-name wordmark-latin">OmlyDesk</span>
            <span className="brand-tag">لوحة الإدارة</span>
          </div>
        </div>

        <nav className="nav">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-foot">
          {config.useMocks && <span className="mock-flag">وضع العرض التجريبي</span>}
          <span className="muted" style={{ fontSize: 'var(--fs-xs)' }}>الإصدار 0.1.0</span>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-title">نظام OmlyDesk — الإدارة المركزية</div>
          <div className="topbar-right">
            <div className="who">
              <span className="who-name">{user?.name ?? 'مدير النظام'}</span>
              <span className="who-role muted">مشرف عام</span>
            </div>
            <span className="avatar" aria-hidden="true">{initials}</span>
            <button className="btn btn-ghost btn-sm" onClick={onLogout}>
              <Icon name="logout" size={15} />
              خروج
            </button>
          </div>
        </header>

        <main className="outlet">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
