import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, updateProfile, User } from 'firebase/auth';
import {
  BookOpen,
  Cloud,
  Droplets,
  FlaskConical,
  History,
  LayoutDashboard,
  Loader2,
  UserRound,
} from 'lucide-react';
import { AuthModal } from './components/AuthScreen';
import { AwarenessView } from './components/AwarenessView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HistoryView } from './components/HistoryView';
import { ProfileView } from './components/ProfileView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { ResultsView } from './components/ResultsView';
import { TestWaterView } from './components/TestWaterView';
import { auth, formatCloudSyncNotice } from './firebase';
import {
  createWaterSampleInFirestore,
  deleteWaterSampleFromFirestore,
  ensureUserProfile,
  loadGuestSamples,
  resetGuestSamplesToDemo,
  saveGuestSamples,
  seedDemoSamplesToFirestore,
  subscribeUserWaterSamples,
  updateUserProfileRecord,
  updateWaterSampleMetadata,
} from './services/waterService';
import {
  AppTab,
  UserProfile,
  UserRole,
  WaterReadingsInput,
  WaterSampleRecord,
  WaterSourceType,
} from './types/water';
import { analyzeWaterSample } from './utils/waterAnalysisEngine';

const LOCAL_PROFILE_STORAGE_KEY = 'aquaguard_local_profile_v1';

function loadLocalProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILE_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as UserProfile;
    }
  } catch {
    // Fallback
  }
  return {
    uid: 'local_user',
    displayName: 'Class 12 AI Student',
    email: 'open-access@aquaguard.local',
    role: 'student',
    organization: 'CBSE Class 12 AI Project · SDG 6',
  };
}

function AquaGuardShell() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile>(loadLocalProfile);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const [samples, setSamples] = useState<WaterSampleRecord[]>(loadGuestSamples);
  const [loadingSamples, setLoadingSamples] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [selectedSample, setSelectedSample] = useState<WaterSampleRecord | null>(null);
  const [prefillLocation, setPrefillLocation] = useState<string>('');
  const [historyLocationFilter, setHistoryLocationFilter] = useState<string>('all');
  const [submittingSample, setSubmittingSample] = useState(false);
  const [seedingDemo, setSeedingDemo] = useState(false);
  const autoSeededUidRef = useRef<string | null>(null);

  // Listen to Firebase Auth state (non-blocking: everyone can use app immediately!)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const loadedProfile = await ensureUserProfile({
            uid: user.uid,
            displayName: user.displayName || user.email?.split('@')[0] || 'AquaGuard User',
            email: user.email || 'user@aquaguard.app',
          });
          setProfile(loadedProfile);
        } catch (err) {
          setDataError(formatCloudSyncNotice(err));
        }
      } else {
        setProfile(loadLocalProfile());
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Load local samples when not signed in, or subscribe to Firestore when signed in
  useEffect(() => {
    if (!authReady) return;

    if (!firebaseUser) {
      setSamples(loadGuestSamples());
      setLoadingSamples(false);
      setDataError(null);
      return;
    }

    setLoadingSamples(true);
    setDataError(null);
    const unsubscribe = subscribeUserWaterSamples(
      firebaseUser.uid,
      (records) => {
        if (records.length === 0 && autoSeededUidRef.current !== firebaseUser.uid) {
          autoSeededUidRef.current = firebaseUser.uid;
          void seedDemoSamplesToFirestore(firebaseUser.uid).catch((err) => {
            setDataError(formatCloudSyncNotice(err));
            setSamples(loadGuestSamples());
            setLoadingSamples(false);
          });
          return;
        }
        setSamples(records);
        setLoadingSamples(false);
      },
      (err) => {
        setDataError(formatCloudSyncNotice(err));
        setSamples(loadGuestSamples());
        setLoadingSamples(false);
      }
    );

    return () => unsubscribe();
  }, [authReady, firebaseUser]);

  const existingLocations = useMemo(() => {
    return Array.from(new Set(samples.map((s) => s.locationName.trim()))).sort();
  }, [samples]);

  const handleLogout = async () => {
    setSelectedSample(null);
    if (firebaseUser) {
      await signOut(auth);
      setProfile(loadLocalProfile());
      setSamples(loadGuestSamples());
    }
  };

  const handleSubmitSample = async (input: WaterReadingsInput) => {
    setSubmittingSample(true);
    setDataError(null);
    try {
      const analysis = analyzeWaterSample(input);

      if (!firebaseUser) {
        const record: WaterSampleRecord = {
          id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          userId: 'local_user',
          ...input,
          overallScore: analysis.overallScore,
          classification: analysis.classification,
          summaryExplanation: analysis.summaryExplanation,
          abnormalParameters: analysis.abnormalParameters,
          recommendations: analysis.recommendations,
          parameterStatuses: analysis.parameterStatuses,
          createdAtIso: new Date().toISOString(),
        };
        const updated = [record, ...samples].sort((a, b) =>
          b.collectedAt.localeCompare(a.collectedAt)
        );
        setSamples(updated);
        saveGuestSamples(updated);
        setSelectedSample(record);
        setActiveTab('history');
      } else {
        try {
          const created = await createWaterSampleInFirestore(firebaseUser.uid, input, analysis);
          setSelectedSample(created);
          setActiveTab('history');
        } catch (cloudErr) {
          setDataError(formatCloudSyncNotice(cloudErr));
          const fallbackRecord: WaterSampleRecord = {
            id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            userId: 'local_user',
            ...input,
            overallScore: analysis.overallScore,
            classification: analysis.classification,
            summaryExplanation: analysis.summaryExplanation,
            abnormalParameters: analysis.abnormalParameters,
            recommendations: analysis.recommendations,
            parameterStatuses: analysis.parameterStatuses,
            createdAtIso: new Date().toISOString(),
          };
          const updated = [fallbackRecord, ...samples].sort((a, b) =>
            b.collectedAt.localeCompare(a.collectedAt)
          );
          setSamples(updated);
          saveGuestSamples(updated);
          setSelectedSample(fallbackRecord);
          setActiveTab('history');
        }
      }
    } finally {
      setSubmittingSample(false);
    }
  };

  const handleUpdateSampleMetadata = async (
    sampleId: string,
    updates: { locationName: string; waterSourceType: WaterSourceType; notes?: string }
  ) => {
    if (!firebaseUser) {
      const updated = samples.map((s) =>
        s.id === sampleId
          ? {
              ...s,
              locationName: updates.locationName,
              waterSourceType: updates.waterSourceType,
              notes: updates.notes || undefined,
            }
          : s
      );
      setSamples(updated);
      saveGuestSamples(updated);
      return;
    }
    await updateWaterSampleMetadata(sampleId, updates);
  };

  const handleDeleteSample = async (sampleId: string) => {
    if (selectedSample?.id === sampleId) {
      setSelectedSample(null);
    }
    if (!firebaseUser) {
      const updated = samples.filter((s) => s.id !== sampleId);
      setSamples(updated);
      saveGuestSamples(updated);
      return;
    }
    await deleteWaterSampleFromFirestore(sampleId);
  };

  const handleLoadDemoSamples = async () => {
    setSeedingDemo(true);
    setDataError(null);
    try {
      if (!firebaseUser) {
        setSamples(resetGuestSamplesToDemo());
      } else {
        await seedDemoSamplesToFirestore(firebaseUser.uid);
      }
    } catch (err) {
      setDataError(formatCloudSyncNotice(err));
    } finally {
      setSeedingDemo(false);
    }
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    role: UserRole;
    organization?: string;
  }) => {
    if (!firebaseUser) {
      const nextProfile: UserProfile = {
        ...profile,
        displayName: updates.displayName,
        role: updates.role,
        organization: updates.organization,
      };
      setProfile(nextProfile);
      try {
        localStorage.setItem(LOCAL_PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
      } catch {
        // Ignore storage error
      }
      return;
    }
    await updateProfile(firebaseUser, { displayName: updates.displayName });
    await updateUserProfileRecord(firebaseUser.uid, updates);
    setProfile((prev) => ({
      ...prev,
      displayName: updates.displayName,
      role: updates.role,
      organization: updates.organization,
    }));
  };

  const handleNavigate = (tab: AppTab) => {
    setSelectedSample(null);
    if (tab !== 'history') {
      setHistoryLocationFilter('all');
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartTestAtLocation = (locationName: string) => {
    setSelectedSample(null);
    setPrefillLocation(locationName);
    setActiveTab('test');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFilterHistoryByLocation = (locationName: string) => {
    setSelectedSample(null);
    setHistoryLocationFilter(locationName);
    setActiveTab('history');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: Array<{ id: AppTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'test', label: 'Test', icon: FlaskConical },
    { id: 'history', label: 'History', icon: History },
    { id: 'awareness', label: 'SDG 6', icon: BookOpen },
    { id: 'profile', label: 'Profile', icon: UserRound },
  ];

  const isCloudSynced = Boolean(firebaseUser);

  return (
    <div className="min-h-screen bg-[#F4F8FC] text-[#0A2540] pb-24 lg:pb-28">
      {/* Compact Sticky Top App Bar */}
      <header className="sticky top-0 z-30 h-[54px] bg-white/90 backdrop-blur-md border-b border-[#DCE8F5]">
        <div className="max-w-6xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="flex items-center gap-2 whitespace-nowrap min-w-0 cursor-pointer"
          >
            <span className="w-8 h-8 rounded-lg bg-[#0A2540] flex items-center justify-center shrink-0">
              <Droplets className="w-4 h-4 text-sky-300" />
            </span>
            <span className="font-display font-bold text-base sm:text-lg tracking-tight text-[#0A2540] truncate">
              AquaGuard
            </span>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <PWAInstallButton variant="header" />

            <button
              type="button"
              onClick={() => handleNavigate('test')}
              className="hidden md:inline-flex min-h-[36px] px-3 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Test Water</span>
            </button>

            {isCloudSynced ? (
              <button
                type="button"
                onClick={() => handleNavigate('profile')}
                className="min-h-[36px] px-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline max-w-[120px] truncate">
                  {profile.displayName}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="min-h-[36px] px-2.5 sm:px-3 rounded-lg border border-[#CBDCEB] bg-white hover:bg-[#F4F8FC] text-xs font-semibold text-[#0A2540] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                <span className="sm:hidden">Sync</span>
                <span className="hidden sm:inline">Cloud Sync</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <OfflineIndicator />

      {/* Main Content Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
        {dataError && (
          <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-900 flex items-start justify-between gap-3">
            <span>
              <strong>Sync Notice:</strong> {dataError}
            </span>
            <button
              type="button"
              onClick={() => setDataError(null)}
              className="text-xs font-semibold text-amber-900 hover:underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {loadingSamples ? (
          <div className="bg-white border border-[#DCE8F5] rounded-2xl p-12 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-7 h-7 text-[#0284C7] animate-spin" />
            <p className="text-sm text-slate-600">Loading water quality records...</p>
          </div>
        ) : selectedSample ? (
          <ResultsView
            sample={selectedSample}
            analystName={profile.displayName}
            onBackToHistory={() => {
              setSelectedSample(null);
              setActiveTab('history');
            }}
            onNewTest={() => {
              setSelectedSample(null);
              setActiveTab('test');
            }}
          />
        ) : activeTab === 'dashboard' ? (
          <DashboardView
            userName={profile.displayName}
            isCloudSynced={isCloudSynced}
            samples={samples}
            onNavigate={handleNavigate}
            onSelectSample={(sample) => setSelectedSample(sample)}
            onStartTestAtLocation={handleStartTestAtLocation}
          />
        ) : activeTab === 'test' ? (
          <TestWaterView
            initialLocation={prefillLocation}
            existingLocations={existingLocations}
            submitting={submittingSample}
            onSubmitSample={handleSubmitSample}
          />
        ) : activeTab === 'history' ? (
          <HistoryView
            samples={samples}
            analystName={profile.displayName}
            initialLocationFilter={historyLocationFilter}
            seedingDemo={seedingDemo}
            onLoadDemoSamples={handleLoadDemoSamples}
            onSelectSample={(sample) => setSelectedSample(sample)}
            onUpdateSampleMetadata={handleUpdateSampleMetadata}
            onDeleteSample={handleDeleteSample}
          />
        ) : activeTab === 'awareness' ? (
          <AwarenessView />
        ) : (
          <ProfileView
            profile={profile}
            isCloudSynced={isCloudSynced}
            samples={samples}
            onSaveProfile={handleSaveProfile}
            onOpenSignIn={() => setShowAuthModal(true)}
            onLogout={handleLogout}
            onFilterByLocation={handleFilterHistoryByLocation}
            onStartTestAtLocation={handleStartTestAtLocation}
          />
        )}
      </main>

      {/* Responsive Bottom Navigation Bar */}
      <nav
        aria-label="Primary Bottom Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#DCE8F5] lg:bottom-4 lg:left-1/2 lg:-translate-x-1/2 lg:right-auto lg:w-[560px] lg:rounded-2xl lg:border lg:shadow-lg pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1 sm:px-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id && !selectedSample;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#0284C7] bg-sky-50/70'
                    : 'text-slate-500 hover:text-[#0A2540]'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                <span className="text-[11px] font-semibold mt-1 whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onSuccess={() => setShowAuthModal(false)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AquaGuardShell />
    </ErrorBoundary>
  );
}
