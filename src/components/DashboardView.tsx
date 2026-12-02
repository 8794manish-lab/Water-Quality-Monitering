import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Droplets,
  Eye,
  FileDown,
  FlaskConical,
  History,
  MapPin,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import heroWaterImg from '../assets/images/hero_water_clarity_1796226779587.jpg';
import { AppTab, WaterSampleRecord } from '../types/water';
import { downloadSamplePdfReport } from '../utils/pdfReport';
import { analyzeWaterSample } from '../utils/waterAnalysisEngine';
import { RadarProfileChart } from './RadarProfileChart';
import { ClassificationIndicator, ParameterStatusLabel, ScoreRing } from './StatusIndicators';
import { WaterCharts } from './WaterCharts';

interface DashboardViewProps {
  userName: string;
  isCloudSynced: boolean;
  samples: WaterSampleRecord[];
  onNavigate: (tab: AppTab) => void;
  onSelectSample: (sample: WaterSampleRecord) => void;
  onStartTestAtLocation: (locationName: string) => void;
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export function DashboardView({
  userName,
  isCloudSynced,
  samples,
  onNavigate,
  onSelectSample,
  onStartTestAtLocation,
}: DashboardViewProps) {
  const latest = samples[0] || null;
  const totalCount = samples.length;
  const safeCount = samples.filter((s) => s.classification === 'Safe').length;
  const warningCount = samples.filter((s) => s.classification === 'Warning').length;
  const poorCount = samples.filter((s) => s.classification === 'Poor').length;

  const latestAnalysis = latest
    ? analyzeWaterSample({
        locationName: latest.locationName,
        waterSourceType: latest.waterSourceType,
        collectedAt: latest.collectedAt,
        ph: latest.ph,
        turbidity: latest.turbidity,
        dissolvedOxygen: latest.dissolvedOxygen,
        tds: latest.tds,
        conductivity: latest.conductivity,
        temperature: latest.temperature,
        notes: latest.notes,
      })
    : null;

  const locationSummary = Array.from(
    samples
      .reduce((map, sample) => {
        const key = sample.locationName.trim();
        const existing = map.get(key);
        if (!existing) {
          map.set(key, { locationName: key, latest: sample, count: 1 });
        } else {
          existing.count += 1;
        }
        return map;
      }, new Map<string, { locationName: string; latest: WaterSampleRecord; count: number }>())
      .values()
  ).slice(0, 4);

  return (
    <div className="space-y-5">
      {/* Sharp Hero Summary Banner */}
      <section className="bg-[#0A2540] text-white rounded-3xl p-5 sm:p-6 relative overflow-hidden">
        <img
          src={heroWaterImg}
          alt="Clear freshwater surface"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-medium text-sky-200">
              CBSE Class 12 AI · UN SDG 6 · {isCloudSynced ? `Synced (${userName})` : 'Free Open Access'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold leading-tight text-white [text-wrap:balance]">
              {latest
                ? `${latest.locationName} — ${latest.classification} Quality`
                : 'Smart Water Quality Screening'}
            </h1>
            {latest && (
              <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                <ClassificationIndicator classification={latest.classification} size="sm" />
                <span className="text-xs text-sky-200">
                  {latest.waterSourceType} · {formatDateTime(latest.collectedAt)}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('test')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-sky-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <FlaskConical className="w-4 h-4" />
                <span>Test Water</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <History className="w-4 h-4" />
                <span>Charts & Reports</span>
              </button>
              {latest && (
                <button
                  type="button"
                  onClick={() => downloadSamplePdfReport(latest, userName)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-100 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  <span>PDF</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 bg-white/10 border border-white/15 rounded-2xl p-4 self-start lg:self-center">
            {latest ? (
              <>
                <ScoreRing
                  score={latest.overallScore}
                  classification={latest.classification}
                  size={98}
                  darkSurface
                />
                <div className="space-y-1">
                  <p className="text-xs font-medium text-sky-200">Quality Score</p>
                  <p className="text-lg font-bold text-white">{latest.overallScore} / 100</p>
                  <button
                    type="button"
                    onClick={() => onSelectSample(latest)}
                    className="text-xs font-semibold text-teal-300 hover:text-teal-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>View AI Breakdown</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <Droplets className="w-8 h-8 text-sky-300" />
                <div>
                  <p className="text-sm font-semibold text-white">Ready to test</p>
                  <p className="text-xs text-sky-200">WHO Guidelines Active</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* WHO Guidelines Compliance Banner */}
      <section className="bg-white border border-[#DCE8F5] rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#0A2540]">
          <ShieldCheck className="w-5 h-5 text-[#0D9488] shrink-0" />
          <span>
            <strong>WHO Guidelines Followed:</strong> All scoring rules and parameter thresholds
            follow <strong>World Health Organization (WHO)</strong> Drinking-Water Quality
            Guidelines & BIS IS 10500 standards.
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="text-xs font-semibold text-[#0284C7] hover:underline whitespace-nowrap self-start sm:self-center cursor-pointer"
        >
          View WHO Thresholds
        </button>
      </section>

      {/* 4-Column Statistics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Sample Statistics">
        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-1">
            <span>Analysed</span>
            <Activity className="w-4 h-4 text-[#0284C7]" />
          </div>
          <p className="text-2xl font-mono tabular-nums font-bold text-[#0A2540]">{totalCount}</p>
        </div>

        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-xs font-medium text-emerald-700 mb-1">
            <span>Safe</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-mono tabular-nums font-bold text-emerald-700">{safeCount}</p>
        </div>

        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-xs font-medium text-amber-700 mb-1">
            <span>Warning</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-mono tabular-nums font-bold text-amber-700">{warningCount}</p>
        </div>

        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-3.5 sm:p-4">
          <div className="flex items-center justify-between text-xs font-medium text-rose-700 mb-1">
            <span>Poor</span>
            <XCircle className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-2xl font-mono tabular-nums font-bold text-rose-700">{poorCount}</p>
        </div>
      </section>

      {/* Latest 6 Parameters + 6-Axis Radar Chart + Monitored Locations */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <div>
              <h2 className="text-base font-bold text-[#0A2540]">Latest Readings</h2>
              <p className="text-xs text-slate-500 truncate max-w-[180px]">
                {latest ? latest.locationName : 'No sample yet'}
              </p>
            </div>
            {latest && (
              <button
                type="button"
                onClick={() => onSelectSample(latest)}
                className="text-xs font-semibold text-[#0284C7] hover:underline whitespace-nowrap cursor-pointer"
              >
                Full Results
              </button>
            )}
          </div>

          {latestAnalysis ? (
            <div className="grid grid-cols-2 gap-2.5">
              {latestAnalysis.parameterEvaluations.map((param) => (
                <div
                  key={param.key}
                  className="p-3 rounded-xl bg-[#F8FBFF] border border-[#E2EDF8] flex flex-col justify-between gap-1"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-slate-600 truncate">
                      {param.shortLabel}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {param.subScore}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-lg font-mono tabular-nums font-bold text-[#0A2540]">
                      {param.value}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">{param.unit}</span>
                  </div>
                  <ParameterStatusLabel status={param.status} />
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center border border-dashed border-[#CBDCEB] rounded-2xl">
              <button
                type="button"
                onClick={() => onNavigate('test')}
                className="min-h-[44px] px-4 rounded-xl bg-[#0284C7] text-white text-sm font-semibold hover:bg-[#0369A1] cursor-pointer"
              >
                Run First Water Test
              </button>
            </div>
          )}
        </div>

        {/* Visual Radar Chart Graphic */}
        {latestAnalysis ? (
          <RadarProfileChart
            evaluations={latestAnalysis.parameterEvaluations}
            title="Latest WHO Radar Profile"
            subtitle={latest?.locationName || 'Current sample'}
          />
        ) : (
          <div className="bg-white border border-[#DCE8F5] rounded-2xl p-5 flex items-center justify-center text-xs text-slate-500">
            Radar graphic appears after your first sample.
          </div>
        )}

        {/* Monitored Locations */}
        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-bold text-[#0A2540]">Sample Locations</h2>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
              >
                All
              </button>
            </div>

            {locationSummary.length > 0 ? (
              <div className="divide-y divide-[#EEF4FA]">
                {locationSummary.map((item) => (
                  <div
                    key={item.locationName}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectSample(item.latest)}
                      className="text-left min-w-0 flex-1 cursor-pointer group"
                    >
                      <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0A2540] group-hover:text-[#0284C7] truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
                        <span className="truncate">{item.locationName}</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Score{' '}
                        <span className="font-mono tabular-nums font-semibold text-[#0A2540]">
                          {item.latest.overallScore}
                        </span>{' '}
                        · {item.latest.classification}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartTestAtLocation(item.locationName)}
                      className="min-h-[34px] px-2.5 text-xs font-semibold rounded-lg bg-[#F4F8FC] hover:bg-[#E2EDF8] text-[#0A2540] cursor-pointer shrink-0"
                    >
                      Test
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">No locations yet.</p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('awareness')}
            className="mt-4 w-full min-h-[40px] rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-900 text-xs font-semibold transition-colors cursor-pointer"
          >
            Explore UN SDG 6 Awareness
          </button>
        </div>
      </section>

      {/* Live Analysis Graphs Directly on Dashboard */}
      <section className="space-y-3" aria-label="Water Quality Analysis Graphs">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#0A2540]">Water Quality Analysis Graphs</h2>
            <p className="text-xs text-slate-500">
              Visual trends, score comparisons, WHO compliance, and TDS-conductivity correlation
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-xs font-semibold text-[#0284C7] hover:underline whitespace-nowrap cursor-pointer"
          >
            Open Full Analytics
          </button>
        </div>
        <WaterCharts samples={samples} />
      </section>

      {/* Recent Sample History Table Directly on Dashboard */}
      {samples.length > 0 && (
        <section className="bg-white border border-[#DCE8F5] rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0A2540]">
                Recent Sample History ({samples.length})
              </h2>
              <p className="text-xs text-slate-500">
                Pre-loaded & user-submitted water quality records
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="min-h-[38px] px-3 rounded-lg bg-[#F4F8FC] hover:bg-[#E2EDF8] text-xs font-semibold text-[#0A2540] whitespace-nowrap cursor-pointer"
            >
              View All ({samples.length})
            </button>
          </div>

          <div className="divide-y divide-[#EEF4FA]">
            {samples.slice(0, 5).map((sample) => (
              <div
                key={sample.id}
                className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <ClassificationIndicator classification={sample.classification} size="sm" />
                    <span className="text-sm font-bold text-[#0A2540] truncate">
                      {sample.locationName}
                    </span>
                    <span className="text-xs text-slate-500">
                      {sample.waterSourceType} · {formatDateTime(sample.collectedAt)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-mono tabular-nums text-slate-600">
                    <span>WQI {sample.overallScore}/100</span>
                    <span>pH {sample.ph}</span>
                    <span>Turb {sample.turbidity} NTU</span>
                    <span>DO {sample.dissolvedOxygen} mg/L</span>
                    <span>TDS {sample.tds} mg/L</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectSample(sample)}
                    className="min-h-[38px] px-3 rounded-xl bg-[#0A2540] hover:bg-[#0F3460] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Inspect</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadSamplePdfReport(sample, userName)}
                    className="min-h-[38px] px-3 rounded-xl border border-[#CBDCEB] hover:bg-[#F4F8FC] text-xs font-semibold text-[#0A2540] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5 text-[#0284C7]" />
                    <span>PDF</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
