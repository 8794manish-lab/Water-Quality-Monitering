import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { OverallClassification, ParameterStatus } from '../types/water';

export function ClassificationIndicator({
  classification,
  size = 'md',
}: {
  classification: OverallClassification;
  size?: 'sm' | 'md' | 'lg';
}) {
  const config =
    classification === 'Safe'
      ? {
          icon: CheckCircle2,
          text: 'Safe',
          textColor: 'text-emerald-700',
          bg: 'bg-emerald-50 border-emerald-200',
        }
      : classification === 'Warning'
        ? {
            icon: AlertTriangle,
            text: 'Warning',
            textColor: 'text-amber-700',
            bg: 'bg-amber-50 border-amber-200',
          }
        : {
            icon: XCircle,
            text: 'Poor',
            textColor: 'text-rose-700',
            bg: 'bg-rose-50 border-rose-200',
          };

  const Icon = config.icon;
  const sizeClasses =
    size === 'lg'
      ? 'px-3.5 py-1.5 text-sm gap-2'
      : size === 'sm'
        ? 'px-2 py-0.5 text-xs gap-1'
        : 'px-2.5 py-1 text-xs gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-semibold border rounded-lg whitespace-nowrap shrink-0 ${config.bg} ${config.textColor} ${sizeClasses}`}
    >
      <Icon className={size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
      <span>{config.text}</span>
    </span>
  );
}

export function ParameterStatusLabel({ status }: { status: ParameterStatus }) {
  if (status === 'safe') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span>Within Range</span>
      </span>
    );
  }
  if (status === 'warning') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span>Attention</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 whitespace-nowrap">
      <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
      <span>Outside Range</span>
    </span>
  );
}

export function ScoreRing({
  score,
  classification,
  size = 112,
  darkSurface = false,
}: {
  score: number;
  classification: OverallClassification;
  size?: number;
  darkSurface?: boolean;
}) {
  const strokeWidth = 9;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    classification === 'Safe'
      ? '#10B981'
      : classification === 'Warning'
        ? '#F59E0B'
        : '#EF4444';

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={`Water quality score ${clamped} out of 100 (${classification})`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={darkSurface ? 'rgba(255,255,255,0.14)' : '#E2EDF8'}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 400ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={`font-mono tabular-nums font-bold leading-none ${
            size >= 110 ? 'text-2xl' : 'text-lg'
          } ${darkSurface ? 'text-white' : 'text-[#0A2540]'}`}
        >
          {clamped}
        </span>
        <span
          className={`text-[10px] font-medium mt-1 ${
            darkSurface ? 'text-sky-200' : 'text-slate-500'
          }`}
        >
          / 100 WQI
        </span>
      </div>
    </div>
  );
}
