import { ParameterEvaluation } from '../types/water';

interface RadarProfileChartProps {
  evaluations: ParameterEvaluation[];
  title?: string;
  subtitle?: string;
}

export function RadarProfileChart({
  evaluations,
  title = '6-Parameter WHO Compliance Radar',
  subtitle = 'Sub-score profile (0–100) vs WHO ideal outer ring',
}: RadarProfileChartProps) {
  const size = 280;
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = 92;
  const levels = [25, 50, 75, 100];
  const count = evaluations.length;

  const angleFor = (idx: number) => (Math.PI * 2 * idx) / count - Math.PI / 2;

  const pointAt = (idx: number, valuePercent: number) => {
    const angle = angleFor(idx);
    const r = (Math.max(0, Math.min(100, valuePercent)) / 100) * maxRadius;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const dataPolygon = evaluations
    .map((ev, idx) => {
      const pt = pointAt(idx, ev.subScore);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  const whoTargetPolygon = evaluations
    .map((_, idx) => {
      const pt = pointAt(idx, 85);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="bg-white border border-[#DCE8F5] rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
      <div className="mb-2">
        <h3 className="text-sm sm:text-base font-bold text-[#0A2540]">{title}</h3>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>

      <div className="flex items-center justify-center">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="w-full max-w-[270px] h-auto select-none"
          role="img"
          aria-label={title}
        >
          {/* Concentric Hexagonal Rings */}
          {levels.map((lvl) => {
            const pts = evaluations
              .map((_, idx) => {
                const pt = pointAt(idx, lvl);
                return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
              })
              .join(' ');
            return (
              <polygon
                key={lvl}
                points={pts}
                fill="none"
                stroke="#DCE8F5"
                strokeWidth="1"
              />
            );
          })}

          {/* Radial Spokes */}
          {evaluations.map((ev, idx) => {
            const outer = pointAt(idx, 100);
            const labelPos = pointAt(idx, 122);
            return (
              <g key={ev.key}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={outer.x}
                  y2={outer.y}
                  stroke="#DCE8F5"
                  strokeWidth="1"
                />
                <text
                  x={labelPos.x}
                  y={labelPos.y + 3}
                  textAnchor="middle"
                  className="fill-[#0A2540] text-[10px] font-semibold"
                >
                  {ev.shortLabel}
                </text>
              </g>
            );
          })}

          {/* WHO Target Reference Polygon (85+) */}
          <polygon
            points={whoTargetPolygon}
            fill="none"
            stroke="#10B981"
            strokeWidth="1.25"
            strokeDasharray="4 3"
          />

          {/* Sample Data Polygon */}
          <polygon
            points={dataPolygon}
            fill="rgba(2, 132, 199, 0.22)"
            stroke="#0284C7"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />

          {/* Vertex Dots */}
          {evaluations.map((ev, idx) => {
            const pt = pointAt(idx, ev.subScore);
            const dotColor =
              ev.status === 'safe'
                ? '#10B981'
                : ev.status === 'warning'
                  ? '#F59E0B'
                  : '#EF4444';
            return (
              <circle
                key={ev.key}
                cx={pt.x}
                cy={pt.y}
                r="4"
                fill={dotColor}
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
            );
          })}
        </svg>
      </div>

      <div className="flex items-center justify-center gap-4 text-[11px] text-slate-600 pt-1 border-t border-[#EEF4FA]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#0284C7] inline-block" />
          Sample Score
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 border-t border-dashed border-emerald-600 inline-block" />
          WHO Safe Target (85+)
        </span>
      </div>
    </div>
  );
}
