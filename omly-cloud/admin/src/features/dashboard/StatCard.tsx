/* KPI tile for the dashboard. Icon chip + value + label + optional delta. */
import { Icon, type IconName } from '@/components/Icon';

interface StatCardProps {
  icon: IconName;
  label: string;
  value: string;
  tone?: 'accent' | 'success' | 'danger' | 'info';
  delta?: { dir: 'up' | 'down'; text: string };
  sub?: string;
}

export function StatCard({ icon, label, value, tone = 'accent', delta, sub }: StatCardProps) {
  return (
    <div className="card stat-card">
      <div className={`stat-chip tone-${tone}`}>
        <Icon name={icon} size={18} />
      </div>
      <div className="stat-body">
        <span className="stat-label muted">{label}</span>
        <span className="stat-value num">{value}</span>
        <div className="stat-foot">
          {delta && (
            <span className={`stat-delta ${delta.dir === 'up' ? 'up' : 'down'}`}>
              <Icon name={delta.dir === 'up' ? 'arrow-up' : 'arrow-down'} size={13} />
              {delta.text}
            </span>
          )}
          {sub && <span className="muted stat-sub">{sub}</span>}
        </div>
      </div>
    </div>
  );
}
