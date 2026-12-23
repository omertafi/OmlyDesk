/* Devices (الأجهزة): all registered OmlyDesk devices, filter and block. */
import { useMemo, useState } from 'react';
import { api } from '@/api';
import type { Device, DeviceStatus } from '@/api/types';
import { PageHeader } from '@/components/PageHeader';
import { Loading, ErrorState, Empty } from '@/components/States';
import { SearchInput, SegFilter } from '@/components/Toolbar';
import { DeviceStatusBadge } from '@/components/Badges';
import { PlatformCell } from '@/components/DeviceBits';
import { Icon } from '@/components/Icon';
import { Modal } from '@/components/Modal';
import { useToast } from '@/components/Toast';
import { useAsync } from '@/lib/useAsync';
import { timeAgo } from '@/lib/format';
import '@/components/rowmenu.css';

type Filter = 'all' | DeviceStatus;

export function DevicesPage() {
  const toast = useToast();
  const devQ = useAsync(() => api.getDevices());

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [rows, setRows] = useState<Device[] | null>(null);
  const [blockFor, setBlockFor] = useState<Device | null>(null);
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const list = rows ?? devQ.data?.items ?? null;
  if (rows === null && devQ.data) setRows(devQ.data.items);

  const filtered = useMemo(() => {
    if (!list) return [];
    const q = query.trim().toLowerCase();
    return list.filter((d) => {
      const matchQ = !q || d.alias.toLowerCase().includes(q) || d.deviceId.includes(q) || d.owner.toLowerCase().includes(q);
      const matchF = filter === 'all' || d.status === filter;
      return matchQ && matchF;
    });
  }, [list, query, filter]);

  function patch(updated: Device) {
    setRows((prev) => (prev ? prev.map((d) => (d.id === updated.id ? updated : d)) : prev));
  }

  async function confirmBlock() {
    if (!blockFor) return;
    setBusyId(blockFor.id);
    try {
      patch(await api.blockDevice(blockFor.id, reason.trim()));
      toast.push('success', `تم حظر الجهاز ${blockFor.deviceId}`);
      setBlockFor(null); setReason('');
    } catch (e) {
      toast.push('error', e instanceof Error ? e.message : 'فشل الحظر');
    } finally { setBusyId(null); }
  }

  return (
    <div className="page">
      <PageHeader title="الأجهزة" subtitle="جميع أجهزة OmlyDesk المسجّلة وحالة اتصالها" />

      <div className="toolbar">
        <SearchInput value={query} onChange={setQuery} placeholder="ابحث بالاسم أو المعرّف أو المالك…" />
        <SegFilter<Filter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'الكل' },
            { value: 'online', label: 'متصل' },
            { value: 'offline', label: 'غير متصل' },
            { value: 'blocked', label: 'محظور' },
          ]}
        />
        {list && <span className="count-note">{filtered.length} من {list.length}</span>}
      </div>

      <div className="card">
        {devQ.loading && <Loading />}
        {devQ.error && <ErrorState message={devQ.error} onRetry={devQ.reload} />}
        {list && filtered.length === 0 && <Empty title="لا توجد أجهزة مطابقة" hint="جرّب تعديل البحث أو عامل التصفية" />}
        {list && filtered.length > 0 && (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>الجهاز</th>
                  <th>المعرّف</th>
                  <th>المالك</th>
                  <th>الحالة</th>
                  <th>عنوان IP</th>
                  <th>آخر اتصال</th>
                  <th className="nowrap">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((d) => (
                  <tr key={d.id}>
                    <td><PlatformCell device={d} /></td>
                    <td><span className="dev-id">{d.deviceId}</span></td>
                    <td className="muted" dir="ltr" style={{ fontSize: 'var(--fs-xs)', textAlign: 'start' }}>{d.owner}</td>
                    <td><DeviceStatusBadge status={d.status} /></td>
                    <td className="cell-mono muted" dir="ltr" style={{ textAlign: 'start' }}>{d.ip ?? '—'}</td>
                    <td className="muted">{timeAgo(d.lastConnectAt)}</td>
                    <td>
                      {d.status === 'blocked' ? (
                        <span className="muted" style={{ fontSize: 'var(--fs-xs)' }}>—</span>
                      ) : (
                        <button className="btn btn-danger btn-sm" disabled={busyId === d.id} onClick={() => setBlockFor(d)}>
                          <Icon name="ban" size={14} /> حظر
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={blockFor !== null}
        title="حظر جهاز"
        onClose={() => { setBlockFor(null); setReason(''); }}
        footer={
          <>
            <button className="btn btn-danger" onClick={confirmBlock} disabled={busyId === blockFor?.id} style={{ background: 'var(--danger)', color: '#fff', borderColor: 'var(--danger)' }}>
              {busyId === blockFor?.id ? 'جارٍ الحظر…' : 'تأكيد الحظر'}
            </button>
            <button className="btn btn-ghost" onClick={() => { setBlockFor(null); setReason(''); }}>إلغاء</button>
          </>
        }
      >
        {blockFor && (
          <>
            <p style={{ marginTop: 0 }}>
              سيتم منع الجهاز <span className="dev-id">{blockFor.deviceId}</span> «{blockFor.alias}» من الاتصال بخوادم OmlyDesk.
            </p>
            <div className="field">
              <label htmlFor="rsn">سبب الحظر</label>
              <input id="rsn" className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="مثال: نشاط مشبوه / طلب المالك" />
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
