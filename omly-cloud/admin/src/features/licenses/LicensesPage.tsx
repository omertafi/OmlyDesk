/* Licenses & codes (التراخيص والأكواد): list, filter, copy, generate codes. */
import { useMemo, useState } from 'react';
import { api } from '@/api';
import type { License, LicenseStatus, Plan } from '@/api/types';
import { PageHeader } from '@/components/PageHeader';
import { Loading, ErrorState, Empty } from '@/components/States';
import { SearchInput, SegFilter } from '@/components/Toolbar';
import { LicenseStatusBadge } from '@/components/Badges';
import { Icon } from '@/components/Icon';
import { Modal } from '@/components/Modal';
import { useToast } from '@/components/Toast';
import { useAsync } from '@/lib/useAsync';
import { dateShort } from '@/lib/format';
import '@/components/rowmenu.css';

type Filter = 'all' | LicenseStatus;

export function LicensesPage() {
  const toast = useToast();
  const licQ = useAsync(() => api.getLicenses());
  const plansQ = useAsync(() => api.getPlans());

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [rows, setRows] = useState<License[] | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const list = rows ?? licQ.data?.items ?? null;
  if (rows === null && licQ.data) setRows(licQ.data.items);
  const plans: Plan[] = plansQ.data?.items ?? [];

  const filtered = useMemo(() => {
    if (!list) return [];
    const q = query.trim().toLowerCase();
    return list.filter((l) => {
      const matchQ = !q || l.code.toLowerCase().includes(q) || (l.assignedTo ?? '').toLowerCase().includes(q);
      const matchF = filter === 'all' || l.status === filter;
      return matchQ && matchF;
    });
  }, [list, query, filter]);

  async function copyCode(code: string) {
    try { await navigator.clipboard.writeText(code); toast.push('success', 'تم نسخ الكود'); }
    catch { toast.push('error', 'تعذّر النسخ'); }
  }

  function onCreated(created: License[]) {
    setRows((prev) => (prev ? [...created, ...prev] : created));
    toast.push('success', `تم إنشاء ${created.length} كود ترخيص`);
    setCreateOpen(false);
  }

  return (
    <div className="page">
      <PageHeader
        title="التراخيص والأكواد"
        subtitle="إنشاء أكواد تفعيل OmlyDesk ومتابعة حالتها"
        actions={
          <button className="btn btn-primary" onClick={() => setCreateOpen(true)}>
            <Icon name="plus" size={16} /> إنشاء أكواد
          </button>
        }
      />

      <div className="toolbar">
        <SearchInput value={query} onChange={setQuery} placeholder="ابحث بالكود أو المستخدم…" />
        <SegFilter<Filter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'الكل' },
            { value: 'active', label: 'مُفعّل' },
            { value: 'unused', label: 'غير مستخدم' },
            { value: 'expired', label: 'منتهٍ' },
            { value: 'revoked', label: 'ملغى' },
          ]}
        />
        {list && <span className="count-note">{filtered.length} من {list.length}</span>}
      </div>

      <div className="card">
        {licQ.loading && <Loading />}
        {licQ.error && <ErrorState message={licQ.error} onRetry={licQ.reload} />}
        {list && filtered.length === 0 && <Empty title="لا توجد تراخيص مطابقة" hint="أنشئ أكوادًا جديدة أو عدّل البحث" />}
        {list && filtered.length > 0 && (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>كود الترخيص</th>
                  <th>الباقة</th>
                  <th>الحالة</th>
                  <th>المقاعد</th>
                  <th>مُسند إلى</th>
                  <th>تاريخ الإنشاء</th>
                  <th>ينتهي في</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <span className="code-pill">
                        {l.code}
                        <button className="code-copy" onClick={() => copyCode(l.code)} aria-label="نسخ الكود">
                          <Icon name="copy" size={14} />
                        </button>
                      </span>
                    </td>
                    <td>{l.planName}</td>
                    <td><LicenseStatusBadge status={l.status} /></td>
                    <td>
                      <div className="seats">
                        <span className="seats-label cell-mono">{l.usedSeats} / {l.seats}</span>
                        <span className="seats-bar">
                          <span className="seats-fill" style={{ width: `${l.seats ? (l.usedSeats / l.seats) * 100 : 0}%` }} />
                        </span>
                      </div>
                    </td>
                    <td className="muted" dir="ltr" style={{ fontSize: 'var(--fs-xs)', textAlign: 'start' }}>
                      {l.assignedTo ?? <span className="faint">—</span>}
                    </td>
                    <td className="muted">{dateShort(l.createdAt)}</td>
                    <td className="muted">{l.expiresAt ? dateShort(l.expiresAt) : <span className="faint">دائم</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CreateLicenseModal open={createOpen} plans={plans} onClose={() => setCreateOpen(false)} onCreated={onCreated} />
    </div>
  );
}

function CreateLicenseModal({ open, plans, onClose, onCreated }: {
  open: boolean; plans: Plan[]; onClose: () => void; onCreated: (l: License[]) => void;
}) {
  const toast = useToast();
  const [planId, setPlanId] = useState('');
  const [seats, setSeats] = useState(10);
  const [quantity, setQuantity] = useState(1);
  const [expiresAt, setExpiresAt] = useState('');
  const [busy, setBusy] = useState(false);

  const effectivePlan = planId || plans[0]?.id || '';

  async function submit() {
    if (!effectivePlan) { toast.push('error', 'اختر باقة أولًا'); return; }
    setBusy(true);
    try {
      const created = await api.createLicenses({
        planId: effectivePlan,
        seats: Math.max(1, seats),
        quantity: Math.max(1, quantity),
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      });
      onCreated(created);
    } catch (e) {
      toast.push('error', e instanceof Error ? e.message : 'فشل إنشاء الأكواد');
    } finally { setBusy(false); }
  }

  return (
    <Modal
      open={open}
      title="إنشاء أكواد ترخيص"
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-primary" onClick={submit} disabled={busy}>
            {busy ? 'جارٍ الإنشاء…' : 'إنشاء'}
          </button>
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>إلغاء</button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field">
          <label htmlFor="pl">الباقة</label>
          <select id="pl" className="select" value={effectivePlan} onChange={(e) => setPlanId(e.target.value)}>
            {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="form-row-2">
          <div className="field">
            <label htmlFor="se">عدد المقاعد لكل كود</label>
            <input id="se" className="input" type="number" min={1} value={seats} onChange={(e) => setSeats(Number(e.target.value))} />
          </div>
          <div className="field">
            <label htmlFor="qt">عدد الأكواد</label>
            <input id="qt" className="input" type="number" min={1} max={50} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="ex">تاريخ الانتهاء (اختياري)</label>
          <input id="ex" className="input" type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} dir="ltr" />
        </div>
      </div>
    </Modal>
  );
}
