import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Database,
  Edit3,
  Eye,
  FileDown,
  Loader2,
  MapPin,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  OverallClassification,
  WATER_SOURCE_TYPES,
  WaterSampleRecord,
  WaterSourceType,
} from '../types/water';
import { downloadSamplePdfReport, downloadSummaryPdfReport } from '../utils/pdfReport';
import { PARAMETER_RULE_SPECS } from '../utils/waterAnalysisEngine';
import { ClassificationIndicator } from './StatusIndicators';
import { WaterCharts } from './WaterCharts';

interface HistoryViewProps {
  samples: WaterSampleRecord[];
  analystName: string;
  initialLocationFilter?: string;
  seedingDemo?: boolean;
  onLoadDemoSamples?: () => Promise<void>;
  onSelectSample: (sample: WaterSampleRecord) => void;
  onUpdateSampleMetadata: (
    sampleId: string,
    updates: { locationName: string; waterSourceType: WaterSourceType; notes?: string }
  ) => Promise<void>;
  onDeleteSample: (sampleId: string) => Promise<void>;
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export function HistoryView({
  samples,
  analystName,
  initialLocationFilter = 'all',
  seedingDemo = false,
  onLoadDemoSamples,
  onSelectSample,
  onUpdateSampleMetadata,
  onDeleteSample,
}: HistoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | OverallClassification>('All');
  const [locationFilter, setLocationFilter] = useState<string>(initialLocationFilter);

  const [compareMode, setCompareMode] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLocation, setEditLocation] = useState('');
  const [editSource, setEditSource] = useState<WaterSourceType>('Tap Water');
  const [editNotes, setEditNotes] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const uniqueLocations = useMemo(() => {
    return Array.from(new Set(samples.map((s) => s.locationName.trim()))).sort();
  }, [samples]);

  const filteredSamples = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return samples.filter((sample) => {
      if (statusFilter !== 'All' && sample.classification !== statusFilter) return false;
      if (locationFilter !== 'all' && sample.locationName.trim() !== locationFilter) return false;
      if (!q) return true;
      return (
        sample.locationName.toLowerCase().includes(q) ||
        sample.waterSourceType.toLowerCase().includes(q) ||
        sample.classification.toLowerCase().includes(q) ||
        (sample.notes || '').toLowerCase().includes(q)
      );
    });
  }, [samples, searchQuery, statusFilter, locationFilter]);

  const toggleCompareSelection = (sampleId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(sampleId)) {
        return prev.filter((id) => id !== sampleId);
      }
      if (prev.length >= 2) {
        return [prev[1], sampleId];
      }
      return [...prev, sampleId];
    });
  };

  const comparedSamples = compareIds
    .map((id) => samples.find((s) => s.id === id))
    .filter((s): s is WaterSampleRecord => Boolean(s));

  const startEditing = (sample: WaterSampleRecord) => {
    setEditingId(sample.id);
    setEditLocation(sample.locationName);
    setEditSource(sample.waterSourceType);
    setEditNotes(sample.notes || '');
  };

  const saveEdit = async (sampleId: string) => {
    if (!editLocation.trim()) return;
    setSavingEdit(true);
    try {
      await onUpdateSampleMetadata(sampleId, {
        locationName: editLocation.trim(),
        waterSourceType: editSource,
        notes: editNotes.trim(),
      });
      setEditingId(null);
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Summary Export */}
      <div className="bg-white border border-[#DCE8F5] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0A2540]">
            Historical Data, Trends & Reports
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Inspect saved samples, visualize parameter changes over time, compare locations, and
            export PDF reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onLoadDemoSamples && (
            <button
              type="button"
              disabled={seedingDemo}
              onClick={() => void onLoadDemoSamples()}
              className="min-h-[44px] px-3.5 rounded-xl border border-[#CBDCEB] bg-white hover:bg-[#F4F8FC] text-xs sm:text-sm font-semibold text-[#0A2540] inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {seedingDemo ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#0284C7]" />
              ) : (
                <Database className="w-4 h-4 text-[#0D9488]" />
              )}
              <span>{seedingDemo ? 'Loading Demo...' : 'Load Demo Data'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setCompareMode((prev) => !prev);
              setCompareIds([]);
            }}
            className={`min-h-[44px] px-3.5 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
              compareMode
                ? 'bg-[#0A2540] border-[#0A2540] text-white'
                : 'bg-white border-[#CBDCEB] text-[#0A2540] hover:bg-[#F4F8FC]'
            }`}
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>{compareMode ? 'Exit Compare' : 'Compare Samples'}</span>
          </button>

          <button
            type="button"
            disabled={filteredSamples.length === 0}
            onClick={() => downloadSummaryPdfReport(filteredSamples, analystName)}
            className="min-h-[44px] px-4 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            <span>Summary PDF ({filteredSamples.length})</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-white border border-[#DCE8F5] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by location, water source, or notes..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-[#CBDCEB] bg-[#F8FBFF] text-sm text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#F4F8FC] border border-[#DCE8F5] rounded-xl">
            {(['All', 'Safe', 'Warning', 'Poor'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`min-h-[36px] px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white text-[#0A2540] shadow-sm'
                    : 'text-slate-600 hover:text-[#0A2540]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by location"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="min-h-[44px] px-3 rounded-xl border border-[#CBDCEB] bg-white text-xs font-semibold text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
          >
            <option value="all">All Locations ({uniqueLocations.length})</option>
            {uniqueLocations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Compare Two Samples Panel */}
      {compareMode && (
        <section className="bg-white border border-[#0284C7] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0A2540]">Side-by-Side Sample Comparison</h2>
              <p className="text-xs text-slate-500">
                Select any 2 records from the list below ({compareIds.length}/2 selected).
              </p>
            </div>
            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
              >
                Clear selection
              </button>
            )}
          </div>

          {comparedSamples.length === 2 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#E2EDF8] text-slate-500">
                    <th className="py-2.5 pr-4 font-semibold">Metric</th>
                    <th className="py-2.5 px-4 font-semibold text-[#0A2540]">
                      {comparedSamples[0].locationName}
                    </th>
                    <th className="py-2.5 px-4 font-semibold text-[#0A2540]">
                      {comparedSamples[1].locationName}
                    </th>
                    <th className="py-2.5 pl-4 font-semibold">Delta (B - A)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF4FA]">
                  <tr>
                    <td className="py-2.5 pr-4 font-medium text-slate-600">Overall Score</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums font-bold">
                      {comparedSamples[0].overallScore}/100 ({comparedSamples[0].classification})
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums font-bold">
                      {comparedSamples[1].overallScore}/100 ({comparedSamples[1].classification})
                    </td>
                    <td className="py-2.5 pl-4 font-mono tabular-nums font-semibold text-[#0284C7]">
                      {comparedSamples[1].overallScore - comparedSamples[0].overallScore >= 0
                        ? '+'
                        : ''}
                      {comparedSamples[1].overallScore - comparedSamples[0].overallScore}
                    </td>
                  </tr>
                  {PARAMETER_RULE_SPECS.map((spec) => {
                    const aVal = comparedSamples[0][spec.key];
                    const bVal = comparedSamples[1][spec.key];
                    const diff = Number((bVal - aVal).toFixed(2));
                    return (
                      <tr key={spec.key}>
                        <td className="py-2.5 pr-4 font-medium text-slate-600">
                          {spec.label} ({spec.unit})
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums">{aVal}</td>
                        <td className="py-2.5 px-4 font-mono tabular-nums">{bVal}</td>
                        <td className="py-2.5 pl-4 font-mono tabular-nums text-slate-700">
                          {diff >= 0 ? `+${diff}` : diff}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-600 bg-[#F4F8FC] rounded-xl p-3">
              Click "Select to Compare" on two sample cards below to inspect parameter deltas.
            </p>
          )}
        </section>
      )}

      {/* Interactive Line & Bar Charts */}
      <WaterCharts samples={filteredSamples} />

      {/* Historical Sample Records List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-[#0A2540]">
            Saved Water Samples ({filteredSamples.length})
          </h2>
        </div>

        {filteredSamples.length === 0 ? (
          <div className="bg-white border border-[#DCE8F5] rounded-2xl p-8 text-center">
            <p className="text-sm font-semibold text-[#0A2540]">No matching water samples found</p>
            <p className="text-xs text-slate-500 mt-1">
              Adjust your search terms or filters, or submit a new water quality test.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredSamples.map((sample) => {
              const isSelectedForCompare = compareIds.includes(sample.id);
              const isEditing = editingId === sample.id;

              return (
                <article
                  key={sample.id}
                  className={`bg-white border rounded-2xl p-4 sm:p-5 transition-colors ${
                    isSelectedForCompare ? 'border-[#0284C7] ring-2 ring-[#0284C7]/20' : 'border-[#DCE8F5]'
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Location Name
                          </label>
                          <input
                            type="text"
                            maxLength={BLUEPRINT_LIMITS.maxLocationNameLength}
                            value={editLocation}
                            onChange={(e) => setEditLocation(e.target.value)}
                            className="w-full min-h-[42px] px-3 rounded-xl border border-[#CBDCEB] text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Water Source Type
                          </label>
                          <select
                            value={editSource}
                            onChange={(e) => setEditSource(e.target.value as WaterSourceType)}
                            className="w-full min-h-[42px] px-3 rounded-xl border border-[#CBDCEB] text-sm"
                          >
                            {WATER_SOURCE_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Field Notes
                        </label>
                        <input
                          type="text"
                          maxLength={BLUEPRINT_LIMITS.maxNotesLength}
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          className="w-full min-h-[42px] px-3 rounded-xl border border-[#CBDCEB] text-sm"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={() => void saveEdit(sample.id)}
                          className="min-h-[40px] px-3.5 rounded-xl bg-[#0284C7] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{savingEdit ? 'Saving...' : 'Save Changes'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="min-h-[40px] px-3.5 rounded-xl border border-[#CBDCEB] text-xs font-semibold text-slate-600 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <ClassificationIndicator classification={sample.classification} size="sm" />
                          <span className="text-xs text-slate-500">
                            {sample.waterSourceType} · {formatDateTime(sample.collectedAt)}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-[#0A2540] flex items-center gap-1.5 truncate">
                          <MapPin className="w-4 h-4 text-[#0D9488] shrink-0" />
                          <span className="truncate">{sample.locationName}</span>
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-600 pt-0.5">
                          <span>Score {sample.overallScore}/100</span>
                          <span>pH {sample.ph}</span>
                          <span>Turb {sample.turbidity} NTU</span>
                          <span>DO {sample.dissolvedOxygen} mg/L</span>
                          <span>TDS {sample.tds} mg/L</span>
                          <span>EC {sample.conductivity} µS/cm</span>
                          <span>{sample.temperature}°C</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {compareMode && (
                          <button
                            type="button"
                            onClick={() => toggleCompareSelection(sample.id)}
                            className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                              isSelectedForCompare
                                ? 'bg-[#0284C7] border-[#0284C7] text-white'
                                : 'bg-[#F4F8FC] border-[#CBDCEB] text-[#0A2540]'
                            }`}
                          >
                            {isSelectedForCompare ? 'Selected' : 'Select to Compare'}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onSelectSample(sample)}
                          className="min-h-[40px] px-3 rounded-xl bg-[#0A2540] hover:bg-[#0F3460] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Results</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => downloadSamplePdfReport(sample, analystName)}
                          title="Download PDF Report"
                          className="min-h-[40px] px-3 rounded-xl border border-[#CBDCEB] hover:bg-[#F4F8FC] text-xs font-semibold text-[#0A2540] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <FileDown className="w-3.5 h-3.5 text-[#0284C7]" />
                          <span>PDF</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => startEditing(sample)}
                          aria-label={`Edit ${sample.locationName}`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#CBDCEB] hover:bg-[#F4F8FC] text-slate-600 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        {confirmDeleteId === sample.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                void onDeleteSample(sample.id);
                                setConfirmDeleteId(null);
                              }}
                              className="min-h-[40px] px-2.5 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[40px] px-2.5 rounded-xl border border-[#CBDCEB] text-xs font-semibold text-slate-600 cursor-pointer"
                            >
                              Keep
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(sample.id)}
                            aria-label={`Delete ${sample.locationName}`}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#CBDCEB] hover:bg-rose-50 text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
