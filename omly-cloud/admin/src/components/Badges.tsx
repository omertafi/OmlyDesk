/* Status → badge mappers, so every screen renders statuses identically. */
import type { DeviceStatus, LicenseStatus, UserStatus } from '@/api/types';

export function UserStatusBadge({ status }: { status: UserStatus }) {
  const map: Record<UserStatus, [string, string]> = {
    active: ['badge-success', 'نشط'],
    suspended: ['badge-danger', 'موقوف'],
    pending: ['badge-warn', 'بانتظار التفعيل'],
  };
  const [cls, label] = map[status];
  return <span className={`badge ${cls}`}>{label}</span>;
}

export function DeviceStatusBadge({ status }: { status: DeviceStatus }) {
  const map: Record<DeviceStatus, [string, string]> = {
    online: ['badge-success', 'متصل'],
    offline: ['badge-muted', 'غير متصل'],
    blocked: ['badge-danger', 'محظور'],
  };
  const [cls, label] = map[status];
  return <span className={`badge ${cls}`}>{label}</span>;
}

export function LicenseStatusBadge({ status }: { status: LicenseStatus }) {
  const map: Record<LicenseStatus, [string, string]> = {
    active: ['badge-success', 'مُفعّل'],
    unused: ['badge-info', 'غير مستخدم'],
    expired: ['badge-warn', 'منتهٍ'],
    revoked: ['badge-danger', 'ملغى'],
  };
  const [cls, label] = map[status];
  return <span className={`badge ${cls}`}>{label}</span>;
}
