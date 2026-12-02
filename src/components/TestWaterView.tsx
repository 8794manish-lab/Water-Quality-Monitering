import React, { useEffect, useState } from 'react';
import { CalendarClock, FlaskConical, Loader2, MapPin, RotateCcw, Sparkles } from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  WATER_SOURCE_TYPES,
  WaterReadingsInput,
  WaterSourceType,
} from '../types/water';
import {
  PARAMETER_RULE_SPECS,
  SAMPLE_PRESETS,
  validateWaterReadings,
} from '../utils/waterAnalysisEngine';

interface TestWaterViewProps {
  initialLocation?: string;
  existingLocations: string[];
  submitting: boolean;
  onSubmitSample: (input: WaterReadingsInput) => Promise<void>;
}

function getCurrentLocalDateTime(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

export function TestWaterView({
  initialLocation,
  existingLocations,
  submitting,
  onSubmitSample,
}: TestWaterViewProps) {
  const [locationName, setLocationName] = useState(initialLocation || '');
  const [waterSourceType, setWaterSourceType] = useState<WaterSourceType>('Tap Water');
  const [collectedAt, setCollectedAt] = useState(getCurrentLocalDateTime());
  const [ph, setPh] = useState('7.2');
  const [turbidity, setTurbidity] = useState('0.6');
  const [dissolvedOxygen, setDissolvedOxygen] = useState('7.8');
  const [tds, setTds] = useState('185');
  const [conductivity, setConductivity] = useState('290');
  const [temperature, setTemperature] = useState('21.5');
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (initialLocation) {
      setLocationName(initialLocation);
    }
  }, [initialLocation]);

  const applyPreset = (presetId: string) => {
    const preset = SAMPLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setLocationName(preset.values.locationName);
    setWaterSourceType(preset.values.waterSourceType);
    setPh(String(preset.values.ph));
    setTurbidity(String(preset.values.turbidity));
    setDissolvedOxygen(String(preset.values.dissolvedOxygen));
    setTds(String(preset.values.tds));
    setConductivity(String(preset.values.conductivity));
    setTemperature(String(preset.values.temperature));
    setNotes(preset.values.notes || '');
    setFieldErrors({});
    setSubmitError(null);
  };

  const resetForm = () => {
    setLocationName('');
    setWaterSourceType('Tap Water');
    setCollectedAt(getCurrentLocalDateTime());
    setPh('');
    setTurbidity('');
    setDissolvedOxygen('');
    setTds('');
    setConductivity('');
    setTemperature('');
    setNotes('');
    setFieldErrors({});
    setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const parsedInput: WaterReadingsInput = {
      locationName: locationName.trim(),
      waterSourceType,
      collectedAt,
      ph: ph.trim() === '' ? Number.NaN : Number(ph),
      turbidity: turbidity.trim() === '' ? Number.NaN : Number(turbidity),
      dissolvedOxygen: dissolvedOxygen.trim() === '' ? Number.NaN : Number(dissolvedOxygen),
      tds: tds.trim() === '' ? Number.NaN : Number(tds),
      conductivity: conductivity.trim() === '' ? Number.NaN : Number(conductivity),
      temperature: temperature.trim() === '' ? Number.NaN : Number(temperature),
      notes: notes.trim() || undefined,
    };

    const errors = validateWaterReadings(parsedInput);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    try {
      await onSubmitSample(parsedInput);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save water sample.');
    }
  };

  const numericBindings: Record<
    string,
    { value: string; setter: (val: string) => void; step: string; placeholder: string }
  > = {
    ph: { value: ph, setter: setPh, step: '0.1', placeholder: 'e.g. 7.2' },
    turbidity: { value: turbidity, setter: setTurbidity, step: '0.1', placeholder: 'e.g. 0.8' },
    dissolvedOxygen: {
      value: dissolvedOxygen,
      setter: setDissolvedOxygen,
      step: '0.1',
      placeholder: 'e.g. 7.5',
    },
    tds: { value: tds, setter: setTds, step: '1', placeholder: 'e.g. 210' },
    conductivity: {
      value: conductivity,
      setter: setConductivity,
      step: '1',
      placeholder: 'e.g. 320',
    },
    temperature: { value: temperature, setter: setTemperature, step: '0.1', placeholder: 'e.g. 22.0' },
  };

  return (
    <div className="space-y-5">
      {/* Header & Quick Demo Presets */}
      <div className="bg-white border border-[#DCE8F5] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0A2540]">
            Water Quality Testing & AI Analysis
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Enter six water parameters to run a transparent rule-based WQI analysis following{' '}
            <strong className="text-[#0A2540]">WHO Drinking-Water Quality Guidelines</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">Sample Presets:</span>
          {SAMPLE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#CBDCEB] bg-[#F8FBFF] hover:bg-[#E6F0FA] text-xs font-semibold text-[#0A2540] transition-colors whitespace-nowrap cursor-pointer"
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      {submitError && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {submitError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left/Main Column: 6 Water Parameters */}
        <div className="lg:col-span-2 bg-white border border-[#DCE8F5] rounded-2xl p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-[#EEF4FA] pb-3">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-[#0284C7]" />
              <h2 className="text-base font-bold text-[#0A2540]">Measured Water Parameters</h2>
            </div>
            <button
              type="button"
              onClick={resetForm}
              className="min-h-[36px] px-2.5 text-xs font-semibold text-slate-500 hover:text-[#0A2540] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {PARAMETER_RULE_SPECS.map((spec) => {
              const binding = numericBindings[spec.key];
              const error = fieldErrors[spec.key];
              return (
                <div
                  key={spec.key}
                  className={`p-4 rounded-xl border transition-colors ${
                    error
                      ? 'border-rose-300 bg-rose-50/40'
                      : 'border-[#DCE8F5] bg-[#F8FBFF]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor={`input-${spec.key}`}
                      className="text-sm font-semibold text-[#0A2540]"
                    >
                      {spec.label}
                    </label>
                    <span className="text-xs font-mono text-slate-500">{spec.unit}</span>
                  </div>

                  <input
                    id={`input-${spec.key}`}
                    type="number"
                    inputMode="decimal"
                    step={binding.step}
                    min={spec.minValid}
                    max={spec.maxValid}
                    value={binding.value}
                    onChange={(e) => {
                      binding.setter(e.target.value);
                      if (fieldErrors[spec.key]) {
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next[spec.key];
                          return next;
                        });
                      }
                    }}
                    placeholder={binding.placeholder}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBDCEB] bg-white font-mono tabular-nums text-base font-semibold text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
                  />

                  <div className="flex items-center justify-between mt-2 text-[11px] text-slate-500">
                    <span>WHO Safe: {spec.safeRangeText}</span>
                    <span>
                      Bounds: {spec.minValid}–{spec.maxValid}
                    </span>
                  </div>

                  {error && <p className="text-xs font-medium text-rose-700 mt-1.5">{error}</p>}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Sample Location, Time, Notes & Submit */}
        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-[#EEF4FA] pb-3">
              <MapPin className="w-5 h-5 text-[#0D9488]" />
              <h2 className="text-base font-bold text-[#0A2540]">Location & Collection Details</h2>
            </div>

            <div>
              <label
                htmlFor="input-locationName"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Water Sample Location *
              </label>
              <input
                id="input-locationName"
                type="text"
                maxLength={BLUEPRINT_LIMITS.maxLocationNameLength}
                value={locationName}
                onChange={(e) => {
                  setLocationName(e.target.value);
                  if (fieldErrors.locationName) {
                    setFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.locationName;
                      return next;
                    });
                  }
                }}
                placeholder="e.g. School Chemistry Tap or River Bank"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBDCEB] bg-white text-sm text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
              />
              {fieldErrors.locationName && (
                <p className="text-xs font-medium text-rose-700 mt-1">{fieldErrors.locationName}</p>
              )}

              {existingLocations.length > 0 && (
                <div className="mt-2">
                  <span className="text-[11px] text-slate-500 block mb-1">Saved locations:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {existingLocations.slice(0, 4).map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => setLocationName(loc)}
                        className="px-2.5 py-1 rounded-md bg-[#F4F8FC] hover:bg-[#E2EDF8] text-[11px] font-medium text-[#0A2540] truncate max-w-[160px] cursor-pointer"
                      >
                        {loc}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="input-sourceType"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Water Source Type
              </label>
              <select
                id="input-sourceType"
                value={waterSourceType}
                onChange={(e) => setWaterSourceType(e.target.value as WaterSourceType)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBDCEB] bg-white text-sm text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
              >
                {WATER_SOURCE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="input-collectedAt"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Date & Time of Collection *
              </label>
              <div className="relative">
                <input
                  id="input-collectedAt"
                  type="datetime-local"
                  value={collectedAt}
                  onChange={(e) => setCollectedAt(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#CBDCEB] bg-white text-sm font-mono text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
                />
              </div>
              {fieldErrors.collectedAt && (
                <p className="text-xs font-medium text-rose-700 mt-1">{fieldErrors.collectedAt}</p>
              )}
              <button
                type="button"
                onClick={() => setCollectedAt(getCurrentLocalDateTime())}
                className="mt-1.5 text-[11px] font-semibold text-[#0284C7] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <CalendarClock className="w-3 h-3" />
                <span>Use current time</span>
              </button>
            </div>

            <div>
              <label
                htmlFor="input-notes"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Field Observations (Optional)
              </label>
              <textarea
                id="input-notes"
                rows={3}
                maxLength={BLUEPRINT_LIMITS.maxNotesLength}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Color, odor, weather conditions, or filtration stage..."
                className="w-full p-3 rounded-xl border border-[#CBDCEB] bg-white text-sm text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
              />
              {fieldErrors.notes && (
                <p className="text-xs font-medium text-rose-700 mt-1">{fieldErrors.notes}</p>
              )}
            </div>
          </div>

          <div className="pt-2 space-y-2.5">
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] px-5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analysing & Saving...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Submit & Analyse Sample</span>
                </>
              )}
            </button>
            <p className="text-[11px] text-slate-500 leading-relaxed text-center">
              Evaluated transparently with our weighted rule-based WQI expert system and saved to
              your history.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
