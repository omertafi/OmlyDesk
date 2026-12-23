/* Formatting helpers — Arabic locale, Latin (Western) digits for clarity. */

const nf = new Intl.NumberFormat('en-US');
const cf = new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

export function num(n: number): string {
  return nf.format(n);
}

export function aed(n: number): string {
  return `${cf.format(n)} د.إ`;
}

/** Relative "time ago" in Arabic for recent timestamps. */
export function timeAgo(iso: string | null): string {
  if (!iso) return '—';
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  const m = Math.round(diff / 60000);
  if (m < 1) return 'الآن';
  if (m < 60) return `منذ ${m} دقيقة`;
  const h = Math.round(m / 60);
  if (h < 24) return `منذ ${h} ساعة`;
  const d = Math.round(h / 24);
  if (d < 30) return `منذ ${d} يوم`;
  return new Date(iso).toLocaleDateString('ar-AE', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function dateShort(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('ar-AE', { day: '2-digit', month: 'short', year: 'numeric' });
}

export const platformLabel: Record<string, string> = {
  windows: 'ويندوز',
  macos: 'ماك',
  linux: 'لينكس',
  android: 'أندرويد',
  ios: 'آيفون',
};
