import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BLUEPRINT_LIMITS,
  UserProfile,
  UserRole,
  WaterAnalysisResult,
  WaterReadingsInput,
  WaterSampleRecord,
} from '../types/water';
import { analyzeWaterSample } from '../utils/waterAnalysisEngine';

const GUEST_STORAGE_KEY = 'aquaguard_guest_samples_v3';

export function buildDemoSeedInputs(): WaterReadingsInput[] {
  const now = Date.now();
  const hour = 1000 * 60 * 60;
  return [
    {
      locationName: 'School Campus RO Station',
      waterSourceType: 'Filtered / RO',
      collectedAt: new Date(now - 3 * hour).toISOString().slice(0, 16),
      ph: 7.2,
      turbidity: 0.3,
      dissolvedOxygen: 8.4,
      tds: 122,
      conductivity: 195,
      temperature: 19.2,
      notes: 'Morning drinking fountain sample after filter flush.',
    },
    {
      locationName: 'Municipal Tap · Block C',
      waterSourceType: 'Municipal Supply',
      collectedAt: new Date(now - 18 * hour).toISOString().slice(0, 16),
      ph: 7.4,
      turbidity: 0.7,
      dissolvedOxygen: 7.7,
      tds: 245,
      conductivity: 375,
      temperature: 21.6,
      notes: 'Clear municipal supply line reading.',
    },
    {
      locationName: 'Sector 14 Borewell #2',
      waterSourceType: 'Groundwater / Borewell',
      collectedAt: new Date(now - 38 * hour).toISOString().slice(0, 16),
      ph: 7.9,
      turbidity: 2.2,
      dissolvedOxygen: 5.2,
      tds: 710,
      conductivity: 1080,
      temperature: 23.6,
      notes: 'Elevated mineral hardness and conductivity observed.',
    },
    {
      locationName: 'Yamuna Canal Monitoring Point',
      waterSourceType: 'River / Lake',
      collectedAt: new Date(now - 64 * hour).toISOString().slice(0, 16),
      ph: 5.7,
      turbidity: 14.2,
      dissolvedOxygen: 3.1,
      tds: 1180,
      conductivity: 1790,
      temperature: 29.2,
      notes: 'Surface foam and silt runoff observed near bank.',
    },
    {
      locationName: 'Community Overhead Tank',
      waterSourceType: 'Tap Water',
      collectedAt: new Date(now - 92 * hour).toISOString().slice(0, 16),
      ph: 7.6,
      turbidity: 1.8,
      dissolvedOxygen: 6.4,
      tds: 390,
      conductivity: 580,
      temperature: 25.6,
      notes: 'Warm afternoon tank reading; sediment cleaning scheduled.',
    },
    {
      locationName: 'Rainwater Harvesting Tank A',
      waterSourceType: 'Rainwater',
      collectedAt: new Date(now - 122 * hour).toISOString().slice(0, 16),
      ph: 6.8,
      turbidity: 0.8,
      dissolvedOxygen: 8.0,
      tds: 82,
      conductivity: 140,
      temperature: 20.5,
      notes: 'Collected post-rain with first-flush diverter enabled.',
    },
    {
      locationName: 'Green Park Handpump #1',
      waterSourceType: 'Groundwater / Borewell',
      collectedAt: new Date(now - 156 * hour).toISOString().slice(0, 16),
      ph: 8.4,
      turbidity: 3.6,
      dissolvedOxygen: 4.5,
      tds: 890,
      conductivity: 1320,
      temperature: 24.9,
      notes: 'High TDS and mild turbidity after monsoon seepage.',
    },
    {
      locationName: 'School Chemistry Lab Tap',
      waterSourceType: 'Municipal Supply',
      collectedAt: new Date(now - 196 * hour).toISOString().slice(0, 16),
      ph: 7.1,
      turbidity: 0.6,
      dissolvedOxygen: 7.5,
      tds: 215,
      conductivity: 330,
      temperature: 21.0,
      notes: 'Class 12 AI practical sensor calibration reading.',
    },
    {
      locationName: 'East Drain Confluence',
      waterSourceType: 'River / Lake',
      collectedAt: new Date(now - 240 * hour).toISOString().slice(0, 16),
      ph: 5.5,
      turbidity: 18.5,
      dissolvedOxygen: 2.6,
      tds: 1420,
      conductivity: 2140,
      temperature: 30.8,
      notes: 'Severe organic load and turbid discharge recorded.',
    },
    {
      locationName: 'School Campus RO Station',
      waterSourceType: 'Filtered / RO',
      collectedAt: new Date(now - 290 * hour).toISOString().slice(0, 16),
      ph: 7.1,
      turbidity: 0.5,
      dissolvedOxygen: 7.9,
      tds: 142,
      conductivity: 225,
      temperature: 20.1,
      notes: 'Baseline reading from two weeks ago.',
    },
  ];
}

function buildGuestSeedSamples(): WaterSampleRecord[] {
  return buildDemoSeedInputs().map((seed, index) => {
    const analysis = analyzeWaterSample(seed);
    return {
      id: `demo_sample_${index + 1}`,
      userId: 'guest_local',
      ...seed,
      overallScore: analysis.overallScore,
      classification: analysis.classification,
      summaryExplanation: analysis.summaryExplanation,
      abnormalParameters: analysis.abnormalParameters,
      recommendations: analysis.recommendations,
      parameterStatuses: analysis.parameterStatuses,
      createdAtIso: seed.collectedAt,
    };
  });
}

export function loadGuestSamples(): WaterSampleRecord[] {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) {
      const seeded = buildGuestSeedSamples();
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as WaterSampleRecord[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : buildGuestSeedSamples();
  } catch {
    return buildGuestSeedSamples();
  }
}

export function resetGuestSamplesToDemo(): WaterSampleRecord[] {
  const seeded = buildGuestSeedSamples();
  saveGuestSamples(seeded);
  return seeded;
}

export function saveGuestSamples(samples: WaterSampleRecord[]): void {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(samples));
  } catch {
    // Ignore storage quota issues
  }
}

export async function ensureUserProfile(params: {
  uid: string;
  displayName: string;
  email: string;
  role?: UserRole;
  organization?: string;
}): Promise<UserProfile> {
  const path = `users/${params.uid}`;
  const userRef = doc(db, 'users', params.uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: data.uid,
        displayName: data.displayName,
        email: data.email,
        role: data.role,
        organization: data.organization,
      };
    }

    const safeName = (params.displayName || 'AquaGuard User')
      .trim()
      .slice(0, BLUEPRINT_LIMITS.maxDisplayNameLength);
    const safeEmail = (params.email || 'user@aquaguard.local')
      .trim()
      .slice(0, BLUEPRINT_LIMITS.maxEmailLength);
    const role: UserRole = params.role || 'student';

    const payload: Record<string, unknown> = {
      uid: params.uid,
      displayName: safeName || 'AquaGuard User',
      email: safeEmail,
      role,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (params.organization?.trim()) {
      payload.organization = params.organization
        .trim()
        .slice(0, BLUEPRINT_LIMITS.maxOrganizationLength);
    }

    await setDoc(userRef, payload);

    return {
      uid: params.uid,
      displayName: payload.displayName as string,
      email: safeEmail,
      role,
      organization: payload.organization as string | undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileRecord(
  uid: string,
  updates: { displayName: string; role: UserRole; organization?: string }
): Promise<void> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  try {
    await updateDoc(userRef, {
      displayName: updates.displayName.trim().slice(0, BLUEPRINT_LIMITS.maxDisplayNameLength),
      role: updates.role,
      organization: (updates.organization || '')
        .trim()
        .slice(0, BLUEPRINT_LIMITS.maxOrganizationLength),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserWaterSamples(
  uid: string,
  onSamples: (samples: WaterSampleRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'waterSamples';
  const q = query(collection(db, path), where('userId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: WaterSampleRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId),
          locationName: String(data.locationName),
          waterSourceType: data.waterSourceType,
          collectedAt: String(data.collectedAt),
          ph: Number(data.ph),
          turbidity: Number(data.turbidity),
          dissolvedOxygen: Number(data.dissolvedOxygen),
          tds: Number(data.tds),
          conductivity: Number(data.conductivity),
          temperature: Number(data.temperature),
          overallScore: Number(data.overallScore),
          classification: data.classification,
          summaryExplanation: String(data.summaryExplanation),
          abnormalParameters: Array.isArray(data.abnormalParameters) ? data.abnormalParameters : [],
          recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
          parameterStatuses: data.parameterStatuses,
          notes: data.notes ? String(data.notes) : undefined,
        };
      });

      items.sort((a, b) => b.collectedAt.localeCompare(a.collectedAt));
      onSamples(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createWaterSampleInFirestore(
  uid: string,
  input: WaterReadingsInput,
  analysis: WaterAnalysisResult
): Promise<WaterSampleRecord> {
  const sampleId = `sample_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `waterSamples/${sampleId}`;
  const sampleRef = doc(db, 'waterSamples', sampleId);

  const sanitizedLocation = input.locationName
    .trim()
    .slice(0, BLUEPRINT_LIMITS.maxLocationNameLength);
  const sanitizedNotes = input.notes?.trim().slice(0, BLUEPRINT_LIMITS.maxNotesLength);

  const payload: Record<string, unknown> = {
    userId: uid,
    locationName: sanitizedLocation,
    waterSourceType: input.waterSourceType,
    collectedAt: input.collectedAt.slice(0, 40),
    ph: Number(input.ph),
    turbidity: Number(input.turbidity),
    dissolvedOxygen: Number(input.dissolvedOxygen),
    tds: Number(input.tds),
    conductivity: Number(input.conductivity),
    temperature: Number(input.temperature),
    overallScore: analysis.overallScore,
    classification: analysis.classification,
    summaryExplanation: analysis.summaryExplanation.slice(0, BLUEPRINT_LIMITS.maxSummaryLength),
    abnormalParameters: analysis.abnormalParameters.slice(0, BLUEPRINT_LIMITS.maxAbnormalParameters),
    recommendations: analysis.recommendations.slice(0, BLUEPRINT_LIMITS.maxRecommendations),
    parameterStatuses: analysis.parameterStatuses,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (sanitizedNotes) {
    payload.notes = sanitizedNotes;
  }

  try {
    await setDoc(sampleRef, payload);
    return {
      id: sampleId,
      userId: uid,
      locationName: sanitizedLocation,
      waterSourceType: input.waterSourceType,
      collectedAt: input.collectedAt,
      ph: Number(input.ph),
      turbidity: Number(input.turbidity),
      dissolvedOxygen: Number(input.dissolvedOxygen),
      tds: Number(input.tds),
      conductivity: Number(input.conductivity),
      temperature: Number(input.temperature),
      overallScore: analysis.overallScore,
      classification: analysis.classification,
      summaryExplanation: analysis.summaryExplanation,
      abnormalParameters: analysis.abnormalParameters,
      recommendations: analysis.recommendations,
      parameterStatuses: analysis.parameterStatuses,
      notes: sanitizedNotes,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function seedDemoSamplesToFirestore(uid: string): Promise<void> {
  const inputs = buildDemoSeedInputs();
  for (const input of inputs) {
    const analysis = analyzeWaterSample(input);
    await createWaterSampleInFirestore(uid, input, analysis);
  }
}

export async function updateWaterSampleMetadata(
  sampleId: string,
  updates: { locationName: string; waterSourceType: WaterReadingsInput['waterSourceType']; notes?: string }
): Promise<void> {
  const path = `waterSamples/${sampleId}`;
  const sampleRef = doc(db, 'waterSamples', sampleId);
  try {
    await updateDoc(sampleRef, {
      locationName: updates.locationName.trim().slice(0, BLUEPRINT_LIMITS.maxLocationNameLength),
      waterSourceType: updates.waterSourceType,
      notes: (updates.notes || '').trim().slice(0, BLUEPRINT_LIMITS.maxNotesLength),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWaterSampleFromFirestore(sampleId: string): Promise<void> {
  const path = `waterSamples/${sampleId}`;
  try {
    await deleteDoc(doc(db, 'waterSamples', sampleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
