import {
  ArrowLeft,
  CheckCircle2,
  Cpu,
  FileDown,
  FlaskConical,
  Info,
  MapPin,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { WaterSampleRecord } from '../types/water';
import { downloadSamplePdfReport } from '../utils/pdfReport';
import { analyzeWaterSample } from '../utils/waterAnalysisEngine';
import { RadarProfileChart } from './RadarProfileChart';
import { ClassificationIndicator, ParameterStatusLabel, ScoreRing } from './StatusIndicators';

interface ResultsViewProps {
  sample: WaterSampleRecord;
  analystName: string;
  onBackToHistory: () => void;
  onNewTest: () => void;
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export function ResultsView({
  sample,
  analystName,
  onBackToHistory,
  onNewTest,
}: ResultsViewProps) {
  const analysis = analyzeWaterSample({
    locationName: sample.locationName,
    waterSourceType: sample.waterSourceType,
    collectedAt: sample.collectedAt,
    ph: sample.ph,
    turbidity: sample.turbidity,
    dissolvedOxygen: sample.dissolvedOxygen,
    tds: sample.tds,
    conductivity: sample.conductivity,
    temperature: sample.temperature,
    notes: sample.notes,
  });

  return (
    <div className="space-y-5">
      {/* Top Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToHistory}
          className="min-h-[44px] px-3.5 rounded-xl border border-[#DCE8F5] bg-white hover:bg-[#F4F8FC] text-sm font-semibold text-[#0A2540] inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to History</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => downloadSamplePdfReport(sample, analystName)}
            className="min-h-[44px] px-4 rounded-xl border border-[#0284C7] bg-white hover:bg-sky-50 text-sm font-semibold text-[#0284C7] inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            <span>Download PDF Report</span>
          </button>
          <button
            type="button"
            onClick={onNewTest}
            className="min-h-[44px] px-4 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <FlaskConical className="w-4 h-4" />
            <span>Test Another Sample</span>
          </button>
        </div>
      </div>

      {/* Overall Classification & Quality Score Banner */}
      <section className="bg-[#0A2540] text-white rounded-3xl p-5 sm:p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <ClassificationIndicator classification={sample.classification} size="lg" />
            <span className="text-xs text-sky-200">
              {sample.waterSourceType} · {formatDateTime(sample.collectedAt)}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-2">
            <MapPin className="w-6 h-6 text-teal-300 shrink-0" />
            <span>{sample.locationName}</span>
          </h1>
          <p className="text-sm text-sky-100/90 max-w-2xl leading-relaxed">
            {sample.summaryExplanation}
          </p>
          <div className="inline-flex items-center gap-2 text-xs text-teal-200 pt-1">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Evaluated using WHO Drinking-Water Quality Guidelines & BIS IS 10500</span>
          </div>
        </div>

        <div className="bg-white/10 border border-white/15 rounded-2xl p-4 sm:p-5 flex items-center gap-4 self-start md:self-center shrink-0">
          <ScoreRing
            score={sample.overallScore}
            classification={sample.classification}
            size={112}
            darkSurface
          />
          <div>
            <p className="text-xs text-sky-200">Water Quality Index</p>
            <p className="text-xl font-bold text-white">{sample.overallScore} / 100</p>
            <p className="text-xs text-teal-300 mt-1">
              {sample.abnormalParameters.length === 0
                ? 'All 6 parameters normal'
                : `${sample.abnormalParameters.length} parameter${sample.abnormalParameters.length === 1 ? '' : 's'} flagged`}
            </p>
          </div>
        </div>
      </section>

      {/* Parameter-by-Parameter Assessment Grid */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#0A2540]">Individual Parameter Breakdown</h2>
          <span className="text-xs text-slate-500">
            Green: Within WHO Range · Orange: Attention · Red: Outside WHO Range
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {analysis.parameterEvaluations.map((param) => {
            const borderTone =
              param.status === 'safe'
                ? 'border-emerald-200 bg-white'
                : param.status === 'warning'
                  ? 'border-amber-300 bg-amber-50/25'
                  : 'border-rose-300 bg-rose-50/25';

            const barTone =
              param.status === 'safe'
                ? 'bg-emerald-500'
                : param.status === 'warning'
                  ? 'bg-amber-500'
                  : 'bg-rose-500';

            return (
              <div key={param.key} className={`border rounded-2xl p-4 space-y-3 ${borderTone}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#0A2540]">{param.label}</h3>
                    <p className="text-[11px] text-slate-500">
                      WHO safe: {param.safeRangeText} · Weight {Math.round(param.weight * 100)}%
                    </p>
                  </div>
                  <ParameterStatusLabel status={param.status} />
                </div>

                <div className="flex items-baseline justify-between">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-mono tabular-nums font-bold text-[#0A2540]">
                      {param.value}
                    </span>
                    <span className="text-xs font-mono text-slate-500">{param.unit}</span>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-semibold text-slate-600">
                    Sub-score: {param.subScore}/100
                  </span>
                </div>

                <div className="w-full h-2 rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${barTone}`}
                    style={{ width: `${param.subScore}%` }}
                  />
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{param.deviationNote}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Visual Radar Graph + AI Rule Trace + Recommendations */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <RadarProfileChart
          evaluations={analysis.parameterEvaluations}
          title="Sample Parameter Radar"
          subtitle="Visual footprint vs WHO ideal target (85+)"
        />

        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-[#0284C7]" />
            <h2 className="text-base font-bold text-[#0A2540]">
              Rule-Based AI Reasoning
            </h2>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Transparent deterministic WQI expert system aligned with WHO Drinking-Water Quality
            Guidelines (not an opaque black-box ML model).
          </p>

          {analysis.triggeredRules.length > 0 ? (
            <ul className="space-y-2 pt-1">
              {analysis.triggeredRules.map((rule) => (
                <li
                  key={rule}
                  className="p-2.5 rounded-xl bg-[#F8FBFF] border border-[#E2EDF8] text-[11px] font-mono text-[#0A2540] leading-relaxed"
                >
                  {rule}
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                No WHO guideline violation rules triggered. All six parameters fall cleanly within
                healthy reference bounds.
              </span>
            </div>
          )}

          {sample.notes && (
            <div className="pt-2 border-t border-[#EEF4FA]">
              <p className="text-xs font-semibold text-slate-700">Field Notes</p>
              <p className="text-xs text-slate-600 mt-1">{sample.notes}</p>
            </div>
          )}
        </div>

        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#0D9488]" />
            <h2 className="text-base font-bold text-[#0A2540]">Recommendations</h2>
          </div>
          <ul className="space-y-2.5">
            {sample.recommendations.map((rec, index) => (
              <li
                key={index}
                className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F4F8FC] border border-[#E2EDF8]"
              >
                <span className="w-5 h-5 rounded-md bg-[#0284C7] text-white font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {index + 1}
                </span>
                <span className="leading-relaxed text-xs text-slate-700">{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Clear Educational Disclaimer */}
      <section
        aria-label="Educational Screening Disclaimer"
        className="bg-sky-50/80 border border-sky-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3"
      >
        <Info className="w-5 h-5 text-[#0284C7] shrink-0 mt-0.5" />
        <div className="text-xs text-slate-700 leading-relaxed">
          <strong className="text-[#0A2540]">Educational Screening Disclaimer:</strong> This
          assessment follows WHO reference thresholds in a transparent rule-based model built for a
          CBSE Class 12 Artificial Intelligence project (UN SDG 6). It does <strong>not</strong>{' '}
          test for biological pathogens or heavy metals and does <strong>not</strong> certify
          drinking-water safety. Always consult an accredited laboratory for official certification.
        </div>
      </section>
    </div>
  );
}
