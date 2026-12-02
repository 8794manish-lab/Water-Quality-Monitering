import {
  BLUEPRINT_LIMITS,
  OverallClassification,
  ParameterEvaluation,
  ParameterKey,
  ParameterStatus,
  WaterAnalysisResult,
  WaterReadingsInput,
} from '../types/water';

export interface ParameterRuleSpec {
  key: ParameterKey;
  label: string;
  shortLabel: string;
  unit: string;
  weight: number;
  safeRangeText: string;
  attentionRangeText: string;
  minValid: number;
  maxValid: number;
}

export const PARAMETER_RULE_SPECS: ParameterRuleSpec[] = [
  {
    key: 'ph',
    label: 'pH Level',
    shortLabel: 'pH',
    unit: 'pH',
    weight: 0.22,
    safeRangeText: '6.5 – 8.5',
    attentionRangeText: '6.0–6.4 or 8.6–9.0',
    minValid: BLUEPRINT_LIMITS.ranges.ph.min,
    maxValid: BLUEPRINT_LIMITS.ranges.ph.max,
  },
  {
    key: 'turbidity',
    label: 'Turbidity',
    shortLabel: 'Turbidity',
    unit: 'NTU',
    weight: 0.2,
    safeRangeText: '0.0 – 1.0 NTU',
    attentionRangeText: '1.1 – 5.0 NTU',
    minValid: BLUEPRINT_LIMITS.ranges.turbidity.min,
    maxValid: BLUEPRINT_LIMITS.ranges.turbidity.max,
  },
  {
    key: 'dissolvedOxygen',
    label: 'Dissolved Oxygen',
    shortLabel: 'DO',
    unit: 'mg/L',
    weight: 0.18,
    safeRangeText: '6.0 – 14.0 mg/L',
    attentionRangeText: '4.0 – 5.9 mg/L',
    minValid: BLUEPRINT_LIMITS.ranges.dissolvedOxygen.min,
    maxValid: BLUEPRINT_LIMITS.ranges.dissolvedOxygen.max,
  },
  {
    key: 'tds',
    label: 'Total Dissolved Solids',
    shortLabel: 'TDS',
    unit: 'mg/L',
    weight: 0.18,
    safeRangeText: '50 – 500 mg/L',
    attentionRangeText: '501 – 1000 or <50 mg/L',
    minValid: BLUEPRINT_LIMITS.ranges.tds.min,
    maxValid: BLUEPRINT_LIMITS.ranges.tds.max,
  },
  {
    key: 'conductivity',
    label: 'Electrical Conductivity',
    shortLabel: 'EC',
    unit: 'µS/cm',
    weight: 0.12,
    safeRangeText: '0 – 400 µS/cm',
    attentionRangeText: '401 – 800 µS/cm',
    minValid: BLUEPRINT_LIMITS.ranges.conductivity.min,
    maxValid: BLUEPRINT_LIMITS.ranges.conductivity.max,
  },
  {
    key: 'temperature',
    label: 'Water Temperature',
    shortLabel: 'Temp',
    unit: '°C',
    weight: 0.1,
    safeRangeText: '10.0 – 25.0 °C',
    attentionRangeText: '5–9.9 or 25.1–32 °C',
    minValid: BLUEPRINT_LIMITS.ranges.temperature.min,
    maxValid: BLUEPRINT_LIMITS.ranges.temperature.max,
  },
];

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function evaluatePh(ph: number): { status: ParameterStatus; subScore: number; note: string; rule?: string } {
  if (ph >= 6.5 && ph <= 8.5) {
    const distanceFromIdeal = Math.abs(ph - 7.2);
    const subScore = clampScore(100 - distanceFromIdeal * 8);
    return {
      status: 'safe',
      subScore,
      note: 'Within WHO/BIS neutral reference range (6.5–8.5).',
    };
  }
  if ((ph >= 6.0 && ph < 6.5) || (ph > 8.5 && ph <= 9.0)) {
    const delta = ph < 6.5 ? 6.5 - ph : ph - 8.5;
    const subScore = clampScore(72 - delta * 34);
    const direction = ph < 6.5 ? 'slightly acidic' : 'slightly alkaline';
    return {
      status: 'warning',
      subScore,
      note: `Water is ${direction} (${ph.toFixed(2)}), requiring attention to prevent pipe corrosion or mineral scaling.`,
      rule: `R-PH-WARN: pH ${ph.toFixed(2)} lies in attention band.`,
    };
  }
  const severeDelta = ph < 6.0 ? 6.0 - ph : ph - 9.0;
  const subScore = clampScore(38 - severeDelta * 12);
  const direction = ph < 6.0 ? 'strongly acidic' : 'strongly alkaline';
  return {
    status: 'poor',
    subScore,
    note: `Outside reference range (${direction} at pH ${ph.toFixed(2)}). High risk of metal leaching or irritation.`,
    rule: `R-PH-CRIT: pH ${ph.toFixed(2)} breaches safe 6.0–9.0 boundary.`,
  };
}

function evaluateTurbidity(turbidity: number): {
  status: ParameterStatus;
  subScore: number;
  note: string;
  rule?: string;
} {
  if (turbidity <= 1.0) {
    return {
      status: 'safe',
      subScore: clampScore(100 - turbidity * 6),
      note: 'Clear optical clarity within BIS/WHO ideal target (<= 1.0 NTU).',
    };
  }
  if (turbidity <= 5.0) {
    const subScore = clampScore(82 - ((turbidity - 1.0) / 4.0) * 28);
    return {
      status: 'warning',
      subScore,
      note: `Moderately elevated suspended particles (${turbidity.toFixed(1)} NTU). Filtration recommended before use.`,
      rule: `R-TURB-WARN: Turbidity ${turbidity.toFixed(1)} NTU exceeds 1.0 NTU ideal target.`,
    };
  }
  const subScore = clampScore(42 - Math.min(42, (turbidity - 5.0) * 2.2));
  return {
    status: 'poor',
    subScore,
    note: `High turbidity (${turbidity.toFixed(1)} NTU > 5.0 NTU limit). Suspended sediment can shield pathogens from disinfection.`,
    rule: `R-TURB-CRIT: Turbidity ${turbidity.toFixed(1)} NTU exceeds 5.0 NTU permissible threshold.`,
  };
}

function evaluateDissolvedOxygen(doVal: number): {
  status: ParameterStatus;
  subScore: number;
  note: string;
  rule?: string;
} {
  if (doVal >= 6.0 && doVal <= 14.0) {
    const subScore = doVal >= 7.5 ? 98 : clampScore(85 + ((doVal - 6.0) / 1.5) * 13);
    return {
      status: 'safe',
      subScore,
      note: 'Healthy dissolved oxygen concentration supporting aquatic life and fresh taste.',
    };
  }
  if (doVal >= 4.0 && doVal < 6.0) {
    const subScore = clampScore(54 + ((doVal - 4.0) / 2.0) * 22);
    return {
      status: 'warning',
      subScore,
      note: `Reduced dissolved oxygen (${doVal.toFixed(1)} mg/L). May indicate organic load or stagnant storage.`,
      rule: `R-DO-WARN: Dissolved oxygen ${doVal.toFixed(1)} mg/L is below 6.0 mg/L optimal floor.`,
    };
  }
  if (doVal > 14.0) {
    return {
      status: 'warning',
      subScore: 72,
      note: `Supersaturated oxygen reading (${doVal.toFixed(1)} mg/L). Verify sensor calibration or algal bloom activity.`,
      rule: `R-DO-HIGH: Dissolved oxygen ${doVal.toFixed(1)} mg/L exceeds 14.0 mg/L normal saturation.`,
    };
  }
  const subScore = clampScore((doVal / 4.0) * 38);
  return {
    status: 'poor',
    subScore,
    note: `Critically low dissolved oxygen (${doVal.toFixed(1)} mg/L < 4.0 mg/L). Indicates hypoxic stress or organic pollution.`,
    rule: `R-DO-CRIT: Dissolved oxygen ${doVal.toFixed(1)} mg/L indicates hypoxic condition.`,
  };
}

function evaluateTds(tds: number): {
  status: ParameterStatus;
  subScore: number;
  note: string;
  rule?: string;
} {
  if (tds >= 50 && tds <= 500) {
    const subScore = tds <= 300 ? clampScore(100 - Math.abs(tds - 150) * 0.04) : clampScore(92 - ((tds - 300) / 200) * 14);
    return {
      status: 'safe',
      subScore,
      note: 'Dissolved mineral level falls within BIS IS 10500 acceptable limit (50–500 mg/L).',
    };
  }
  if (tds < 50) {
    return {
      status: 'warning',
      subScore: clampScore(68 + (tds / 50) * 10),
      note: `Very low mineral content (${tds.toFixed(0)} mg/L). Over-demineralized water may taste flat and lack essential minerals.`,
      rule: `R-TDS-LOW: TDS ${tds.toFixed(0)} mg/L is below 50 mg/L mineral floor.`,
    };
  }
  if (tds <= 1000) {
    const subScore = clampScore(72 - ((tds - 500) / 500) * 24);
    return {
      status: 'warning',
      subScore,
      note: `Elevated dissolved solids (${tds.toFixed(0)} mg/L). Palatability declines above 500 mg/L; RO treatment advised.`,
      rule: `R-TDS-WARN: TDS ${tds.toFixed(0)} mg/L exceeds 500 mg/L acceptable limit.`,
    };
  }
  const subScore = clampScore(38 - Math.min(38, ((tds - 1000) / 1000) * 30));
  return {
    status: 'poor',
    subScore,
    note: `Excessive dissolved solids (${tds.toFixed(0)} mg/L > 1000 mg/L). Unsuitable for consumption without desalination/RO.`,
    rule: `R-TDS-CRIT: TDS ${tds.toFixed(0)} mg/L exceeds 1000 mg/L upper tolerance.`,
  };
}

function evaluateConductivity(ec: number): {
  status: ParameterStatus;
  subScore: number;
  note: string;
  rule?: string;
} {
  if (ec <= 400) {
    return {
      status: 'safe',
      subScore: clampScore(100 - (ec / 400) * 12),
      note: 'Low ionic conductivity within standard freshwater reference range (<= 400 µS/cm).',
    };
  }
  if (ec <= 800) {
    const subScore = clampScore(78 - ((ec - 400) / 400) * 24);
    return {
      status: 'warning',
      subScore,
      note: `Moderate ionic concentration (${ec.toFixed(0)} µS/cm). Monitor salinity and dissolved salts.`,
      rule: `R-EC-WARN: Conductivity ${ec.toFixed(0)} µS/cm exceeds 400 µS/cm benchmark.`,
    };
  }
  const subScore = clampScore(42 - Math.min(42, ((ec - 800) / 1200) * 36));
  return {
    status: 'poor',
    subScore,
    note: `High electrical conductivity (${ec.toFixed(0)} µS/cm > 800 µS/cm), signaling heavy dissolved ion/salt intrusion.`,
    rule: `R-EC-CRIT: Conductivity ${ec.toFixed(0)} µS/cm indicates high salinity/ionic load.`,
  };
}

function evaluateTemperature(temp: number): {
  status: ParameterStatus;
  subScore: number;
  note: string;
  rule?: string;
} {
  if (temp >= 10 && temp <= 25) {
    return {
      status: 'safe',
      subScore: clampScore(100 - Math.abs(temp - 18) * 1.2),
      note: 'Cool, balanced water temperature (10–25 °C) minimizing microbial proliferation.',
    };
  }
  if ((temp >= 5 && temp < 10) || (temp > 25 && temp <= 32)) {
    const delta = temp < 10 ? 10 - temp : temp - 25;
    return {
      status: 'warning',
      subScore: clampScore(76 - delta * 3),
      note:
        temp > 25
          ? `Warm water (${temp.toFixed(1)} °C) lowers oxygen solubility and accelerates biofilm growth.`
          : `Cold water (${temp.toFixed(1)} °C) requires attention for accurate probe temperature compensation.`,
      rule: `R-TEMP-WARN: Temperature ${temp.toFixed(1)} °C outside 10–25 °C ideal band.`,
    };
  }
  return {
    status: 'poor',
    subScore: 35,
    note:
      temp > 32
        ? `Thermal anomaly (${temp.toFixed(1)} °C > 32 °C). High risk of oxygen depletion and bacterial growth.`
        : `Near-freezing temperature (${temp.toFixed(1)} °C < 5 °C).`,
    rule: `R-TEMP-CRIT: Temperature ${temp.toFixed(1)} °C is outside 5–32 °C operating bounds.`,
  };
}

export function validateWaterReadings(input: WaterReadingsInput): Record<string, string> {
  const errors: Record<string, string> = {};

  const trimmedLocation = input.locationName.trim();
  if (!trimmedLocation) {
    errors.locationName = 'Sample location is required.';
  } else if (trimmedLocation.length > BLUEPRINT_LIMITS.maxLocationNameLength) {
    errors.locationName = `Location must be ${BLUEPRINT_LIMITS.maxLocationNameLength} characters or fewer.`;
  }

  if (!input.collectedAt || input.collectedAt.length < 10) {
    errors.collectedAt = 'Collection date and time are required.';
  }

  if (input.notes && input.notes.length > BLUEPRINT_LIMITS.maxNotesLength) {
    errors.notes = `Notes must be ${BLUEPRINT_LIMITS.maxNotesLength} characters or fewer.`;
  }

  for (const spec of PARAMETER_RULE_SPECS) {
    const value = input[spec.key];
    if (typeof value !== 'number' || Number.isNaN(value)) {
      errors[spec.key] = `${spec.label} must be a valid number.`;
    } else if (value < spec.minValid || value > spec.maxValid) {
      errors[spec.key] = `${spec.label} must be between ${spec.minValid} and ${spec.maxValid} ${spec.unit}.`;
    }
  }

  return errors;
}

export function analyzeWaterSample(input: WaterReadingsInput): WaterAnalysisResult {
  const phEval = evaluatePh(input.ph);
  const turbEval = evaluateTurbidity(input.turbidity);
  const doEval = evaluateDissolvedOxygen(input.dissolvedOxygen);
  const tdsEval = evaluateTds(input.tds);
  const ecEval = evaluateConductivity(input.conductivity);
  const tempEval = evaluateTemperature(input.temperature);

  const evalMap: Record<
    ParameterKey,
    { status: ParameterStatus; subScore: number; note: string; rule?: string }
  > = {
    ph: phEval,
    turbidity: turbEval,
    dissolvedOxygen: doEval,
    tds: tdsEval,
    conductivity: ecEval,
    temperature: tempEval,
  };

  const parameterEvaluations: ParameterEvaluation[] = PARAMETER_RULE_SPECS.map((spec) => {
    const result = evalMap[spec.key];
    return {
      key: spec.key,
      label: spec.label,
      shortLabel: spec.shortLabel,
      value: input[spec.key],
      unit: spec.unit,
      status: result.status,
      subScore: result.subScore,
      weight: spec.weight,
      safeRangeText: spec.safeRangeText,
      attentionRangeText: spec.attentionRangeText,
      deviationNote: result.note,
    };
  });

  const weightedScore = parameterEvaluations.reduce(
    (sum, item) => sum + item.subScore * item.weight,
    0
  );

  const poorParams = parameterEvaluations.filter((p) => p.status === 'poor');
  const warningParams = parameterEvaluations.filter((p) => p.status === 'warning');
  const abnormalParameters = parameterEvaluations
    .filter((p) => p.status !== 'safe')
    .map((p) => p.key);

  const triggeredRules = parameterEvaluations
    .map((p) => evalMap[p.key].rule)
    .filter((rule): rule is string => Boolean(rule));

  // Cross-parameter consistency heuristic: TDS & EC correlation check
  const expectedTdsFromEc = input.conductivity * 0.65;
  if (input.conductivity > 100 && Math.abs(input.tds - expectedTdsFromEc) > Math.max(250, expectedTdsFromEc * 0.6)) {
    triggeredRules.push(
      `R-CROSS-TDS-EC: Measured TDS (${input.tds} mg/L) diverges from typical EC ratio (~${Math.round(expectedTdsFromEc)} mg/L); recalibration advised.`
    );
  }

  let penalty = 0;
  if (poorParams.length >= 2) {
    penalty = 14;
  } else if (poorParams.length === 1) {
    penalty = 7;
  }

  const overallScore = clampScore(weightedScore - penalty);

  let classification: OverallClassification = 'Safe';
  if (poorParams.length >= 2 || overallScore < 55 || (poorParams.some((p) => p.key === 'ph' || p.key === 'turbidity') && overallScore < 72)) {
    classification = 'Poor';
  } else if (poorParams.length === 1 || warningParams.length >= 1 || overallScore < 80) {
    classification = 'Warning';
  }

  // Construct transparent rule-based explanation
  let summaryExplanation = '';
  if (classification === 'Safe') {
    summaryExplanation = `Rule-based WQI analysis scored this ${input.waterSourceType.toLowerCase()} sample at ${overallScore}/100 (Safe). All six monitored parameters lie within WHO/BIS educational reference thresholds, showing balanced pH (${input.ph.toFixed(2)}), low turbidity (${input.turbidity.toFixed(1)} NTU), healthy dissolved oxygen (${input.dissolvedOxygen.toFixed(1)} mg/L), and acceptable dissolved solids (${input.tds.toFixed(0)} mg/L).`;
  } else {
    const poorNames = poorParams.map((p) => `${p.label} (${p.value} ${p.unit})`);
    const warnNames = warningParams.map((p) => `${p.label} (${p.value} ${p.unit})`);
    const parts: string[] = [];
    if (poorNames.length > 0) {
      parts.push(`critical deviations in ${poorNames.join(', ')}`);
    }
    if (warnNames.length > 0) {
      parts.push(`attention-level shifts in ${warnNames.join(', ')}`);
    }
    summaryExplanation = `Rule-based WQI analysis scored this sample at ${overallScore}/100 (${classification}) due to ${parts.join(' and ')}. Weighted sub-index penalties were applied under our deterministic threshold rules because out-of-range physical/chemical parameters reduce potability and ecosystem stability.`;
  }

  // Targeted, actionable recommendations
  const recommendations: string[] = [];
  if (turbEval.status !== 'safe') {
    recommendations.push(
      'Run multi-stage sediment filtration (sand/ceramic/activated carbon) followed by boiling or UV disinfection to remove suspended particles.'
    );
  }
  if (phEval.status !== 'safe') {
    recommendations.push(
      input.ph < 6.5
        ? 'Neutralize low pH using calcite/limestone media before plumbing distribution to reduce pipe corrosion.'
        : 'Adjust elevated pH via controlled aeration or food-grade acid neutralization and inspect mineral buildup.'
    );
  }
  if (tdsEval.status === 'poor' || ecEval.status === 'poor') {
    recommendations.push(
      'Treat high dissolved solids and ionic conductivity using Reverse Osmosis (RO) or ion-exchange membranes.'
    );
  } else if (tdsEval.status === 'warning' && input.tds < 50) {
    recommendations.push(
      'Consider a mineral cartridge stage if using RO filtration so TDS stays within a balanced 50–150 mg/L range.'
    );
  } else if (tdsEval.status === 'warning' || ecEval.status === 'warning') {
    recommendations.push(
      'Schedule periodic RO membrane checks and monitor seasonal salinity changes at this source.'
    );
  }
  if (doEval.status !== 'safe') {
    recommendations.push(
      input.dissolvedOxygen < 6.0
        ? 'Increase aeration or cascading flow and inspect the source for stagnant water or organic waste contamination.'
        : 'Inspect open reservoirs for excessive algal growth and verify dissolved oxygen probe calibration.'
    );
  }
  if (tempEval.status !== 'safe') {
    recommendations.push(
      'Store drinking water in shaded, insulated tanks and test microbial safety if temperatures remain above 25 °C.'
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      'Maintain clean covered storage tanks, flush taps periodically, and re-test monthly to track seasonal shifts.'
    );
    recommendations.push(
      'Log periodic readings across rainy and dry seasons to support local SDG 6 community water monitoring.'
    );
  } else {
    recommendations.push(
      'Re-test water parameters after applying filtration or treatment, and avoid direct consumption until certified safe.'
    );
  }

  return {
    overallScore,
    classification,
    summaryExplanation: summaryExplanation.slice(0, BLUEPRINT_LIMITS.maxSummaryLength),
    abnormalParameters: abnormalParameters.slice(0, BLUEPRINT_LIMITS.maxAbnormalParameters),
    recommendations: recommendations.slice(0, BLUEPRINT_LIMITS.maxRecommendations),
    parameterStatuses: {
      ph: phEval.status,
      turbidity: turbEval.status,
      dissolvedOxygen: doEval.status,
      tds: tdsEval.status,
      conductivity: ecEval.status,
      temperature: tempEval.status,
    },
    parameterEvaluations,
    triggeredRules,
  };
}

export const SAMPLE_PRESETS: Array<{
  id: string;
  name: string;
  subtitle: string;
  values: Omit<WaterReadingsInput, 'collectedAt'>;
}> = [
  {
    id: 'clean-spring',
    name: 'Clean Campus RO / Spring',
    subtitle: 'Optimal reference profile',
    values: {
      locationName: 'Science Block RO Dispenser',
      waterSourceType: 'Filtered / RO',
      ph: 7.2,
      turbidity: 0.4,
      dissolvedOxygen: 8.1,
      tds: 135,
      conductivity: 210,
      temperature: 19.5,
      notes: 'Clear, odorless sample collected after morning flush.',
    },
  },
  {
    id: 'urban-borewell',
    name: 'Urban Borewell (Hard)',
    subtitle: 'Elevated TDS & conductivity',
    values: {
      locationName: 'Sector 14 Borewell #2',
      waterSourceType: 'Groundwater / Borewell',
      ph: 7.8,
      turbidity: 2.3,
      dissolvedOxygen: 5.4,
      tds: 740,
      conductivity: 1120,
      temperature: 24.0,
      notes: 'Slight mineral scaling noticed on storage valve.',
    },
  },
  {
    id: 'polluted-river',
    name: 'Polluted Surface Canal',
    subtitle: 'High turbidity & hypoxic DO',
    values: {
      locationName: 'East Drain Confluence',
      waterSourceType: 'River / Lake',
      ph: 5.7,
      turbidity: 14.8,
      dissolvedOxygen: 3.1,
      tds: 1180,
      conductivity: 1790,
      temperature: 29.4,
      notes: 'Visible silt and surface foam near storm outfall.',
    },
  },
];
