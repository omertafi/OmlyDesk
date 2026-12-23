/* Minimal, dependency-free area+line chart for the weekly connections trend.
   Warm single-series styling; axis labels in Arabic. */
import { useId } from 'react';
import type { TrendPoint } from '@/api/types';

export function TrendChart({ data }: { data: TrendPoint[] }) {
  const gid = useId().replace(/:/g, '');
  if (data.length < 2) {
    return <div className="trend trend-empty">لا توجد بيانات كافية بعد</div>;
  }
  const w = 560;
  const h = 170;
  const padX = 8;
  const padY = 16;
  const max = Math.max(...data.map((d) => d.value), 1);
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;

  // In RTL we lay the first point on the inline-start (right) edge.
  const xs = data.map((_, i) => padX + (innerW * i) / (data.length - 1));
  const ys = data.map((d) => padY + innerH - (innerH * d.value) / max);

  const line = xs.map((x, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');
  const area = `${line} L${xs[xs.length - 1].toFixed(1)},${(padY + innerH).toFixed(1)} L${xs[0].toFixed(1)},${(padY + innerH).toFixed(1)} Z`;

  return (
    <div className="trend">
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} role="img" aria-label="اتجاه الاتصالات الأسبوعي" preserveAspectRatio="none">
        <defs>
          <linearGradient id={`g-${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9A7455" stopOpacity="0.20" />
            <stop offset="100%" stopColor="#9A7455" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={padX} x2={w - padX} y1={padY + innerH * f} y2={padY + innerH * f} stroke="#EFE4DB" strokeWidth="1" />
        ))}
        <path d={area} fill={`url(#g-${gid})`} />
        <path d={line} fill="none" stroke="#9A7455" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {xs.map((x, i) => (
          <circle key={i} cx={x} cy={ys[i]} r="3" fill="#FFFFFF" stroke="#9A7455" strokeWidth="2" />
        ))}
      </svg>
      <div className="trend-axis">
        {data.map((d) => (
          <span key={d.label} className="muted">{d.label}</span>
        ))}
      </div>
    </div>
  );
}
