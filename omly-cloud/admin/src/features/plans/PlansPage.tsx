/* Plans (الخطط): subscription tiers as cards, create/edit via modal. */
import { useState } from 'react';
import { api } from '@/api';
import type { Plan, UpsertPlanRequest } from '@/api/types';
import { PageHeader } from '@/components/PageHeader';
import { Loading, ErrorState } from '@/components/States';
import { Icon } from '@/components/Icon';
import { Modal } from '@/components/Modal';
import { useToast } from '@/components/Toast';
import { useAsync } from '@/lib/useAsync';
import { aed, num } from '@/lib/format';
import './plans.css';

export function PlansPage() {
  const toast = useToast();
  const plansQ = useAsync(() => api.getPlans());
  const [rows, setRows] = useState<Plan[] | null>(null);
  const [editing, setEditing] = useState<Plan | null>(null);
  const [creating, setCreating] = useState(false);

  const list = rows ?? plansQ.data?.items ?? null;
  if (rows === null && plansQ.data) setRows(plansQ.data.items);

  function onSaved(saved: Plan) {
    setRows((prev) => {
      if (!prev) return [saved];
      const exists = prev.some((p) => p.id === saved.id);
      return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [...prev, saved];
    });
    setEditing(null); setCreating(false);
    toast.push('success', 'تم حفظ الباقة');
  }

  return (
    <div className="page">
      <PageHeader
        title="الخطط"
        subtitle="باقات اشتراك OmlyDesk وأسعارها وحدودها"
        actions={
          <button className="btn btn-primary" onClick={() => setCreating(true)}>
            <Icon name="plus" size={16} /> باقة جديدة
          </button>
        }
      />

      {plansQ.loading && <Loading />}
      {plansQ.error && <ErrorState message={plansQ.error} onRetry={plansQ.reload} />}

      {list && (
        <div className="plans-grid">
          {list.map((p) => (
            <article key={p.id} className="card plan-card">
              <div className="plan-head">
                <div>
                  <h3 className="plan-name">{p.name}</h3>
                  <span className={`badge ${p.isPublic ? 'badge-success' : 'badge-muted'}`}>
                    {p.isPublic ? 'ظاهرة للعملاء' : 'مخفية'}
                  </span>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditing(p)}>
                  <Icon name="edit" size={14} /> تعديل
                </button>
              </div>

              <div className="plan-price">
                {p.priceMonthly === 0 ? (
                  <span className="plan-free">مجانية</span>
                ) : (
                  <>
                    <span className="plan-amount num">{aed(p.priceMonthly)}</span>
                    <span className="muted plan-per">/ شهريًا</span>
                  </>
                )}
              </div>

              <div className="plan-meta">
                <div className="plan-meta-item">
                  <span className="muted">الأجهزة</span>
                  <strong className="num">{num(p.maxDevices)}</strong>
                </div>
                <div className="plan-meta-item">
                  <span className="muted">الجلسات المتزامنة</span>
                  <strong className="num">{num(p.maxConcurrent)}</strong>
                </div>
                <div className="plan-meta-item">
                  <span className="muted">المشتركون</span>
                  <strong className="num">{num(p.activeUsers)}</strong>
                </div>
              </div>

              <ul className="plan-features">
                {p.features.map((f, i) => (
                  <li key={i}><Icon name="check" size={14} /> {f}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}

      <PlanModal
        open={creating || editing !== null}
        plan={editing}
        onClose={() => { setEditing(null); setCreating(false); }}
        onSaved={onSaved}
      />
    </div>
  );
}

function PlanModal({ open, plan, onClose, onSaved }: {
  open: boolean; plan: Plan | null; onClose: () => void; onSaved: (p: Plan) => void;
}) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [price, setPrice] = useState(0);
  const [maxDevices, setMaxDevices] = useState(5);
  const [maxConcurrent, setMaxConcurrent] = useState(1);
  const [features, setFeatures] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [busy, setBusy] = useState(false);
  const [lastId, setLastId] = useState<string | null | undefined>(undefined);

  // Sync form when the target plan changes (open or switch).
  if (open && lastId !== (plan?.id ?? null)) {
    setLastId(plan?.id ?? null);
    setName(plan?.name ?? '');
    setPrice(plan?.priceMonthly ?? 0);
    setMaxDevices(plan?.maxDevices ?? 5);
    setMaxConcurrent(plan?.maxConcurrent ?? 1);
    setFeatures((plan?.features ?? []).join('\n'));
    setIsPublic(plan?.isPublic ?? true);
  }
  if (!open && lastId !== undefined) setLastId(undefined);

  async function submit() {
    if (!name.trim()) { toast.push('error', 'أدخل اسم الباقة'); return; }
    setBusy(true);
    const body: UpsertPlanRequest = {
      id: plan?.id,
      name: name.trim(),
      priceMonthly: Math.max(0, price),
      maxDevices: Math.max(1, maxDevices),
      maxConcurrent: Math.max(1, maxConcurrent),
      features: features.split('\n').map((s) => s.trim()).filter(Boolean),
      isPublic,
    };
    try { onSaved(await api.upsertPlan(body)); }
    catch (e) { toast.push('error', e instanceof Error ? e.message : 'فشل حفظ الباقة'); }
    finally { setBusy(false); }
  }

  return (
    <Modal
      open={open}
      title={plan ? `تعديل باقة ${plan.name}` : 'باقة جديدة'}
      onClose={onClose}
      width={520}
      footer={
        <>
          <button className="btn btn-primary" onClick={submit} disabled={busy}>
            {busy ? 'جارٍ الحفظ…' : 'حفظ'}
          </button>
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>إلغاء</button>
        </>
      }
    >
      <div className="form-grid">
        <div className="field">
          <label htmlFor="pn">اسم الباقة</label>
          <input id="pn" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: الاحترافية" />
        </div>
        <div className="form-row-2">
          <div className="field">
            <label htmlFor="pp">السعر الشهري (د.إ)</label>
            <input id="pp" className="input" type="number" min={0} value={price} onChange={(e) => setPrice(Number(e.target.value))} />
          </div>
          <div className="field">
            <label htmlFor="md">الأجهزة القصوى</label>
            <input id="md" className="input" type="number" min={1} value={maxDevices} onChange={(e) => setMaxDevices(Number(e.target.value))} />
          </div>
        </div>
        <div className="form-row-2">
          <div className="field">
            <label htmlFor="mc">الجلسات المتزامنة</label>
            <input id="mc" className="input" type="number" min={1} value={maxConcurrent} onChange={(e) => setMaxConcurrent(Number(e.target.value))} />
          </div>
          <div className="field">
            <label htmlFor="vis">الظهور</label>
            <select id="vis" className="select" value={isPublic ? 'public' : 'hidden'} onChange={(e) => setIsPublic(e.target.value === 'public')}>
              <option value="public">ظاهرة للعملاء</option>
              <option value="hidden">مخفية</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="ft">المزايا (سطر لكل ميزة)</label>
          <textarea id="ft" className="input" style={{ height: 110, padding: '10px 12px', resize: 'vertical' }}
            value={features} onChange={(e) => setFeatures(e.target.value)}
            placeholder={'10 أجهزة\n3 جلسات متزامنة\nدعم ذو أولوية'} />
        </div>
      </div>
    </Modal>
  );
}
