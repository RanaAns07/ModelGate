import type {
  AvailableHardware,
  FeasibilityTeamRole,
  ProjectStageKey,
  RetrainingCause,
  TrainingHardware,
} from "@/lib/constants";
import type {
  FeasibilityAssessmentData,
  MonitoringData,
  RetrainingReturnStage,
  StageGateState,
  TestScorecardCriterion,
} from "@/types/governance";

/**
 * Clamp a percentage to [0, 100].
 */
function clampPercent(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(100, value);
}

/**
 * Row or feature completeness = available / required * 100, max 100% [ASSUMED].
 */
export function calculateCompleteness(
  available: number,
  required: number
): number {
  if (!Number.isFinite(required) || required <= 0) return 0;
  if (!Number.isFinite(available) || available <= 0) return 0;
  return clampPercent((available / required) * 100);
}

/**
 * Data feasibility = row completeness × feature completeness × quality
 * Example from SPEC.md: 64% × 70% × 72% = 32.256% -> 32%
 */
export function calculateDataFeasibility(
  rowCompletenessPct: number,
  featureCompletenessPct: number,
  qualityScorePct: number
): number {
  const row = clampPercent(rowCompletenessPct) / 100;
  const feature = clampPercent(featureCompletenessPct) / 100;
  const quality = clampPercent(qualityScorePct) / 100;
  return Math.round(row * feature * quality * 100);
}

/**
 * Timeline score = min(100, available ÷ required × 100)
 * Examples from Phase 1 prompt:
 * - available 40 / required 50 -> 80%
 * - available 50 / required 40 -> 100%
 */
export function calculateTimelineScore(
  availableHrs: number,
  requiredHrs: number
): number {
  if (!Number.isFinite(requiredHrs) || requiredHrs <= 0) return 0;
  if (!Number.isFinite(availableHrs) || availableHrs <= 0) return 0;
  return Math.min(100, Math.round((availableHrs / requiredHrs) * 100));
}

/**
 * Compute hardware ranking per SPEC.md:
 * A100 > V100 > T4.
 * TPU and CPU cluster ranking + unit/hour shortfall handling are [ASK].
 */
const HARDWARE_RANK: Record<TrainingHardware, number> = {
  TPU: 4,
  A100: 3,
  V100: 2,
  T4: 1,
  "CPU cluster": 0,
};

/**
 * Compute score per SPEC.md:
 * - Available meets requirement = 100%
 * - Lower hardware (e.g., needs A100, has V100) = 60% [ASK]
 * - None = 0%
 */
export function calculateComputeScore(
  requiredHardware: TrainingHardware,
  availableHardware: AvailableHardware
): number {
  if (availableHardware === "None") return 0;
  if (availableHardware === requiredHardware) return 100;
  const reqRank = HARDWARE_RANK[requiredHardware];
  const availRank = HARDWARE_RANK[availableHardware];
  if (availRank >= reqRank) return 100;
  return 60;
}

/**
 * Team coverage per SPEC.md:
 * Show "X of Y missing". Percentage score is [ASK].
 */
export function calculateTeamGap(
  requiredRoles: readonly FeasibilityTeamRole[],
  availableRoles: readonly FeasibilityTeamRole[]
): {
  missingCount: number;
  requiredCount: number;
  missingRoles: FeasibilityTeamRole[];
  label: string;
} {
  const availableSet = new Set(availableRoles);
  const missingRoles = requiredRoles.filter((role) => !availableSet.has(role));
  const missingCount = missingRoles.length;
  const requiredCount = requiredRoles.length;
  return {
    missingCount,
    requiredCount,
    missingRoles,
    label: `${missingCount} of ${requiredCount} missing`,
  };
}

/**
 * Budget score = allocated ÷ estimated × 100, max 100% [ASSUMED].
 */
export function calculateBudgetScore(
  allocatedBudget: number,
  estimatedTotalCost: number
): number {
  if (!Number.isFinite(estimatedTotalCost) || estimatedTotalCost <= 0) return 0;
  if (!Number.isFinite(allocatedBudget) || allocatedBudget <= 0) return 0;
  return Math.min(100, Math.round((allocatedBudget / estimatedTotalCost) * 100));
}

/**
 * Section 5: Carbon estimate per training cycle
 * Energy (kWh) = power (kW) × units × hours × PUE
 */
export function calculateTrainingEnergyKwh(
  powerPerUnitKw: number,
  units: number,
  runtimeHrs: number,
  pue: number
): number {
  if (
    !Number.isFinite(powerPerUnitKw) ||
    !Number.isFinite(units) ||
    !Number.isFinite(runtimeHrs) ||
    !Number.isFinite(pue)
  ) {
    return 0;
  }
  if (powerPerUnitKw < 0 || units < 0 || runtimeHrs < 0 || pue < 0) return 0;
  return Number((powerPerUnitKw * units * runtimeHrs * pue).toFixed(4));
}

/**
 * Section 5: CO2e (kg) = energy (kWh) × grid intensity (kg CO2e/kWh)
 * Example from Phase 2 prompt: 4 kWh at 0.35 -> 1.4 kg CO2e
 */
export function calculateTrainingCo2eKg(
  energyKwh: number,
  gridIntensity: number
): number {
  if (!Number.isFinite(energyKwh) || !Number.isFinite(gridIntensity)) return 0;
  if (energyKwh < 0 || gridIntensity < 0) return 0;
  return Number((energyKwh * gridIntensity).toFixed(4));
}

/**
 * Section 6: Dataset split % (Training + Testing + Validation) must total 100.
 */
export function calculateDatasetSplitTotal(
  trainPct: number,
  testPct: number,
  valPct: number
): { total: number; isValid: boolean } {
  const safeTrain = Number.isFinite(trainPct) ? trainPct : 0;
  const safeTest = Number.isFinite(testPct) ? testPct : 0;
  const safeVal = Number.isFinite(valPct) ? valPct : 0;
  const nonNegative = safeTrain >= 0 && safeTest >= 0 && safeVal >= 0;
  const total = Number((safeTrain + safeTest + safeVal).toFixed(2));
  return {
    total,
    isValid: nonNegative && total === 100,
  };
}

/**
 * Section 8: Evaluate a single test scorecard criterion.
 * Criteria with no requirement (required = false) show "Not applicable".
 */
export function evaluateTestCriterion(
  criterion: Pick<
    TestScorecardCriterion,
    "required" | "operator" | "limit" | "measured"
  >
): "Pass" | "Fail" | "Not applicable" {
  if (!criterion.required) return "Not applicable";
  if (!Number.isFinite(criterion.measured) || !Number.isFinite(criterion.limit)) {
    return "Fail";
  }
  const passes =
    criterion.operator === ">="
      ? criterion.measured >= criterion.limit
      : criterion.measured <= criterion.limit;
  return passes ? "Pass" : "Fail";
}

/**
 * Section 8: Overall = Pass only if every applicable criterion passes
 * (and at least one applicable criterion exists). One failed criterion makes Overall = Fail.
 */
export function evaluateTestScorecard(
  criteria: readonly TestScorecardCriterion[]
): {
  overall: "Pass" | "Fail";
  results: Record<string, "Pass" | "Fail" | "Not applicable">;
  applicableCount: number;
  failedCount: number;
} {
  const results: Record<string, "Pass" | "Fail" | "Not applicable"> = {};
  let applicableCount = 0;
  let failedCount = 0;

  for (const c of criteria) {
    const status = evaluateTestCriterion(c);
    results[c.id] = status;
    if (status !== "Not applicable") {
      applicableCount += 1;
      if (status === "Fail") {
        failedCount += 1;
      }
    }
  }

  return {
    overall: applicableCount > 0 && failedCount === 0 ? "Pass" : "Fail",
    results,
    applicableCount,
    failedCount,
  };
}

/**
 * Section 11: Count issues found in Monitoring (failed metrics + detected drifts).
 */
export function countMonitoringIssues(
  data: Pick<MonitoringData, "metrics" | "dataDrift" | "conceptDrift">
): number {
  const failedMetrics = data.metrics.filter((m) => m.status === "Fail").length;
  const dataDriftIssue = data.dataDrift.status === "Detected" ? 1 : 0;
  const conceptDriftIssue = data.conceptDrift.status === "Detected" ? 1 : 0;
  return failedMetrics + dataDriftIssue + conceptDriftIssue;
}

/**
 * Section 12: Map Retraining cause -> automatic return stage & route slug.
 * - Requirement issue -> Business Story (business-story)
 * - Data issue -> Data Story (data-story)
 * - Model issue -> Model Story (model-story)
 */
export function getRetrainingReturnTarget(cause: RetrainingCause): {
  label: RetrainingReturnStage;
  slug: "business-story" | "data-story" | "model-story";
} {
  switch (cause) {
    case "Requirement issue":
      return { label: "Business Story", slug: "business-story" };
    case "Data issue":
      return { label: "Data Story", slug: "data-story" };
    case "Model issue":
      return { label: "Model Story", slug: "model-story" };
  }
}

/**
 * Feasibility gate check per SPEC.md:
 * Feasibility "No" disables all later stages. Any one "No" blocks [ASSUMED].
 */
export function isFeasibilityBlocked(
  data: Pick<FeasibilityAssessmentData, "isWorthStarting" | "isMlApplicable">
): boolean {
  return data.isWorthStarting === "No" || data.isMlApplicable === "No";
}

/**
 * Compute locked/unlocked status for all stages in the project lifecycle.
 */
export function computeProjectStageGates(params: {
  hasProject: boolean;
  feasibility?: {
    data: Pick<FeasibilityAssessmentData, "isWorthStarting" | "isMlApplicable">;
    status: string;
  };
  businessStoryComplete?: boolean;
  governanceSetupComplete?: boolean;
  problemAnalysisComplete?: boolean;
  dataStoryComplete?: boolean;
  modelStoryComplete?: boolean;
  testResultPass?: boolean;
  governanceReviewApproved?: boolean;
  deploymentComplete?: boolean;
  monitoringComplete?: boolean;
}): Record<ProjectStageKey, StageGateState> {
  const {
    hasProject,
    feasibility,
    businessStoryComplete = false,
    governanceSetupComplete = false,
    problemAnalysisComplete = false,
    dataStoryComplete = false,
    modelStoryComplete = false,
    testResultPass = false,
    governanceReviewApproved = false,
    deploymentComplete = false,
    monitoringComplete = false,
  } = params;

  const feasibilityBlocked = feasibility
    ? isFeasibilityBlocked(feasibility.data)
    : false;
  const feasibilityComplete =
    Boolean(feasibility) &&
    !feasibilityBlocked &&
    (feasibility?.status === "Approved" || feasibility?.status === "Submitted");

  const lockIfBlocked = (
    prerequisiteMet: boolean,
    defaultReason: string
  ): StageGateState => {
    if (feasibilityBlocked) {
      return {
        unlocked: false,
        completed: false,
        blockedByFeasibility: true,
        reason:
          'Locked: Feasibility answered "No" on at least one gate question.',
      };
    }
    return {
      unlocked: prerequisiteMet,
      completed: false,
      blockedByFeasibility: false,
      reason: prerequisiteMet ? undefined : defaultReason,
    };
  };

  return {
    project: {
      unlocked: true,
      completed: hasProject,
      blockedByFeasibility: false,
    },
    feasibility: {
      unlocked: hasProject,
      completed: feasibilityComplete,
      blockedByFeasibility: feasibilityBlocked,
      reason: !hasProject
        ? "Create the project first."
        : feasibilityBlocked
          ? 'Feasibility answered "No" — all later stages are locked.'
          : undefined,
    },
    business_story: {
      ...lockIfBlocked(
        feasibilityComplete,
        "Complete Feasibility Assessment (with both Yes) to unlock."
      ),
      completed: businessStoryComplete,
    },
    governance_setup: {
      ...lockIfBlocked(
        feasibilityComplete,
        "Complete Feasibility Assessment (with both Yes) to unlock."
      ),
      completed: governanceSetupComplete,
    },
    problem_analysis: {
      ...lockIfBlocked(
        feasibilityComplete && businessStoryComplete && governanceSetupComplete,
        "Complete both Business Story Case and Governance Setup to unlock."
      ),
      completed: problemAnalysisComplete,
    },
    data_story: {
      ...lockIfBlocked(
        feasibilityComplete && problemAnalysisComplete,
        "Complete Problem Analysis to unlock."
      ),
      completed: dataStoryComplete,
    },
    model_story: {
      ...lockIfBlocked(
        feasibilityComplete && dataStoryComplete,
        "Complete Data Story Case to unlock."
      ),
      completed: modelStoryComplete,
    },
    test_story: {
      ...lockIfBlocked(
        feasibilityComplete && modelStoryComplete,
        "Complete Model Story Case to unlock."
      ),
      completed: testResultPass,
    },
    governance_review: {
      ...lockIfBlocked(
        feasibilityComplete && modelStoryComplete,
        "Complete Model Story Case to unlock."
      ),
      completed: governanceReviewApproved,
    },
    deployment: {
      ...lockIfBlocked(
        feasibilityComplete && testResultPass && governanceReviewApproved,
        "Disabled unless Test result = Pass AND Governance Review = Approved."
      ),
      completed: deploymentComplete,
    },
    monitoring: {
      ...lockIfBlocked(
        feasibilityComplete && deploymentComplete,
        "Complete Deployment to unlock."
      ),
      completed: monitoringComplete,
    },
    retraining: {
      ...lockIfBlocked(
        feasibilityComplete && monitoringComplete,
        "Complete Monitoring to unlock."
      ),
      completed: false,
    },
  };
}

