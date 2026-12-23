/* Blocked devices (الأجهزة المحظورة): only blocked devices, with reason + unblock. */
import { useMemo, useState } from 'react';
import { api } from '@/api';
import type { Device } from '@/api/types';
import { PageHeader } from '@/components/PageHeader';
import { Loading, ErrorState, Empty } from '@/components/States';
import { SearchInput } from '@/components/Toolbar';
import { PlatformCell } from '@/components/DeviceBits';
import { Icon } from '@/components/Icon';
import { useToast } from '@/components/Toast';
import { useAsync } from '@/lib/useAsync';
import { timeAgo } from '@/lib/format';
import '@/components/rowmenu.css';

export function BlockedPage() {
  const toast = useToast();
  const devQ = useAsync(() => api.getDevices());

  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<Device[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const list = rows ?? devQ.data?.items ?? null;
  if (rows === null && devQ.data) setRows(devQ.data.items);

  const blocked = useMemo(() => {
    if (!list) return [];
    const q = query.trim().toLowerCase();
    return list
      .filter((d) => d.status === 'blocked')
      .filter((d) => !q || d.alias.toLowerCase().includes(q) || d.deviceId.includes(q) || d.owner.toLowerCase().includes(q));
  }, [list, query]);

  async function onUnblock(d: Device) {
    setBusyId(d.id);
    try {
      const updated = await api.unblockDevice(d.id);
      setRows((prev) => (prev ? prev.map((x) => (x.id === updated.id ? updated : x)) : prev));
      toast.push('success', `تم رفع الحظر عن ${d.deviceId}`);
    } catch (e) {
      toast.push('error', e instanceof Error ? e.message : 'فشل رفع الحظر');
    } finally { setBusyId(null); }
  }

  return (
    <div className="page">
      <PageHeader title="الأجهزة المحظورة" subtitle="الأجهزة الممنوعة من الاتصال بخوادم OmlyDesk" />

      <div className="toolbar">
        <SearchInput value={query} onChange={setQuery} placeholder="ابحث في المحظورة…" />
        {list && <span className="count-note">{blocked.length} جهاز محظور</span>}
      </div>

      <div className="card">
        {devQ.loading && <Loading />}
        {devQ.error && <ErrorState message={devQ.error} onRetry={devQ.reload} />}
        {list && blocked.length === 0 && <Empty title="لا توجد أجهزة محظورة" hint="كل الأجهزة مسموح لها بالاتصال حاليًا" />}
        {list && blocked.length > 0 && (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>الجهاز</th>
                  <th>المعرّف</th>
                  <th>المالك</th>
                  <th>سبب الحظر</th>
                  <th>حُظر منذ</th>
                  <th className="nowrap">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {blocked.map((d) => (
                  <tr key={d.id}>
                    <td><PlatformCell device={d} /></td>
                    <td><span className="dev-id">{d.deviceId}</span></td>
                    <td className="muted" dir="ltr" style={{ fontSize: 'var(--fs-xs)', textAlign: 'start' }}>{d.owner}</td>
                    <td><span className="block-reason">{d.blockedReason ?? '—'}</span></td>
                    <td className="muted">{timeAgo(d.blockedAt ?? null)}</td>
                    <td>
                      <button className="btn btn-ghost btn-sm" disabled={busyId === d.id} onClick={() => onUnblock(d)}>
                        <Icon name="unlock" size={14} /> رفع الحظر
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
