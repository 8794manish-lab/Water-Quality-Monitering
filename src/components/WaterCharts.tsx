import { useMemo, useState } from 'react';
import { ParameterKey, WaterSampleRecord } from '../types/water';
import { PARAMETER_RULE_SPECS } from '../utils/waterAnalysisEngine';

type ChartMetric = 'overallScore' | ParameterKey;

const METRIC_OPTIONS: Array<{
  key: ChartMetric;
  label: string;
  unit: string;
  whoLimit?: number;
  whoLabel?: string;
}> = [
  { key: 'overallScore', label: 'Quality Score', unit: '/100', whoLimit: 80, whoLabel: 'WHO Safe (80+)' },
  { key: 'ph', label: 'pH', unit: 'pH', whoLimit: 8.5, whoLabel: 'WHO Upper (8.5)' },
  { key: 'turbidity', label: 'Turbidity', unit: 'NTU', whoLimit: 1.0, whoLabel: 'WHO Ideal (1.0)' },
  { key: 'dissolvedOxygen', label: 'DO', unit: 'mg/L', whoLimit: 6.0, whoLabel: 'WHO Floor (6.0)' },
  { key: 'tds', label: 'TDS', unit: 'mg/L', whoLimit: 500, whoLabel: 'WHO Limit (500)' },
  { key: 'conductivity', label: 'EC', unit: 'µS/cm', whoLimit: 400, whoLabel: 'WHO Ref (400)' },
  { key: 'temperature', label: 'Temp', unit: '°C', whoLimit: 25, whoLabel: 'Ideal Max (25°C)' },
];

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function WaterCharts({ samples }: { samples: WaterSampleRecord[] }) {
  const [selectedMetric, setSelectedMetric] = useState<ChartMetric>('overallScore');
  const [activePointIndex, setActivePointIndex] = useState<number | null>(null);

  const chronological = useMemo(() => {
    return [...samples]
      .sort((a, b) => a.collectedAt.localeCompare(b.collectedAt))
      .slice(-12);
  }, [samples]);

  const metricMeta =
    METRIC_OPTIONS.find((m) => m.key === selectedMetric) || METRIC_OPTIONS[0];

  const values = chronological.map((s) => Number(s[selectedMetric]));
  const rawMin = values.length > 0 ? Math.min(...values) : 0;
  const rawMax = values.length > 0 ? Math.max(...values, metricMeta.whoLimit ?? 0) : 100;
  const minVal = selectedMetric === 'overallScore' ? 0 : Math.max(0, Math.floor(rawMin * 0.85));
  const maxVal =
    selectedMetric === 'overallScore'
      ? 100
      : rawMax === minVal
        ? rawMax + 10
        : Math.ceil(rawMax * 1.12);

  const width = 640;
  const height = 220;
  const padLeft = 46;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const points = chronological.map((sample, idx) => {
    const x =
      chronological.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (chronological.length - 1)) * plotW;
    const ratio = (Number(sample[selectedMetric]) - minVal) / (maxVal - minVal || 1);
    const y = padTop + plotH - ratio * plotH;
    return { x, y, sample, value: Number(sample[selectedMetric]) };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const whoLineY =
    metricMeta.whoLimit !== undefined
      ? padTop +
        plotH -
        ((metricMeta.whoLimit - minVal) / (maxVal - minVal || 1)) * plotH
      : null;

  const hoveredPoint =
    activePointIndex !== null && points[activePointIndex]
      ? points[activePointIndex]
      : points[points.length - 1] || null;

  const barSamples = useMemo(() => {
    return [...samples]
      .sort((a, b) => b.collectedAt.localeCompare(a.collectedAt))
      .slice(0, 7)
      .reverse();
  }, [samples]);

  // Distribution Donut stats
  const total = samples.length;
  const safeCount = samples.filter((s) => s.classification === 'Safe').length;
  const warnCount = samples.filter((s) => s.classification === 'Warning').length;
  const poorCount = samples.filter((s) => s.classification === 'Poor').length;
  const avgScore =
    total > 0 ? Math.round(samples.reduce((sum, s) => sum + s.overallScore, 0) / total) : 0;

  const donutRadius = 46;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const safeArc = total > 0 ? (safeCount / total) * donutCircumference : 0;
  const warnArc = total > 0 ? (warnCount / total) * donutCircumference : 0;
  const poorArc = total > 0 ? (poorCount / total) * donutCircumference : 0;

  // Parameter compliance summary across all saved samples
  const parameterCompliance = useMemo(() => {
    return PARAMETER_RULE_SPECS.map((spec) => {
      const safeHits = samples.filter((s) => s.parameterStatuses?.[spec.key] === 'safe').length;
      const pct = total > 0 ? Math.round((safeHits / total) * 100) : 0;
      return { spec, pct, safeHits };
    });
  }, [samples, total]);

  if (samples.length === 0) {
    return (
      <div className="bg-white border border-[#DCE8F5] rounded-2xl p-6 text-center">
        <p className="text-sm font-medium text-[#0A2540]">No saved samples available for charts yet.</p>
        <p className="text-xs text-slate-500 mt-1">
          Submit a water quality test to generate live time-series trends and sample comparisons.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Line Graph: Parameter Trends Over Time + WHO Benchmark Line */}
        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
            <div>
              <h3 className="text-base font-bold text-[#0A2540]">Parameter Trend Over Time</h3>
              <p className="text-xs text-slate-500">
                Dashed line indicates WHO reference benchmark
              </p>
            </div>
            {hoveredPoint && (
              <div className="text-left sm:text-right">
                <div className="text-xs text-slate-500 truncate max-w-[210px]">
                  {hoveredPoint.sample.locationName} · {formatShortDate(hoveredPoint.sample.collectedAt)}
                </div>
                <div className="text-sm font-mono tabular-nums font-bold text-[#0284C7]">
                  {hoveredPoint.value} {metricMeta.unit}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-2">
            {METRIC_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setSelectedMetric(opt.key);
                  setActivePointIndex(null);
                }}
                className={`px-2.5 py-1.5 min-h-[36px] text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedMetric === opt.key
                    ? 'bg-[#0A2540] text-white'
                    : 'bg-[#F4F8FC] text-slate-600 hover:text-[#0A2540] hover:bg-[#E6F0FA]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto select-none"
              role="img"
              aria-label={`Line graph of ${metricMeta.label} over time`}
            >
              <defs>
                <linearGradient id="aquaLineFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0284C7" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#0284C7" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = padTop + plotH - t * plotH;
                const tickValue = minVal + t * (maxVal - minVal);
                return (
                  <g key={t}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke="#E2EDF8"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px] font-mono"
                    >
                      {Number.isInteger(tickValue) ? tickValue : tickValue.toFixed(1)}
                    </text>
                  </g>
                );
              })}

              {whoLineY !== null && whoLineY >= padTop && whoLineY <= padTop + plotH && (
                <g>
                  <line
                    x1={padLeft}
                    y1={whoLineY}
                    x2={width - padRight}
                    y2={whoLineY}
                    stroke="#10B981"
                    strokeWidth="1.4"
                    strokeDasharray="5 4"
                  />
                  <text
                    x={width - padRight - 4}
                    y={whoLineY - 5}
                    textAnchor="end"
                    className="fill-emerald-700 text-[10px] font-semibold"
                  >
                    {metricMeta.whoLabel}
                  </text>
                </g>
              )}

              {areaPath && <path d={areaPath} fill="url(#aquaLineFill)" />}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )}

              {points.map((pt, idx) => {
                const isActive =
                  activePointIndex === idx ||
                  (activePointIndex === null && idx === points.length - 1);
                return (
                  <g
                    key={pt.sample.id}
                    onMouseEnter={() => setActivePointIndex(idx)}
                    onClick={() => setActivePointIndex(idx)}
                    className="cursor-pointer"
                  >
                    <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? '5.5' : '4'}
                      fill={isActive ? '#0D9488' : '#FFFFFF'}
                      stroke="#0284C7"
                      strokeWidth="2.5"
                    />
                    {(idx === 0 ||
                      idx === points.length - 1 ||
                      points.length <= 5 ||
                      idx % Math.ceil(points.length / 4) === 0) && (
                      <text
                        x={pt.x}
                        y={height - 10}
                        textAnchor="middle"
                        className="fill-slate-500 text-[10px]"
                      >
                        {formatShortDate(pt.sample.collectedAt)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Bar Chart: Quality Score by Sample & Location */}
        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold text-[#0A2540]">Quality Score Comparison</h3>
              <p className="text-xs text-slate-500">
                WQI scores (0–100) across recent samples
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-600 shrink-0">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> Safe
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" /> Warn
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" /> Poor
              </span>
            </div>
          </div>

          <div className="w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto select-none"
              role="img"
              aria-label="Bar chart comparing water quality scores across samples"
            >
              {[0, 25, 50, 75, 100].map((tick) => {
                const y = padTop + plotH - (tick / 100) * plotH;
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke="#E2EDF8"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px] font-mono"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {barSamples.map((sample, idx) => {
                const slotWidth = plotW / Math.max(barSamples.length, 1);
                const barWidth = Math.min(44, slotWidth * 0.56);
                const x = padLeft + idx * slotWidth + (slotWidth - barWidth) / 2;
                const barHeight = (sample.overallScore / 100) * plotH;
                const y = padTop + plotH - barHeight;
                const fill =
                  sample.classification === 'Safe'
                    ? '#10B981'
                    : sample.classification === 'Warning'
                      ? '#F59E0B'
                      : '#EF4444';

                const shortLoc =
                  sample.locationName.length > 10
                    ? `${sample.locationName.slice(0, 9)}…`
                    : sample.locationName;

                return (
                  <g key={sample.id}>
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={Math.max(4, barHeight)}
                      rx="6"
                      fill={fill}
                    />
                    <text
                      x={x + barWidth / 2}
                      y={y - 6}
                      textAnchor="middle"
                      className="fill-[#0A2540] text-[11px] font-mono font-bold"
                    >
                      {sample.overallScore}
                    </text>
                    <text
                      x={x + barWidth / 2}
                      y={height - 10}
                      textAnchor="middle"
                      className="fill-slate-500 text-[10px]"
                    >
                      {shortLoc}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Classification Donut & WHO Parameter Pass-Rate Graphics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-4 sm:p-5 flex items-center gap-5">
          <svg
            width="120"
            height="120"
            viewBox="0 0 120 120"
            className="shrink-0"
            role="img"
            aria-label="Classification breakdown donut chart"
          >
            <circle cx="60" cy="60" r={donutRadius} fill="none" stroke="#E2EDF8" strokeWidth="14" />
            <g transform="rotate(-90 60 60)">
              {safeArc > 0 && (
                <circle
                  cx="60"
                  cy="60"
                  r={donutRadius}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="14"
                  strokeDasharray={`${safeArc} ${donutCircumference}`}
                  strokeDashoffset="0"
                />
              )}
              {warnArc > 0 && (
                <circle
                  cx="60"
                  cy="60"
                  r={donutRadius}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="14"
                  strokeDasharray={`${warnArc} ${donutCircumference}`}
                  strokeDashoffset={-safeArc}
                />
              )}
              {poorArc > 0 && (
                <circle
                  cx="60"
                  cy="60"
                  r={donutRadius}
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth="14"
                  strokeDasharray={`${poorArc} ${donutCircumference}`}
                  strokeDashoffset={-(safeArc + warnArc)}
                />
              )}
            </g>
            <text
              x="60"
              y="57"
              textAnchor="middle"
              className="fill-[#0A2540] text-lg font-mono font-bold"
            >
              {avgScore}
            </text>
            <text x="60" y="72" textAnchor="middle" className="fill-slate-500 text-[10px]">
              Avg WQI
            </text>
          </svg>

          <div className="space-y-1.5 text-xs flex-1">
            <h3 className="text-sm font-bold text-[#0A2540] mb-2">Sample Distribution</h3>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Safe
              </span>
              <span className="font-mono tabular-nums font-bold text-[#0A2540]">{safeCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> Warning
              </span>
              <span className="font-mono tabular-nums font-bold text-[#0A2540]">{warnCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> Poor
              </span>
              <span className="font-mono tabular-nums font-bold text-[#0A2540]">{poorCount}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white border border-[#DCE8F5] rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#0A2540]">
                WHO Guideline Compliance by Parameter
              </h3>
              <p className="text-xs text-slate-500">
                Percentage of saved samples meeting WHO / BIS safe reference limits
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
            {parameterCompliance.map(({ spec, pct, safeHits }) => (
              <div key={spec.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0A2540]">{spec.label}</span>
                  <span className="font-mono tabular-nums text-slate-600">
                    {safeHits}/{total} ({pct}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#EEF4FA] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      pct >= 75 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Additional Analysis Graphs: TDS vs Conductivity Correlation & Average Score by Water Source */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Scatter Plot: TDS vs Electrical Conductivity */}
        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-4 sm:p-5">
          <div className="mb-3">
            <h3 className="text-base font-bold text-[#0A2540]">
              TDS vs Electrical Conductivity Correlation
            </h3>
            <p className="text-xs text-slate-500">
              Scatter analysis showing how dissolved solids (mg/L) track ionic conductivity (µS/cm)
            </p>
          </div>
          <div className="w-full overflow-hidden">
            {(() => {
              const maxEc = Math.max(2200, ...samples.map((s) => s.conductivity));
              const maxTds = Math.max(1500, ...samples.map((s) => s.tds));
              return (
                <svg
                  viewBox={`0 0 ${width} ${height}`}
                  className="w-full h-auto select-none"
                  role="img"
                  aria-label="Scatter plot of TDS versus Electrical Conductivity"
                >
                  {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                    const y = padTop + plotH - t * plotH;
                    const labelVal = Math.round(t * maxTds);
                    return (
                      <g key={t}>
                        <line
                          x1={padLeft}
                          y1={y}
                          x2={width - padRight}
                          y2={y}
                          stroke="#E2EDF8"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={padLeft - 8}
                          y={y + 3}
                          textAnchor="end"
                          className="fill-slate-400 text-[10px] font-mono"
                        >
                          {labelVal}
                        </text>
                      </g>
                    );
                  })}

                  {/* Ideal correlation trend line (TDS ~ 0.65 * EC) */}
                  <line
                    x1={padLeft}
                    y1={padTop + plotH}
                    x2={width - padRight}
                    y2={Math.max(
                      padTop,
                      padTop + plotH - ((maxEc * 0.65) / maxTds) * plotH
                    )}
                    stroke="#94A3B8"
                    strokeWidth="1.2"
                    strokeDasharray="4 4"
                  />

                  {samples.map((s) => {
                    const x = padLeft + (s.conductivity / maxEc) * plotW;
                    const y = padTop + plotH - (s.tds / maxTds) * plotH;
                    const fill =
                      s.classification === 'Safe'
                        ? '#10B981'
                        : s.classification === 'Warning'
                          ? '#F59E0B'
                          : '#EF4444';
                    return (
                      <g key={s.id}>
                        <circle
                          cx={x}
                          cy={y}
                          r="6"
                          fill={fill}
                          fillOpacity="0.85"
                          stroke="#FFFFFF"
                          strokeWidth="1.5"
                        >
                          <title>
                            {`${s.locationName}: TDS ${s.tds} mg/L, EC ${s.conductivity} µS/cm (${s.classification})`}
                          </title>
                        </circle>
                      </g>
                    );
                  })}

                  <text
                    x={padLeft + plotW / 2}
                    y={height - 8}
                    textAnchor="middle"
                    className="fill-slate-500 text-[10px]"
                  >
                    Electrical Conductivity (µS/cm) →
                  </text>
                </svg>
              );
            })()}
          </div>
        </div>

        {/* Horizontal Bar Graphic: Average Score by Water Source Type */}
        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="mb-3">
            <h3 className="text-base font-bold text-[#0A2540]">
              Average Quality Score by Water Source
            </h3>
            <p className="text-xs text-slate-500">
              Mean WHO-aligned WQI score grouped by water source category
            </p>
          </div>

          <div className="space-y-3 my-auto">
            {Array.from(
              samples
                .reduce((map, s) => {
                  const list = map.get(s.waterSourceType) || [];
                  list.push(s.overallScore);
                  map.set(s.waterSourceType, list);
                  return map;
                }, new Map<string, number[]>())
                .entries()
            )
              .map(([source, scores]) => ({
                source,
                count: scores.length,
                avg: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
              }))
              .sort((a, b) => b.avg - a.avg)
              .map((row) => {
                const barColor =
                  row.avg >= 80
                    ? 'bg-emerald-500'
                    : row.avg >= 55
                      ? 'bg-amber-500'
                      : 'bg-rose-500';
                return (
                  <div key={row.source} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0A2540]">
                        {row.source}{' '}
                        <span className="text-slate-400 font-normal">({row.count})</span>
                      </span>
                      <span className="font-mono tabular-nums font-bold text-[#0A2540]">
                        {row.avg}/100
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#EEF4FA] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${row.avg}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
}
