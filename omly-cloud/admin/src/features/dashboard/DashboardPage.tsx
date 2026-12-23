/* Dashboard (لوحة التحكم): KPIs, weekly connections trend, recent activity. */
import { api } from '@/api';
import { PageHeader } from '@/components/PageHeader';
import { Loading, ErrorState } from '@/components/States';
import { Icon, type IconName } from '@/components/Icon';
import { useAsync } from '@/lib/useAsync';
import { aed, num, timeAgo } from '@/lib/format';
import { StatCard } from './StatCard';
import { TrendChart } from './TrendChart';
import type { ActivityItem } from '@/api/types';
import './dashboard.css';

const activityIcon: Record<ActivityItem['kind'], IconName> = {
  login: 'users', block: 'ban', unblock: 'unlock', license: 'license', signup: 'plus', connect: 'devices',
};

export function DashboardPage() {
  const { data, loading, error, reload } = useAsync(() => api.getStats());

  return (
    <div className="page">
      <PageHeader title="لوحة التحكم" subtitle="نظرة عامة على نشاط نظام OmlyDesk" />

      {loading && <Loading />}
      {error && <ErrorState message={error} onRetry={reload} />}

      {data && (
        <>
          <div className="stat-grid">
            <StatCard icon="users" label="إجمالي المستخدمين" value={num(data.totalUsers)} tone="accent" sub={`${num(data.activeUsers)} نشط`} />
            <StatCard icon="online" label="الأجهزة المتصلة الآن" value={num(data.onlineDevices)} tone="success" sub={`من ${num(data.totalDevices)} جهاز`} />
            <StatCard icon="license" label="التراخيص المُفعّلة" value={num(data.activeLicenses)} tone="info" sub={`${num(data.unusedLicenses)} غير مستخدم`} />
            <StatCard icon="plans" label="الإيراد الشهري" value={aed(data.monthlyRevenue)} tone="accent" delta={{ dir: 'up', text: '٨٪' }} />
          </div>

          <div className="dash-grid">
            <section className="card dash-chart">
              <div className="dash-card-head">
                <div>
                  <h3>اتجاه الاتصالات</h3>
                  <p className="muted dash-card-sub">عدد الجلسات خلال الأسبوع الحالي</p>
                </div>
                <span className="badge badge-muted">آخر ٧ أيام</span>
              </div>
              <TrendChart data={data.connectionsTrend} />
            </section>

            <section className="card dash-activity">
              <div className="dash-card-head">
                <h3>النشاط الأخير</h3>
              </div>
              <ul className="activity-list">
                {data.recentActivity.map((a) => (
                  <li key={a.id} className="activity-item">
                    <span className="activity-ic"><Icon name={activityIcon[a.kind]} size={15} /></span>
                    <div className="activity-text">
                      <span>{a.text}</span>
                      <span className="muted activity-time">{timeAgo(a.at)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {data.blockedDevices > 0 && (
            <div className="dash-alert card">
              <span className="dash-alert-ic"><Icon name="shield" size={18} /></span>
              <span>
                هناك <strong className="num">{num(data.blockedDevices)}</strong> جهاز محظور حاليًا — راجع صفحة الأجهزة المحظورة.
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
