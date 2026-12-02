export const WATER_SOURCE_TYPES = [
  'Tap Water',
  'Municipal Supply',
  'Groundwater / Borewell',
  'River / Lake',
  'Rainwater',
  'Filtered / RO',
] as const;

export type WaterSourceType = (typeof WATER_SOURCE_TYPES)[number];

export const USER_ROLES = ['student', 'educator', 'citizen', 'researcher'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export type ParameterKey =
  | 'ph'
  | 'turbidity'
  | 'dissolvedOxygen'
  | 'tds'
  | 'conductivity'
  | 'temperature';

export type ParameterStatus = 'safe' | 'warning' | 'poor';
export type OverallClassification = 'Safe' | 'Warning' | 'Poor';

export const BLUEPRINT_LIMITS = {
  maxDisplayNameLength: 100,
  maxEmailLength: 200,
  maxOrganizationLength: 120,
  maxLocationNameLength: 120,
  maxNotesLength: 500,
  maxSummaryLength: 1500,
  maxRecommendations: 10,
  maxAbnormalParameters: 6,
  ranges: {
    ph: { min: 0, max: 14 },
    turbidity: { min: 0, max: 1000 },
    dissolvedOxygen: { min: 0, max: 25 },
    tds: { min: 0, max: 5000 },
    conductivity: { min: 0, max: 10000 },
    temperature: { min: -5, max: 60 },
  },
} as const;

export interface WaterReadingsInput {
  locationName: string;
  waterSourceType: WaterSourceType;
  collectedAt: string;
  ph: number;
  turbidity: number;
  dissolvedOxygen: number;
  tds: number;
  conductivity: number;
  temperature: number;
  notes?: string;
}

export interface ParameterEvaluation {
  key: ParameterKey;
  label: string;
  shortLabel: string;
  value: number;
  unit: string;
  status: ParameterStatus;
  subScore: number;
  weight: number;
  safeRangeText: string;
  attentionRangeText: string;
  deviationNote: string;
}

export interface WaterAnalysisResult {
  overallScore: number;
  classification: OverallClassification;
  summaryExplanation: string;
  abnormalParameters: ParameterKey[];
  recommendations: string[];
  parameterStatuses: Record<ParameterKey, ParameterStatus>;
  parameterEvaluations: ParameterEvaluation[];
  triggeredRules: string[];
}

export interface WaterSampleRecord {
  id: string;
  userId: string;
  locationName: string;
  waterSourceType: WaterSourceType;
  collectedAt: string;
  ph: number;
  turbidity: number;
  dissolvedOxygen: number;
  tds: number;
  conductivity: number;
  temperature: number;
  overallScore: number;
  classification: OverallClassification;
  summaryExplanation: string;
  abnormalParameters: ParameterKey[];
  recommendations: string[];
  parameterStatuses: Record<ParameterKey, ParameterStatus>;
  notes?: string;
  createdAtIso?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  organization?: string;
}

export type AppTab = 'dashboard' | 'test' | 'history' | 'awareness' | 'profile';
