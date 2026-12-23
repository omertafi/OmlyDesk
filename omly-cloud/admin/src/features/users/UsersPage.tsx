/* Users (المستخدمون): list, filter, activate/suspend, assign a plan. */
import { useMemo, useState } from 'react';
import { api } from '@/api';
import type { Plan, User, UserStatus } from '@/api/types';
import { PageHeader } from '@/components/PageHeader';
import { Loading, ErrorState, Empty } from '@/components/States';
import { SearchInput, SegFilter } from '@/components/Toolbar';
import { UserStatusBadge } from '@/components/Badges';
import { Icon } from '@/components/Icon';
import { Modal } from '@/components/Modal';
import { useToast } from '@/components/Toast';
import { useAsync } from '@/lib/useAsync';
import { dateShort, timeAgo } from '@/lib/format';
import '@/components/rowmenu.css';

type Filter = 'all' | UserStatus;

export function UsersPage() {
  const toast = useToast();
  const usersQ = useAsync(() => api.getUsers());
  const plansQ = useAsync(() => api.getPlans());

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [rows, setRows] = useState<User[] | null>(null);
  const [assignFor, setAssignFor] = useState<User | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Local working copy so action results update the row in place.
  const list = rows ?? usersQ.data?.items ?? null;
  if (rows === null && usersQ.data) setRows(usersQ.data.items);

  const plans: Plan[] = plansQ.data?.items ?? [];

  const filtered = useMemo(() => {
    if (!list) return [];
    const q = query.trim().toLowerCase();
    return list.filter((u) => {
      const matchQ = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      const matchF = filter === 'all' || u.status === filter;
      return matchQ && matchF;
    });
  }, [list, query, filter]);

  function patch(updated: User) {
    setRows((prev) => (prev ? prev.map((u) => (u.id === updated.id ? updated : u)) : prev));
  }

  async function onActivate(u: User) {
    setBusyId(u.id);
    try { patch(await api.activateUser(u.id)); toast.push('success', `تم تفعيل ${u.name}`); }
    catch (e) { toast.push('error', e instanceof Error ? e.message : 'فشل التفعيل'); }
    finally { setBusyId(null); }
  }
  async function onSuspend(u: User) {
    setBusyId(u.id);
    try { patch(await api.suspendUser(u.id)); toast.push('success', `تم إيقاف ${u.name}`); }
    catch (e) { toast.push('error', e instanceof Error ? e.message : 'فشل الإيقاف'); }
    finally { setBusyId(null); }
  }
  async function onAssign(planId: string) {
    if (!assignFor) return;
    setBusyId(assignFor.id);
    try {
      const updated = await api.assignPlan(assignFor.id, planId);
      patch(updated);
      toast.push('success', `تم ربط ${updated.name} بباقة ${updated.planName}`);
      setAssignFor(null);
    } catch (e) {
      toast.push('error', e instanceof Error ? e.message : 'فشل تغيير الباقة');
    } finally { setBusyId(null); }
  }

  return (
    <div className="page">
      <PageHeader title="المستخدمون" subtitle="إدارة حسابات مستخدمي OmlyDesk وباقاتهم" />

      <div className="toolbar">
        <SearchInput value={query} onChange={setQuery} placeholder="ابحث بالاسم أو البريد…" />
        <SegFilter<Filter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'الكل' },
            { value: 'active', label: 'نشط' },
            { value: 'suspended', label: 'موقوف' },
            { value: 'pending', label: 'بانتظار' },
          ]}
        />
        {list && <span className="count-note">{filtered.length} من {list.length}</span>}
      </div>

      <div className="card">
        {usersQ.loading && <Loading />}
        {usersQ.error && <ErrorState message={usersQ.error} onRetry={usersQ.reload} />}
        {list && filtered.length === 0 && <Empty title="لا يوجد مستخدمون مطابقون" hint="جرّب تعديل البحث أو عامل التصفية" />}
        {list && filtered.length > 0 && (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>المستخدم</th>
                  <th>الباقة</th>
                  <th>الحالة</th>
                  <th>الأجهزة</th>
                  <th>انضم في</th>
                  <th>آخر نشاط</th>
                  <th className="nowrap">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="user-cell">
                        <span className="user-av" aria-hidden="true">{u.name.slice(0, 1)}</span>
                        <div>
                          <div className="user-name">{u.name}</div>
                          <div className="muted" dir="ltr" style={{ fontSize: 'var(--fs-xs)' }}>{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{u.planName ?? <span className="faint">—</span>}</td>
                    <td><UserStatusBadge status={u.status} /></td>
                    <td className="cell-mono">{u.devicesCount}</td>
                    <td className="muted">{dateShort(u.createdAt)}</td>
                    <td className="muted">{timeAgo(u.lastSeenAt)}</td>
                    <td>
                      <div className="row-actions">
                        <button className="btn btn-ghost btn-sm" disabled={busyId === u.id} onClick={() => setAssignFor(u)}>
                          <Icon name="plans" size={14} /> الباقة
                        </button>
                        {u.status === 'active' ? (
                          <button className="btn btn-danger btn-sm" disabled={busyId === u.id} onClick={() => onSuspend(u)}>
                            <Icon name="ban" size={14} /> إيقاف
                          </button>
                        ) : (
                          <button className="btn btn-ghost btn-sm" disabled={busyId === u.id} onClick={() => onActivate(u)}>
                            <Icon name="check" size={14} /> تفعيل
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={assignFor !== null}
        title={assignFor ? `تغيير باقة ${assignFor.name}` : ''}
        onClose={() => setAssignFor(null)}
      >
        <p className="muted" style={{ marginTop: 0, fontSize: 'var(--fs-sm)' }}>اختر الباقة الجديدة لهذا المستخدم:</p>
        <div className="plan-choices">
          {plans.map((p) => (
            <button
              key={p.id}
              className={`plan-choice${assignFor?.planId === p.id ? ' on' : ''}`}
              disabled={busyId === assignFor?.id}
              onClick={() => onAssign(p.id)}
            >
              <div>
                <div className="plan-choice-name">{p.name}</div>
                <div className="muted" style={{ fontSize: 'var(--fs-xs)' }}>{p.maxDevices} جهاز · {p.maxConcurrent} جلسة</div>
              </div>
              {assignFor?.planId === p.id && <Icon name="check" size={16} />}
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
