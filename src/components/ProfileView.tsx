import React, { useMemo, useState } from 'react';
import {
  Check,
  Cloud,
  Cpu,
  FlaskConical,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  UserRound,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  USER_ROLES,
  UserProfile,
  UserRole,
  WaterSampleRecord,
} from '../types/water';
import { PARAMETER_RULE_SPECS } from '../utils/waterAnalysisEngine';
import { PWAInstallButton } from './PWAInstallButton';
import { ClassificationIndicator } from './StatusIndicators';

interface ProfileViewProps {
  profile: UserProfile;
  isCloudSynced: boolean;
  samples: WaterSampleRecord[];
  onSaveProfile: (updates: {
    displayName: string;
    role: UserRole;
    organization?: string;
  }) => Promise<void>;
  onOpenSignIn: () => void;
  onLogout: () => Promise<void>;
  onFilterByLocation: (locationName: string) => void;
  onStartTestAtLocation: (locationName: string) => void;
}

export function ProfileView({
  profile,
  isCloudSynced,
  samples,
  onSaveProfile,
  onOpenSignIn,
  onLogout,
  onFilterByLocation,
  onStartTestAtLocation,
}: ProfileViewProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [role, setRole] = useState<UserRole>(profile.role);
  const [organization, setOrganization] = useState(profile.organization || '');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const locationStats = useMemo(() => {
    const grouped = new Map<
      string,
      { locationName: string; samples: WaterSampleRecord[]; avgScore: number }
    >();
    samples.forEach((s) => {
      const key = s.locationName.trim();
      const entry = grouped.get(key) || { locationName: key, samples: [], avgScore: 0 };
      entry.samples.push(s);
      grouped.set(key, entry);
    });
    return Array.from(grouped.values()).map((entry) => ({
      ...entry,
      avgScore: Math.round(
        entry.samples.reduce((sum, item) => sum + item.overallScore, 0) / entry.samples.length
      ),
      latest: entry.samples[0],
    }));
  }, [samples]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSavedNotice(false);
    if (!displayName.trim()) {
      setErrorMsg('Display name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await onSaveProfile({
        displayName: displayName.trim(),
        role,
        organization: organization.trim(),
      });
      setSavedNotice(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Access Status & Profile Settings */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-[#DCE8F5] rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#0A2540] text-white flex items-center justify-center shrink-0">
                <UserRound className="w-5 h-5 text-sky-300" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-bold text-[#0A2540] truncate">{profile.displayName}</h1>
                <p className="text-xs text-slate-500 truncate">
                  {isCloudSynced ? profile.email : 'Free & Open for Everyone'}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F4F8FC] border border-[#E2EDF8] text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-[#0A2540]">
                <Cloud className="w-4 h-4 text-[#0284C7]" />
                <span>{isCloudSynced ? 'Firebase Spark Free Sync Active' : 'Free Static Local Storage'}</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                {isCloudSynced
                  ? 'All samples and profiles are synced to Firebase Firestore (Spark free tier).'
                  : 'Runs 100% in your browser with zero billing, zero paid APIs, and zero subscription. Sign in optionally for free-tier cloud sync.'}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <PWAInstallButton variant="card" />
            {isCloudSynced ? (
              <button
                type="button"
                onClick={() => void onLogout()}
                className="w-full min-h-[44px] px-4 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenSignIn}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In for Cloud Sync</span>
              </button>
            )}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 bg-white border border-[#DCE8F5] rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#EEF4FA] pb-3">
            <h2 className="text-base font-bold text-[#0A2540]">Analyst & Project Details</h2>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <Check className="w-3.5 h-3.5" />
                Saved
              </span>
            )}
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Name (Shown on PDF Reports)
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.maxDisplayNameLength}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#CBDCEB] bg-white text-sm text-[#0A2540]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#CBDCEB] bg-white text-sm text-[#0A2540] capitalize"
              >
                {USER_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r.charAt(0).toUpperCase() + r.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              School / Class / Organization
            </label>
            <input
              type="text"
              maxLength={BLUEPRINT_LIMITS.maxOrganizationLength}
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="e.g. CBSE Class 12 AI Project"
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#CBDCEB] bg-white text-sm text-[#0A2540]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[42px] px-5 rounded-xl bg-[#0A2540] hover:bg-[#0F3460] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Save Details</span>
          </button>
        </form>
      </section>

      {/* Location Management Hub */}
      <section className="bg-white border border-[#DCE8F5] rounded-2xl p-5 space-y-3.5">
        <div>
          <h2 className="text-base font-bold text-[#0A2540]">
            Location Management ({locationStats.length})
          </h2>
          <p className="text-xs text-slate-500">
            Jump to historical logs or start a new water test for any monitored location.
          </p>
        </div>

        {locationStats.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">No locations logged yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {locationStats.map((loc) => (
              <div
                key={loc.locationName}
                className="p-3.5 rounded-xl bg-[#F8FBFF] border border-[#E2EDF8] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5 text-sm font-bold text-[#0A2540]">
                    <MapPin className="w-4 h-4 text-[#0D9488] shrink-0" />
                    <span className="truncate">{loc.locationName}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{loc.samples.length} sample(s)</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Avg{' '}
                      <strong className="font-mono tabular-nums text-[#0A2540]">
                        {loc.avgScore}/100
                      </strong>
                    </span>
                    <ClassificationIndicator classification={loc.latest.classification} size="sm" />
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onFilterByLocation(loc.locationName)}
                    className="min-h-[36px] px-3 rounded-lg border border-[#CBDCEB] bg-white hover:bg-[#F4F8FC] text-xs font-semibold text-[#0A2540] cursor-pointer"
                  >
                    History
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartTestAtLocation(loc.locationName)}
                    className="min-h-[36px] px-3 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>Test</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Transparent Rule-Based AI Reference Table */}
      <section className="bg-white border border-[#DCE8F5] rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-[#0284C7]" />
          <h2 className="text-base font-bold text-[#0A2540]">
            Rule-Based AI Reference Thresholds (WHO / BIS)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#E2EDF8] text-slate-500">
                <th className="py-2 pr-4 font-semibold">Parameter</th>
                <th className="py-2 px-4 font-semibold">Weight</th>
                <th className="py-2 px-4 font-semibold text-emerald-700">Safe (Green)</th>
                <th className="py-2 pl-4 font-semibold text-amber-700">Attention (Orange)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF4FA]">
              {PARAMETER_RULE_SPECS.map((spec) => (
                <tr key={spec.key}>
                  <td className="py-2 pr-4 font-semibold text-[#0A2540]">
                    {spec.label} ({spec.unit})
                  </td>
                  <td className="py-2 px-4 font-mono tabular-nums">
                    {Math.round(spec.weight * 100)}%
                  </td>
                  <td className="py-2 px-4 font-mono tabular-nums text-emerald-700">
                    {spec.safeRangeText}
                  </td>
                  <td className="py-2 pl-4 font-mono tabular-nums text-amber-700">
                    {spec.attentionRangeText}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
