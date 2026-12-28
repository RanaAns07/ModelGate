"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  ACCESS_RIGHT_MODULES,
  BUSINESS_NON_FUNCTIONAL_OPTIONS,
  SYSTEM_ROLES,
  type AccessRightAction,
  type AccessRightModuleKey,
  type ArtifactStatus,
  type RetrainingCause,
  type SystemRole,
} from "@/lib/constants";
import { getRetrainingReturnTarget } from "@/lib/formulas";
import type {
  AccessRightsMatrix,
  ArtifactBase,
  BusinessStoryArtifact,
  BusinessStoryData,
  DataStoryArtifact,
  DataStoryData,
  DeploymentArtifact,
  DeploymentData,
  FeasibilityArtifact,
  FeasibilityAssessmentData,
  GovernanceReviewArtifact,
  GovernanceReviewData,
  GovernanceSetupArtifact,
  GovernanceSetupData,
  MLProject,
  ModelStoryArtifact,
  ModelStoryData,
  ModuleRights,
  MonitoringArtifact,
  MonitoringData,
  MonitoringMetricRow,
  ProblemAnalysisArtifact,
  ProblemAnalysisData,
  RetrainingArtifact,
  RetrainingData,
  RoleAccount,
  RoleModuleMatrix,
  TestScorecardCriterion,
  TestStoryArtifact,
  TestStoryData,
} from "@/types/governance";

function makeModuleMatrix(
  overrides: Partial<Record<AccessRightModuleKey, Partial<ModuleRights>>>,
  defaults: ModuleRights = {
    create: false,
    view: true,
    edit: false,
    approve: false,
  }
): RoleModuleMatrix {
  const matrix = {} as RoleModuleMatrix;
  for (const mod of ACCESS_RIGHT_MODULES) {
    matrix[mod.key] = {
      ...defaults,
      ...(overrides[mod.key] ?? {}),
    };
  }
  return matrix;
}

export function createDefaultAccessRights(): AccessRightsMatrix {
  const allTrue: ModuleRights = {
    create: true,
    view: true,
    edit: true,
    approve: true,
  };
  const viewOnly: ModuleRights = {
    create: false,
    view: true,
    edit: false,
    approve: false,
  };

  return {
    Admin: makeModuleMatrix({}, allTrue),
    "Project Manager": makeModuleMatrix(
      {
        feasibility: { create: true, view: true, edit: true, approve: true },
        business_story: { create: false, view: true, edit: false, approve: true },
        governance_setup: { create: true, view: true, edit: true, approve: true },
        deployment: { create: false, view: true, edit: false, approve: true },
        retraining: { create: true, view: true, edit: true, approve: true },
      },
      viewOnly
    ),
    "Business Analyst": makeModuleMatrix(
      {
        feasibility: { create: false, view: true, edit: false, approve: false },
        business_story: { create: true, view: true, edit: true, approve: false },
        governance_setup: { create: false, view: true, edit: false, approve: false },
      },
      viewOnly
    ),
    "Data Engineer": makeModuleMatrix(
      {
        feasibility: { create: false, view: true, edit: true, approve: false },
        data_story: { create: true, view: true, edit: true, approve: false },
      },
      viewOnly
    ),
    "Data Scientist": makeModuleMatrix(
      {
        feasibility: { create: true, view: true, edit: true, approve: false },
        problem_analysis: { create: true, view: true, edit: true, approve: false },
        model_story: { create: true, view: true, edit: true, approve: false },
        test_story: { create: true, view: true, edit: true, approve: false },
      },
      viewOnly
    ),
    "ML Solution Architect": makeModuleMatrix(
      {
        feasibility: { create: true, view: true, edit: true, approve: true },
        problem_analysis: { create: true, view: true, edit: true, approve: true },
        model_story: { create: false, view: true, edit: true, approve: true },
        deployment: { create: true, view: true, edit: true, approve: true },
      },
      viewOnly
    ),
    "Quality Compliance Officer": makeModuleMatrix(
      {
        feasibility: { create: false, view: true, edit: false, approve: true },
        governance_setup: { create: true, view: true, edit: true, approve: true },
        governance_review: { create: true, view: true, edit: true, approve: true },
        test_story: { create: false, view: true, edit: false, approve: true },
      },
      viewOnly
    ),
    "ML Engineer": makeModuleMatrix(
      {
        feasibility: { create: false, view: true, edit: false, approve: false },
        model_story: { create: true, view: true, edit: true, approve: false },
        test_story: { create: true, view: true, edit: true, approve: false },
        deployment: { create: true, view: true, edit: true, approve: false },
        monitoring: { create: true, view: true, edit: true, approve: false },
        retraining: { create: true, view: true, edit: true, approve: false },
      },
      viewOnly
    ),
  };
}

export const DEFAULT_FEASIBILITY_DATA: FeasibilityAssessmentData = {
  isWorthStarting: "Yes",
  isMlApplicable: "Yes",
  reportMode: "auto-generate",
  uploadedReportFileName: "",
  data: {
    requiredRows: 100000,
    requiredFeatures: 50,
    availableRows: 64000,
    availableFeatures: 35,
    datasetSizeValue: 12,
    datasetSizeUnit: "GB",
    labelingStatus: "Partly labeled",
    qualityScore: 72,
    sourceAccessibility: "Internal DB",
    labelingEffortHrs: 120,
    annotatorCount: 3,
    privacyClearance: "Cleared",
  },
  timeline: {
    requiredHrs: 50,
    availableHrs: 40,
  },
  compute: {
    trainingHardware: "A100",
    trainingUnits: "2",
    trainingHours: "10–50",
    inferenceHardware: "T4",
    inferenceMode: "On-demand",
    availableHardware: "V100",
    availableUnits: "2",
    availableHours: "10–50",
    availabilityStatus: "In-house owned",
  },
  team: {
    requiredRoles: [
      "Manager",
      "Business Analyst",
      "Data Scientist",
      "Data Engineer",
      "ML Engineer",
      "QA",
    ],
    availableRoles: [
      "Manager",
      "Business Analyst",
      "Data Scientist",
      "Data Engineer",
    ],
  },
  budget: {
    allocatedBudget: 40000,
    estimatedTotalCost: 50000,
  },
};

export function createDefaultBusinessStoryData(): BusinessStoryData {
  return {
    projectNonFunctional: ["Security (data encryption)", "Data Governance"],
    projectNonFunctionalOther: "",
    functionalRequirements: [
      {
        id: "BFR1",
        description: "",
      },
    ],
    businessNonFunctional: BUSINESS_NON_FUNCTIONAL_OPTIONS.map((name) => ({
      name,
      enabled: name === "Accuracy/Performance" || name === "Latency",
      target:
        name === "Accuracy/Performance"
          ? "≥ 90%"
          : name === "Latency"
            ? "≤ 200 ms"
            : "",
      otherLabel: "",
    })),
    ethicalConstraints: [
      "No use of protected attributes (race, religion…)",
      "Must allow human override on adverse decisions",
    ],
    ethicalConstraintsOther: "",
  };
}

export const DEFAULT_GOVERNANCE_SETUP_DATA: GovernanceSetupData = {
  selectedCategories: ["data_ethics", "transparency"],
  dataEthics: {
    consentBasis: "Explicit consent obtained",
    sourcedLegallyEthically: "Yes, verified",
    vulnerablePopulation: "No",
  },
  transparency: {
    disclosureMethod: "In-app notice to end user",
    userAwarenessLevel: "Must know AI is involved",
    explanation: "Yes, on request",
  },
  humanOversight: {
    level: "Human in the loop for high-impact decisions",
    override: "Human can override",
    escalation: "All high-impact decisions",
  },
  accountability: {
    signOff: "Dual approval (PM + QA)",
    ownershipRecord: "Yes, named owner per deployment",
  },
  responsibleAiPolicy: {
    policyReference: "Organization-wide Responsible AI charter",
    prohibitedUseCheck: "No prohibited use confirmed",
    reviewCadence: "Quarterly",
  },
  regulatoryCompliance: {
    frameworks: ["GDPR", "ISO/IEC 42001"],
    otherLaw: "",
  },
  thirdPartySharing: {
    sharingBasis: "No sharing",
    thirdPartyType: "Not applicable",
    crossBorderTransfer: "No",
  },
};

export const DEFAULT_PROBLEM_ANALYSIS_DATA: ProblemAnalysisData = {
  businessStoryId: "",
  inputOutput: "Text→Text",
  inputOutputOther: "",
  mlVariant: "Classical ML/RL",
  learningType: "Supervised",
  problemType: "Classification",
  algorithms: ["Logistic Regression"],
  carbonEstimate: {
    computeTarget: "Cloud GPU",
    hardware: "A100",
    units: 2,
    powerPerUnitKw: 0.4,
    runtimeHrs: 4,
    pue: 1.25,
    gridIntensity: 0.35,
  },
};

export function createDefaultDataStoryData(
  defaultBusinessStoryIds: string[] = []
): DataStoryData {
  return {
    businessStoryIds: defaultBusinessStoryIds,
    datasetSourceMode: "url",
    datasetUrl: "",
    datasetFileName: "",
    collectionSource: "",
    dataType: "Text",
    corpus: "Monolingual",
    instances: 10000,
    features: 25,
    splitTrain: 70,
    splitTest: 20,
    splitVal: 10,
  };
}

export function createDefaultModelStoryData(params?: {
  businessStoryId?: string;
  dataStoryIds?: string[];
  algorithms?: string[];
}): ModelStoryData {
  return {
    businessStoryId: params?.businessStoryId ?? "",
    dataStoryIds: params?.dataStoryIds ?? [],
    experimentationMode: "Parallel",
    algorithms: params?.algorithms ?? [],
    hyperparameters: [{ key: "learning_rate", value: "0.001" }],
    trainedModelMode: "reference",
    trainedModelFileName: "",
    trainedModelUrl: "",
    trainedModelReference: "",
    trainingStart: "",
    trainingEnd: "",
    sustainabilityMode: "manual",
    codeCarbonFileName: "",
    durationHrs: 0,
    energyKwh: 0,
    co2eKg: 0,
  };
}

export function createDefaultTestCriteria(
  problemType: "Classification" | "Regression",
  businessStory?: BusinessStoryArtifact
): TestScorecardCriterion[] {
  const nfrs = businessStory?.data.businessNonFunctional ?? [];
  const findNfr = (name: string) => nfrs.find((n) => n.name === name);
  const parseNum = (text: string | undefined, fallback: number): number => {
    if (!text) return fallback;
    const match = text.match(/[\d.]+/);
    if (!match) return fallback;
    const parsed = Number(match[0]);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const accNfr = findNfr("Accuracy/Performance");
  const fairNfr = findNfr("Fairness");
  const driftNfr = findNfr("Drift sensitivity");

  if (problemType === "Regression") {
    return [
      {
        id: "primary_metric",
        label: "Primary Metric (RMSE)",
        required: accNfr ? accNfr.enabled : true,
        operator: "<=",
        limit: parseNum(accNfr?.target, 10),
        measured: 8.4,
        unit: "RMSE",
      },
      {
        id: "robustness_drop",
        label: "Robustness (max error increase)",
        required: driftNfr ? driftNfr.enabled : true,
        operator: "<=",
        limit: 10,
        measured: 7.5,
        unit: "% increase",
      },
      {
        id: "fairness_rmse",
        label: "Fairness (worst ÷ best group RMSE)",
        required: fairNfr ? fairNfr.enabled : false,
        operator: "<=",
        limit: 1.25,
        measured: 1.15,
        unit: "ratio",
      },
    ];
  }

  return [
    {
      id: "primary_metric",
      label: "Primary Metric (F1 / Accuracy)",
      required: accNfr ? accNfr.enabled : true,
      operator: ">=",
      limit: parseNum(accNfr?.target, 90),
      measured: 92,
      unit: "%",
    },
    {
      id: "robustness_drop",
      label: "Robustness (max drop)",
      required: driftNfr ? driftNfr.enabled : true,
      operator: "<=",
      limit: 5,
      measured: 3.2,
      unit: "% drop",
    },
    {
      id: "fairness_ratio",
      label: "Fairness (ratio per factor)",
      required: fairNfr ? fairNfr.enabled : false,
      operator: ">=",
      limit: 0.8,
      measured: 0.86,
      unit: "ratio",
    },
  ];
}

export function createDefaultTestStoryData(params?: {
  modelStoryId?: string;
  dataStoryIds?: string[];
  problemType?: "Classification" | "Regression";
  businessStory?: BusinessStoryArtifact;
}): TestStoryData {
  const problemType = params?.problemType ?? "Classification";
  const criteria = createDefaultTestCriteria(problemType, params?.businessStory);
  return {
    modelStoryId: params?.modelStoryId ?? "",
    dataStoryIds: params?.dataStoryIds ?? [],
    environment: "Alpha",
    deploymentContext: "Real-time decisions",
    problemType,
    classBalance: "Balanced",
    classificationCostlierError: "Missed positive",
    classificationPrimaryMetric: "F1",
    classificationRobustnessTests: [
      "Noise/input perturbation",
      "Distribution shift",
    ],
    fairnessFactor: "Region / Income bracket",
    regressionCostlierError: "Large errors",
    targetOutliers: "Some",
    regressionPrimaryMetric: "RMSE",
    regressionRobustnessTests: [
      "Noise/input perturbation",
      "Distribution shift",
    ],
    explainabilityMethod: "SHAP",
    criteria,
    overallResult: "Pass",
  };
}

export const DEFAULT_GOVERNANCE_REVIEW_DATA: GovernanceReviewData = {
  reviewStatus: "Pending",
  auditTrail: "Complete",
  reviewedBy: "",
};

export function createDefaultDeploymentData(params?: {
  modelStoryId?: string;
  businessStoryId?: string;
  dataVersion?: string;
  deployedBy?: SystemRole;
}): DeploymentData {
  return {
    modelStoryId: params?.modelStoryId ?? "",
    businessStoryId: params?.businessStoryId ?? "",
    dataVersion: params?.dataVersion ?? "",
    role: "Champion/Challenger",
    environment: "Staging",
    method: "Real-time API",
    deployedBy: params?.deployedBy ?? "ML Engineer",
    modelsDeployedAs: "Single",
    integration: "Standalone",
  };
}

export function createDefaultMonitoringData(params?: {
  deploymentId?: string;
  businessStory?: BusinessStoryArtifact;
}): MonitoringData {
  const enabledNfrs = (
    params?.businessStory?.data.businessNonFunctional ?? []
  ).filter((item) => item.enabled);

  const metrics: MonitoringMetricRow[] =
    enabledNfrs.length > 0
      ? enabledNfrs.map((item, idx) => {
          const label =
            item.name === "Other" && item.otherLabel
              ? item.otherLabel
              : item.name;
          const isLatency = label.toLowerCase().includes("latency");
          return {
            id: `mon-${idx + 1}`,
            parameter: label,
            threshold: item.target || "Defined in Business Story",
            current: isLatency ? "240 ms" : "Within target",
            status: isLatency ? "Fail" : "Pass",
          };
        })
      : [
          {
            id: "mon-1",
            parameter: "Accuracy",
            threshold: "≥ 90%",
            current: "91%",
            status: "Pass",
          },
          {
            id: "mon-2",
            parameter: "Latency",
            threshold: "≤ 200 ms",
            current: "240 ms",
            status: "Fail",
          },
          {
            id: "mon-3",
            parameter: "Fairness gap",
            threshold: "≤ 5%",
            current: "3%",
            status: "Pass",
          },
          {
            id: "mon-4",
            parameter: "Explainability",
            threshold: "Available",
            current: "Available",
            status: "Pass",
          },
        ];

  const issuesFound = metrics.filter((m) => m.status === "Fail").length;

  return {
    deploymentId: params?.deploymentId ?? "",
    period: "7 days",
    customPeriod: "",
    metrics,
    dataDrift: { status: "Not detected", severity: "None" },
    conceptDrift: { status: "Not detected", severity: "None" },
    issuesFound,
  };
}

export function createDefaultRetrainingData(params?: {
  modelStoryId?: string;
  detectedIssue?: string;
  reviewedBy?: SystemRole;
  cause?: RetrainingCause;
}): RetrainingData {
  const cause: RetrainingCause = params?.cause ?? "Model issue";
  return {
    modelStoryId: params?.modelStoryId ?? "",
    origin: "Post-deployment",
    source: "Monitoring",
    detectedIssue: params?.detectedIssue ?? "",
    triggerType: "Manual review",
    reviewedBy: params?.reviewedBy ?? "ML Engineer",
    cause,
    returnsTo: getRetrainingReturnTarget(cause).label,
    estimatedCost: 1500,
    estimatedEnergyKwh: 12,
    decision: "Pending",
  };
}

const SEED_ROLE_ACCOUNTS: RoleAccount[] = [
  {
    id: "USR-001",
    name: "Amina Tariq",
    role: "Admin",
    email: "amina.tariq@org.example",
    username: "amina.admin",
    password: "••••••••",
    createdAt: "2026-11-10T09:00:00.000Z",
  },
  {
    id: "USR-002",
    name: "Bilal Mahmood",
    role: "Project Manager",
    email: "bilal.m@org.example",
    username: "bilal.pm",
    password: "••••••••",
    createdAt: "2026-11-11T10:30:00.000Z",
  },
  {
    id: "USR-003",
    name: "Sara Qureshi",
    role: "Data Scientist",
    email: "sara.q@org.example",
    username: "sara.ds",
    password: "••••••••",
    createdAt: "2026-11-12T11:15:00.000Z",
  },
  {
    id: "USR-004",
    name: "Omar Farooq",
    role: "Quality Compliance Officer",
    email: "omar.f@org.example",
    username: "omar.qco",
    password: "••••••••",
    createdAt: "2026-11-14T14:20:00.000Z",
  },
  {
    id: "USR-005",
    name: "Hina Siddiqui",
    role: "Business Analyst",
    email: "hina.s@org.example",
    username: "hina.ba",
    password: "••••••••",
    createdAt: "2026-11-15T08:45:00.000Z",
  },
];

const SEED_PROJECTS: MLProject[] = [
  {
    id: "PRJ-001",
    title: "Credit Risk Default Predictor",
    primaryClientOwner: "Retail Banking Risk Division",
    projectManager: "Bilal Mahmood",
    createdBy: "Amina Tariq (Admin)",
    createdAt: "2026-12-01T09:00:00.000Z",
    editedBy: "Amina Tariq (Admin)",
    editedAt: "2026-12-01T09:00:00.000Z",
  },
  {
    id: "PRJ-002",
    title: "Support Ticket Auto-Triage",
    primaryClientOwner: "Customer Operations",
    projectManager: "Bilal Mahmood",
    createdBy: "Bilal Mahmood (Project Manager)",
    createdAt: "2026-12-10T13:30:00.000Z",
    editedBy: "Bilal Mahmood (Project Manager)",
    editedAt: "2026-12-10T13:30:00.000Z",
  },
];

const SEED_FEASIBILITIES: Record<string, FeasibilityArtifact> = {
  "PRJ-001": {
    id: "FA-001",
    projectId: "PRJ-001",
    version: 2,
    status: "Approved",
    createdBy: "Sara Qureshi (Data Scientist)",
    createdAt: "2026-12-02T10:00:00.000Z",
    editedBy: "Bilal Mahmood (Project Manager)",
    editedAt: "2026-12-03T15:30:00.000Z",
    approvedBy: "Omar Farooq (Quality Compliance Officer)",
    approvedAt: "2026-12-04T09:15:00.000Z",
    upstreamLinks: [{ artifactType: "ML Project", artifactId: "PRJ-001" }],
    history: [
      {
        version: 1,
        status: "Approved",
        savedBy: "Sara Qureshi (Data Scientist)",
        savedAt: "2026-12-02T10:00:00.000Z",
        approvedBy: "Bilal Mahmood (Project Manager)",
        approvedAt: "2026-12-02T16:00:00.000Z",
        data: {
          ...DEFAULT_FEASIBILITY_DATA,
          timeline: { requiredHrs: 60, availableHrs: 40 },
        },
      },
    ],
    data: DEFAULT_FEASIBILITY_DATA,
  },
};

const SEED_BUSINESS_STORIES: Record<string, BusinessStoryArtifact[]> = {
  "PRJ-001": [
    {
      id: "BR-001",
      projectId: "PRJ-001",
      version: 1,
      status: "Approved",
      createdBy: "Hina Siddiqui (Business Analyst)",
      createdAt: "2026-12-05T09:30:00.000Z",
      editedBy: "Hina Siddiqui (Business Analyst)",
      editedAt: "2026-12-05T14:00:00.000Z",
      approvedBy: "Bilal Mahmood (Project Manager)",
      approvedAt: "2026-12-06T10:00:00.000Z",
      upstreamLinks: [
        { artifactType: "ML Project", artifactId: "PRJ-001" },
        {
          artifactType: "Feasibility Assessment",
          artifactId: "FA-001",
          version: 2,
        },
      ],
      history: [],
      data: {
        projectNonFunctional: [
          "Security (data encryption)",
          "Data Governance",
          "Compliance (governance linked)",
          "Availability",
        ],
        projectNonFunctionalOther: "",
        functionalRequirements: [
          {
            id: "BFR1",
            description:
              "Score retail loan applications for 12-month default probability prior to underwriting approval.",
          },
          {
            id: "BFR2",
            description:
              "Provide top-5 risk factors for any application flagged above the 0.35 risk threshold.",
          },
          {
            id: "BFR3",
            description:
              "Route high-risk adverse decisions to a human credit officer for final sign-off.",
          },
        ],
        businessNonFunctional: [
          { name: "Latency", enabled: true, target: "≤ 200 ms", otherLabel: "" },
          {
            name: "Accuracy/Performance",
            enabled: true,
            target: "≥ 90%",
            otherLabel: "",
          },
          { name: "Fairness", enabled: true, target: "≥ 0.80 ratio", otherLabel: "" },
          {
            name: "Explainability",
            enabled: true,
            target: "Available",
            otherLabel: "",
          },
          {
            name: "Drift sensitivity",
            enabled: true,
            target: "≤ 5% drop",
            otherLabel: "",
          },
          {
            name: "Hallucination/Factuality (foundation models only)",
            enabled: false,
            target: "",
            otherLabel: "",
          },
          { name: "Other", enabled: false, target: "", otherLabel: "" },
        ],
        ethicalConstraints: [
          "No use of protected attributes (race, religion…)",
          "Must allow human override on adverse decisions",
          "Data use limited to this BR's stated purpose",
          "Requires explicit user consent for data use",
        ],
        ethicalConstraintsOther: "",
      },
    },
  ],
};

const SEED_GOVERNANCE_SETUPS: Record<string, GovernanceSetupArtifact> = {
  "PRJ-001": {
    id: "GOV-001",
    projectId: "PRJ-001",
    version: 1,
    status: "Approved",
    createdBy: "Omar Farooq (Quality Compliance Officer)",
    createdAt: "2026-12-05T11:00:00.000Z",
    editedBy: "Omar Farooq (Quality Compliance Officer)",
    editedAt: "2026-12-06T09:00:00.000Z",
    approvedBy: "Omar Farooq (Quality Compliance Officer)",
    approvedAt: "2026-12-06T11:30:00.000Z",
    upstreamLinks: [
      { artifactType: "ML Project", artifactId: "PRJ-001" },
      {
        artifactType: "Feasibility Assessment",
        artifactId: "FA-001",
        version: 2,
      },
    ],
    history: [],
    data: {
      selectedCategories: [
        "data_ethics",
        "transparency",
        "human_oversight",
        "accountability",
        "responsible_ai_policy",
        "regulatory_compliance",
        "third_party_sharing",
      ],
      dataEthics: {
        consentBasis: "Explicit consent obtained",
        sourcedLegallyEthically: "Yes, verified",
        vulnerablePopulation: "No",
      },
      transparency: {
        disclosureMethod: "In-app notice to end user",
        userAwarenessLevel: "Must know AI and how it works",
        explanation: "Yes, on request",
      },
      humanOversight: {
        level: "Human in the loop for high-impact decisions",
        override: "Human can override",
        escalation: "All high-impact decisions",
      },
      accountability: {
        signOff: "Dual approval (PM + QA)",
        ownershipRecord: "Yes, named owner per deployment",
      },
      responsibleAiPolicy: {
        policyReference: "Organization-wide Responsible AI charter",
        prohibitedUseCheck: "No prohibited use confirmed",
        reviewCadence: "Quarterly",
      },
      regulatoryCompliance: {
        frameworks: ["EU AI Act", "GDPR", "ISO/IEC 42001", "SOC 2"],
        otherLaw: "",
      },
      thirdPartySharing: {
        sharingBasis: "Yes, with data processing agreement",
        thirdPartyType: "Cloud/infra vendor",
        crossBorderTransfer: "Yes, within same regulatory region",
      },
    },
  },
};

const SEED_PROBLEM_ANALYSES: Record<string, ProblemAnalysisArtifact> = {
  "PRJ-001": {
    id: "PA-001",
    projectId: "PRJ-001",
    version: 1,
    status: "Approved",
    createdBy: "Sara Qureshi (Data Scientist)",
    createdAt: "2026-12-07T09:00:00.000Z",
    editedBy: "Sara Qureshi (Data Scientist)",
    editedAt: "2026-12-07T14:20:00.000Z",
    approvedBy: "Amina Tariq (Admin)",
    approvedAt: "2026-12-08T10:00:00.000Z",
    upstreamLinks: [
      { artifactType: "Business Story Case", artifactId: "BR-001", version: 1 },
      { artifactType: "Governance Setup", artifactId: "GOV-001", version: 1 },
    ],
    history: [],
    data: {
      businessStoryId: "BR-001",
      inputOutput: "Text→Text",
      inputOutputOther: "",
      mlVariant: "Classical ML/RL",
      learningType: "Supervised",
      problemType: "Classification",
      algorithms: ["Logistic Regression", "SVM", "KNN"],
      carbonEstimate: {
        computeTarget: "Cloud GPU",
        hardware: "A100",
        units: 2,
        powerPerUnitKw: 0.4,
        runtimeHrs: 4,
        pue: 1.25,
        gridIntensity: 0.35,
      },
    },
  },
};

const SEED_DATA_STORIES: Record<string, DataStoryArtifact[]> = {
  "PRJ-001": [
    {
      id: "DC1",
      projectId: "PRJ-001",
      version: 1,
      status: "Approved",
      createdBy: "Sara Qureshi (Data Scientist)",
      createdAt: "2026-12-09T10:00:00.000Z",
      editedBy: "Sara Qureshi (Data Scientist)",
      editedAt: "2026-12-09T16:15:00.000Z",
      approvedBy: "Bilal Mahmood (Project Manager)",
      approvedAt: "2026-12-10T09:30:00.000Z",
      upstreamLinks: [
        { artifactType: "Problem Analysis", artifactId: "PA-001", version: 1 },
        {
          artifactType: "Business Story Case",
          artifactId: "BR-001",
          version: 1,
        },
      ],
      history: [],
      data: {
        businessStoryIds: ["BR-001"],
        datasetSourceMode: "url",
        datasetUrl:
          "https://warehouse.bank.internal/ml/credit-risk-2026-q4.parquet",
        datasetFileName: "",
        collectionSource: "Core Banking Loan Ledger & Credit Bureau Feed",
        dataType: "Text",
        corpus: "Monolingual",
        instances: 64000,
        features: 35,
        splitTrain: 70,
        splitTest: 20,
        splitVal: 10,
      },
    },
  ],
};

const SEED_MODEL_STORIES: Record<string, ModelStoryArtifact[]> = {
  "PRJ-001": [
    {
      id: "MC1",
      projectId: "PRJ-001",
      version: 1,
      status: "Approved",
      createdBy: "Sara Qureshi (Data Scientist)",
      createdAt: "2026-12-11T11:00:00.000Z",
      editedBy: "Sara Qureshi (Data Scientist)",
      editedAt: "2026-12-12T15:00:00.000Z",
      approvedBy: "Amina Tariq (Admin)",
      approvedAt: "2026-12-13T10:00:00.000Z",
      upstreamLinks: [
        {
          artifactType: "Business Story Case",
          artifactId: "BR-001",
          version: 1,
        },
        { artifactType: "Data Story Case", artifactId: "DC1", version: 1 },
        { artifactType: "Problem Analysis", artifactId: "PA-001", version: 1 },
      ],
      history: [],
      data: {
        businessStoryId: "BR-001",
        dataStoryIds: ["DC1"],
        experimentationMode: "Parallel",
        algorithms: ["Logistic Regression", "SVM"],
        hyperparameters: [
          { key: "C", value: "1.0" },
          { key: "penalty", value: "l2" },
          { key: "class_weight", value: "balanced" },
          { key: "max_iter", value: "500" },
        ],
        trainedModelMode: "reference",
        trainedModelFileName: "",
        trainedModelUrl: "",
        trainedModelReference: "mlflow://models/credit-risk-default/1",
        trainingStart: "2026-12-11T12:00",
        trainingEnd: "2026-12-11T16:00",
        sustainabilityMode: "manual",
        codeCarbonFileName: "",
        durationHrs: 4,
        energyKwh: 4,
        co2eKg: 1.4,
      },
    },
  ],
};

const SEED_TEST_STORIES: Record<string, TestStoryArtifact> = {
  "PRJ-001": {
    id: "TS-001",
    projectId: "PRJ-001",
    version: 1,
    status: "Approved",
    createdBy: "Sara Qureshi (Data Scientist)",
    createdAt: "2026-12-14T10:00:00.000Z",
    editedBy: "Omar Farooq (Quality Compliance Officer)",
    editedAt: "2026-12-14T16:30:00.000Z",
    approvedBy: "Omar Farooq (Quality Compliance Officer)",
    approvedAt: "2026-12-15T09:00:00.000Z",
    upstreamLinks: [
      { artifactType: "Model Story Case", artifactId: "MC1", version: 1 },
      { artifactType: "Data Story Case", artifactId: "DC1", version: 1 },
    ],
    history: [],
    data: {
      modelStoryId: "MC1",
      dataStoryIds: ["DC1"],
      environment: "Beta",
      deploymentContext: "Human reviews output",
      problemType: "Classification",
      classBalance: "Moderately imbalanced",
      classificationCostlierError: "Missed positive",
      classificationPrimaryMetric: "Recall",
      classificationRobustnessTests: [
        "Noise/input perturbation",
        "Distribution shift",
        "Edge case set",
      ],
      fairnessFactor: "Region, Income bracket",
      regressionCostlierError: "Large errors",
      targetOutliers: "Some",
      regressionPrimaryMetric: "RMSE",
      regressionRobustnessTests: [
        "Noise/input perturbation",
        "Distribution shift",
      ],
      explainabilityMethod: "SHAP",
      criteria: [
        {
          id: "primary_metric",
          label: "Primary Metric (Recall)",
          required: true,
          operator: ">=",
          limit: 90,
          measured: 92.4,
          unit: "%",
        },
        {
          id: "robustness_drop",
          label: "Robustness (max drop)",
          required: true,
          operator: "<=",
          limit: 5,
          measured: 2.8,
          unit: "% drop",
        },
        {
          id: "fairness_ratio",
          label: "Fairness (ratio per factor)",
          required: true,
          operator: ">=",
          limit: 0.8,
          measured: 0.88,
          unit: "ratio",
        },
      ],
      overallResult: "Pass",
    },
  },
};

const SEED_GOVERNANCE_REVIEWS: Record<string, GovernanceReviewArtifact> = {
  "PRJ-001": {
    id: "GR-001",
    projectId: "PRJ-001",
    version: 1,
    status: "Approved",
    createdBy: "Omar Farooq (Quality Compliance Officer)",
    createdAt: "2026-12-15T10:00:00.000Z",
    editedBy: "Omar Farooq (Quality Compliance Officer)",
    editedAt: "2026-12-15T15:00:00.000Z",
    approvedBy: "Omar Farooq (Quality Compliance Officer)",
    approvedAt: "2026-12-15T15:00:00.000Z",
    upstreamLinks: [
      { artifactType: "Governance Setup", artifactId: "GOV-001", version: 1 },
    ],
    history: [],
    data: {
      reviewStatus: "Approved",
      auditTrail: "Complete",
      reviewedBy: "Omar Farooq",
    },
  },
};

const SEED_DEPLOYMENTS: Record<string, DeploymentArtifact[]> = {
  "PRJ-001": [
    {
      id: "DEP-001",
      projectId: "PRJ-001",
      version: 1,
      status: "Approved",
      createdBy: "Amina Tariq (Admin)",
      createdAt: "2026-12-16T09:00:00.000Z",
      editedBy: "Amina Tariq (Admin)",
      editedAt: "2026-12-16T11:00:00.000Z",
      approvedBy: "Bilal Mahmood (Project Manager)",
      approvedAt: "2026-12-16T14:00:00.000Z",
      upstreamLinks: [
        { artifactType: "Model Story Case", artifactId: "MC1", version: 1 },
        { artifactType: "Test Story Case", artifactId: "TS-001", version: 1 },
        {
          artifactType: "Governance Review",
          artifactId: "GR-001",
          version: 1,
        },
      ],
      history: [],
      data: {
        modelStoryId: "MC1",
        businessStoryId: "BR-001",
        dataVersion: "DC1 v1",
        role: "Champion/Challenger",
        environment: "Production",
        method: "Real-time API",
        deployedBy: "ML Engineer",
        modelsDeployedAs: "Champion-Challenger",
        integration: "Integrated",
      },
    },
    {
      id: "DEP-002",
      projectId: "PRJ-001",
      version: 1,
      status: "Submitted",
      createdBy: "Amina Tariq (Admin)",
      createdAt: "2026-12-17T09:00:00.000Z",
      editedBy: "Amina Tariq (Admin)",
      editedAt: "2026-12-17T09:30:00.000Z",
      upstreamLinks: [
        { artifactType: "Model Story Case", artifactId: "MC1", version: 1 },
        { artifactType: "Test Story Case", artifactId: "TS-001", version: 1 },
        {
          artifactType: "Governance Review",
          artifactId: "GR-001",
          version: 1,
        },
      ],
      history: [],
      data: {
        modelStoryId: "MC1",
        businessStoryId: "BR-001",
        dataVersion: "DC1 v1",
        role: "Canary/Shadow",
        environment: "Staging",
        method: "Batch job",
        deployedBy: "ML Engineer",
        modelsDeployedAs: "Single",
        integration: "Standalone",
      },
    },
  ],
};

const SEED_MONITORINGS: Record<string, MonitoringArtifact> = {
  "PRJ-001": {
    id: "MON-001",
    projectId: "PRJ-001",
    version: 1,
    status: "Submitted",
    createdBy: "Amina Tariq (Admin)",
    createdAt: "2026-12-22T08:00:00.000Z",
    editedBy: "Amina Tariq (Admin)",
    editedAt: "2026-12-26T10:30:00.000Z",
    upstreamLinks: [
      { artifactType: "Deployment", artifactId: "DEP-001", version: 1 },
    ],
    history: [],
    data: {
      deploymentId: "DEP-001",
      period: "7 days",
      customPeriod: "",
      metrics: [
        {
          id: "mon-1",
          parameter: "Accuracy/Performance",
          threshold: "≥ 90%",
          current: "91.2%",
          status: "Pass",
        },
        {
          id: "mon-2",
          parameter: "Latency",
          threshold: "≤ 200 ms",
          current: "240 ms",
          status: "Fail",
        },
        {
          id: "mon-3",
          parameter: "Fairness",
          threshold: "≥ 0.80 ratio",
          current: "0.86 ratio",
          status: "Pass",
        },
        {
          id: "mon-4",
          parameter: "Explainability",
          threshold: "Available",
          current: "Available",
          status: "Pass",
        },
      ],
      dataDrift: { status: "Not detected", severity: "None" },
      conceptDrift: { status: "Detected", severity: "Medium" },
      issuesFound: 2,
    },
  },
};

const SEED_RETRAININGS: Record<string, RetrainingArtifact> = {
  "PRJ-001": {
    id: "RET-001",
    projectId: "PRJ-001",
    version: 1,
    status: "Approved",
    createdBy: "Bilal Mahmood (Project Manager)",
    createdAt: "2026-12-27T09:00:00.000Z",
    editedBy: "Bilal Mahmood (Project Manager)",
    editedAt: "2026-12-27T11:30:00.000Z",
    approvedBy: "Bilal Mahmood (Project Manager)",
    approvedAt: "2026-12-27T11:30:00.000Z",
    upstreamLinks: [
      { artifactType: "Monitoring", artifactId: "MON-001", version: 1 },
      { artifactType: "Model Story Case", artifactId: "MC1", version: 1 },
    ],
    history: [],
    data: {
      modelStoryId: "MC1",
      origin: "Post-deployment",
      source: "Monitoring",
      detectedIssue:
        "Latency (240 ms) breached threshold ≤ 200 ms; Concept drift detected (Medium)",
      triggerType: "Manual review",
      reviewedBy: "ML Engineer",
      cause: "Model issue",
      returnsTo: "Model Story",
      estimatedCost: 1850,
      estimatedEnergyKwh: 14.5,
      decision: "Approved",
    },
  },
};

export interface GovernanceState {
  activeRole: SystemRole;
  showReviewNotes: boolean;
  roleAccounts: RoleAccount[];
  accessRights: AccessRightsMatrix;
  projects: MLProject[];
  feasibilities: Record<string, FeasibilityArtifact>;
  businessStories: Record<string, BusinessStoryArtifact[]>;
  governanceSetups: Record<string, GovernanceSetupArtifact>;
  problemAnalyses: Record<string, ProblemAnalysisArtifact>;
  dataStories: Record<string, DataStoryArtifact[]>;
  modelStories: Record<string, ModelStoryArtifact[]>;
  testStories: Record<string, TestStoryArtifact>;
  governanceReviews: Record<string, GovernanceReviewArtifact>;
  deployments: Record<string, DeploymentArtifact[]>;
  monitorings: Record<string, MonitoringArtifact>;
  retrainings: Record<string, RetrainingArtifact>;

  // Actions
  setActiveRole: (role: SystemRole) => void;
  setShowReviewNotes: (show: boolean) => void;
  addRoleAccount: (input: Omit<RoleAccount, "id" | "createdAt">) => RoleAccount;
  toggleAccessRight: (
    role: SystemRole,
    moduleKey: AccessRightModuleKey,
    action: AccessRightAction,
    value: boolean
  ) => void;
  addProject: (input: {
    title: string;
    primaryClientOwner: string;
    projectManager: string;
  }) => MLProject;
  saveFeasibility: (
    projectId: string,
    data: FeasibilityAssessmentData,
    nextStatus?: ArtifactStatus
  ) => FeasibilityArtifact;
  createNewFeasibilityVersion: (projectId: string) => FeasibilityArtifact | null;
  updateFeasibilityStatus: (
    projectId: string,
    status: ArtifactStatus
  ) => FeasibilityArtifact | null;

  // Section 3: Business Story Cases
  createBusinessStory: (projectId: string) => BusinessStoryArtifact;
  saveBusinessStory: (
    projectId: string,
    storyId: string,
    data: BusinessStoryData,
    nextStatus?: ArtifactStatus
  ) => BusinessStoryArtifact | null;
  createNewBusinessStoryVersion: (
    projectId: string,
    storyId: string
  ) => BusinessStoryArtifact | null;
  updateBusinessStoryStatus: (
    projectId: string,
    storyId: string,
    status: ArtifactStatus
  ) => BusinessStoryArtifact | null;

  // Section 4: Governance & Compliance Setup
  saveGovernanceSetup: (
    projectId: string,
    data: GovernanceSetupData,
    nextStatus?: ArtifactStatus
  ) => GovernanceSetupArtifact;
  createNewGovernanceSetupVersion: (
    projectId: string
  ) => GovernanceSetupArtifact | null;
  updateGovernanceSetupStatus: (
    projectId: string,
    status: ArtifactStatus
  ) => GovernanceSetupArtifact | null;

  // Section 5: Problem Analysis
  saveProblemAnalysis: (
    projectId: string,
    data: ProblemAnalysisData,
    nextStatus?: ArtifactStatus
  ) => ProblemAnalysisArtifact;
  createNewProblemAnalysisVersion: (
    projectId: string
  ) => ProblemAnalysisArtifact | null;
  updateProblemAnalysisStatus: (
    projectId: string,
    status: ArtifactStatus
  ) => ProblemAnalysisArtifact | null;

  // Section 6: Data Story Cases
  createDataStory: (projectId: string) => DataStoryArtifact;
  saveDataStory: (
    projectId: string,
    dataStoryId: string,
    data: DataStoryData,
    nextStatus?: ArtifactStatus
  ) => DataStoryArtifact | null;
  createNewDataStoryVersion: (
    projectId: string,
    dataStoryId: string
  ) => DataStoryArtifact | null;
  updateDataStoryStatus: (
    projectId: string,
    dataStoryId: string,
    status: ArtifactStatus
  ) => DataStoryArtifact | null;

  // Section 7: Model Story Cases
  createModelStory: (projectId: string) => ModelStoryArtifact;
  saveModelStory: (
    projectId: string,
    modelStoryId: string,
    data: ModelStoryData,
    nextStatus?: ArtifactStatus
  ) => ModelStoryArtifact | null;
  createNewModelStoryVersion: (
    projectId: string,
    modelStoryId: string
  ) => ModelStoryArtifact | null;
  updateModelStoryStatus: (
    projectId: string,
    modelStoryId: string,
    status: ArtifactStatus
  ) => ModelStoryArtifact | null;

  // Section 8: Test Story Case
  saveTestStory: (
    projectId: string,
    data: TestStoryData,
    nextStatus?: ArtifactStatus
  ) => TestStoryArtifact;
  createNewTestStoryVersion: (projectId: string) => TestStoryArtifact | null;
  updateTestStoryStatus: (
    projectId: string,
    status: ArtifactStatus
  ) => TestStoryArtifact | null;

  // Section 9: Governance Review
  saveGovernanceReview: (
    projectId: string,
    data: GovernanceReviewData,
    nextStatus?: ArtifactStatus
  ) => GovernanceReviewArtifact;
  createNewGovernanceReviewVersion: (
    projectId: string
  ) => GovernanceReviewArtifact | null;

  // Section 10: Deployment
  createDeployment: (projectId: string) => DeploymentArtifact;
  saveDeployment: (
    projectId: string,
    deploymentId: string,
    data: DeploymentData,
    nextStatus?: ArtifactStatus
  ) => DeploymentArtifact | null;
  createNewDeploymentVersion: (
    projectId: string,
    deploymentId: string
  ) => DeploymentArtifact | null;
  updateDeploymentStatus: (
    projectId: string,
    deploymentId: string,
    status: ArtifactStatus
  ) => DeploymentArtifact | null;

  // Section 11: Monitoring
  saveMonitoring: (
    projectId: string,
    data: MonitoringData,
    nextStatus?: ArtifactStatus
  ) => MonitoringArtifact;
  createNewMonitoringVersion: (projectId: string) => MonitoringArtifact | null;

  // Section 12: Retraining
  sendMonitoringToRetraining: (
    projectId: string,
    params: { modelStoryId: string; detectedIssue: string }
  ) => RetrainingArtifact;
  saveRetraining: (
    projectId: string,
    data: RetrainingData,
    nextStatus?: ArtifactStatus
  ) => RetrainingArtifact;
  createNewRetrainingVersion: (projectId: string) => RetrainingArtifact | null;
  executeRetraining: (projectId: string) => {
    slug: "business-story" | "data-story" | "model-story";
    targetLabel: string;
    newVersion: number;
  } | null;

  resetDemoData: () => void;
}

function getActorLabel(role: SystemRole, accounts: RoleAccount[]): string {
  const match = accounts.find((a) => a.role === role);
  return match ? `${match.name} (${role})` : role;
}

export const useGovernanceStore = create<GovernanceState>()(
  persist(
    (set, get) => ({
      activeRole: "Admin",
      showReviewNotes: true,
      roleAccounts: SEED_ROLE_ACCOUNTS,
      accessRights: createDefaultAccessRights(),
      projects: SEED_PROJECTS,
      feasibilities: SEED_FEASIBILITIES,
      businessStories: SEED_BUSINESS_STORIES,
      governanceSetups: SEED_GOVERNANCE_SETUPS,
      problemAnalyses: SEED_PROBLEM_ANALYSES,
      dataStories: SEED_DATA_STORIES,
      modelStories: SEED_MODEL_STORIES,
      testStories: SEED_TEST_STORIES,
      governanceReviews: SEED_GOVERNANCE_REVIEWS,
      deployments: SEED_DEPLOYMENTS,
      monitorings: SEED_MONITORINGS,
      retrainings: SEED_RETRAININGS,

      setActiveRole: (role) => {
        if (SYSTEM_ROLES.includes(role)) {
          set({ activeRole: role });
        }
      },

      setShowReviewNotes: (show) => {
        set({ showReviewNotes: show });
      },

      addRoleAccount: (input) => {
        const current = get().roleAccounts;
        const nextNum = current.length + 1;
        const account: RoleAccount = {
          ...input,
          id: `USR-${String(nextNum).padStart(3, "0")}`,
          createdAt: new Date().toISOString(),
        };
        set({ roleAccounts: [...current, account] });
        return account;
      },

      toggleAccessRight: (role, moduleKey, action, value) => {
        set((state) => ({
          accessRights: {
            ...state.accessRights,
            [role]: {
              ...state.accessRights[role],
              [moduleKey]: {
                ...state.accessRights[role][moduleKey],
                [action]: value,
              },
            },
          },
        }));
      },

      addProject: (input) => {
        const state = get();
        const nextNum = state.projects.length + 1;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const project: MLProject = {
          id: `PRJ-${String(nextNum).padStart(3, "0")}`,
          title: input.title,
          primaryClientOwner: input.primaryClientOwner,
          projectManager: input.projectManager,
          createdBy: actor,
          createdAt: now,
          editedBy: actor,
          editedAt: now,
        };
        set({ projects: [project, ...state.projects] });
        return project;
      },

      saveFeasibility: (projectId, data, nextStatus) => {
        const state = get();
        const existing = state.feasibilities[projectId];
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);

        if (!existing) {
          const nextNum = Object.keys(state.feasibilities).length + 1;
          const created: FeasibilityArtifact = {
            id: `FA-${String(nextNum).padStart(3, "0")}`,
            projectId,
            version: 1,
            status: nextStatus ?? "Draft",
            createdBy: actor,
            createdAt: now,
            editedBy: actor,
            editedAt: now,
            upstreamLinks: [{ artifactType: "ML Project", artifactId: projectId }],
            history: [],
            data,
          };
          set({
            feasibilities: {
              ...state.feasibilities,
              [projectId]: created,
            },
          });
          return created;
        }

        // If editing an Approved artifact, automatically snapshot and bump version per SPEC.md
        if (existing.status === "Approved") {
          const snapshot = {
            version: existing.version,
            status: existing.status,
            savedBy: existing.editedBy,
            savedAt: existing.editedAt,
            approvedBy: existing.approvedBy,
            approvedAt: existing.approvedAt,
            data: existing.data,
          };
          const bumped: FeasibilityArtifact = {
            ...existing,
            version: existing.version + 1,
            status: nextStatus ?? "Draft",
            editedBy: actor,
            editedAt: now,
            approvedBy: undefined,
            approvedAt: undefined,
            history: [snapshot, ...existing.history],
            data,
          };
          set({
            feasibilities: {
              ...state.feasibilities,
              [projectId]: bumped,
            },
          });
          return bumped;
        }

        const updated: FeasibilityArtifact = {
          ...existing,
          status: nextStatus ?? existing.status,
          editedBy: actor,
          editedAt: now,
          data,
        };
        set({
          feasibilities: {
            ...state.feasibilities,
            [projectId]: updated,
          },
        });
        return updated;
      },

      createNewFeasibilityVersion: (projectId) => {
        const state = get();
        const existing = state.feasibilities[projectId];
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const snapshot = {
          version: existing.version,
          status: existing.status,
          savedBy: existing.editedBy,
          savedAt: existing.editedAt,
          approvedBy: existing.approvedBy,
          approvedAt: existing.approvedAt,
          data: existing.data,
        };
        const bumped: FeasibilityArtifact = {
          ...existing,
          version: existing.version + 1,
          status: "Draft",
          editedBy: actor,
          editedAt: now,
          approvedBy: undefined,
          approvedAt: undefined,
          history: [snapshot, ...existing.history],
        };
        set({
          feasibilities: {
            ...state.feasibilities,
            [projectId]: bumped,
          },
        });
        return bumped;
      },

      updateFeasibilityStatus: (projectId, status) => {
        const state = get();
        const existing = state.feasibilities[projectId];
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const updated: FeasibilityArtifact = {
          ...existing,
          status,
          editedBy: actor,
          editedAt: now,
          approvedBy: status === "Approved" ? actor : existing.approvedBy,
          approvedAt: status === "Approved" ? now : existing.approvedAt,
        };
        set({
          feasibilities: {
            ...state.feasibilities,
            [projectId]: updated,
          },
        });
        return updated;
      },

      createBusinessStory: (projectId) => {
        const state = get();
        const existingList = state.businessStories[projectId] ?? [];
        const totalStories = Object.values(state.businessStories).reduce(
          (sum, list) => sum + list.length,
          0
        );
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const feasibility = state.feasibilities[projectId];
        const created: BusinessStoryArtifact = {
          id: `BR-${String(totalStories + 1).padStart(3, "0")}`,
          projectId,
          version: 1,
          status: "Draft",
          createdBy: actor,
          createdAt: now,
          editedBy: actor,
          editedAt: now,
          upstreamLinks: [
            { artifactType: "ML Project", artifactId: projectId },
            ...(feasibility
              ? [
                  {
                    artifactType: "Feasibility Assessment",
                    artifactId: feasibility.id,
                    version: feasibility.version,
                  },
                ]
              : []),
          ],
          history: [],
          data: createDefaultBusinessStoryData(),
        };
        set({
          businessStories: {
            ...state.businessStories,
            [projectId]: [...existingList, created],
          },
        });
        return created;
      },

      saveBusinessStory: (projectId, storyId, data, nextStatus) => {
        const state = get();
        const list = state.businessStories[projectId] ?? [];
        const existing = list.find((s) => s.id === storyId);
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);

        let updated: BusinessStoryArtifact;
        if (existing.status === "Approved") {
          const snapshot = {
            version: existing.version,
            status: existing.status,
            savedBy: existing.editedBy,
            savedAt: existing.editedAt,
            approvedBy: existing.approvedBy,
            approvedAt: existing.approvedAt,
            data: existing.data,
          };
          updated = {
            ...existing,
            version: existing.version + 1,
            status: nextStatus ?? "Draft",
            editedBy: actor,
            editedAt: now,
            approvedBy: undefined,
            approvedAt: undefined,
            history: [snapshot, ...existing.history],
            data,
          };
        } else {
          updated = {
            ...existing,
            status: nextStatus ?? existing.status,
            editedBy: actor,
            editedAt: now,
            data,
          };
        }

        set({
          businessStories: {
            ...state.businessStories,
            [projectId]: list.map((s) => (s.id === storyId ? updated : s)),
          },
        });
        return updated;
      },

      createNewBusinessStoryVersion: (projectId, storyId) => {
        const state = get();
        const list = state.businessStories[projectId] ?? [];
        const existing = list.find((s) => s.id === storyId);
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const snapshot = {
          version: existing.version,
          status: existing.status,
          savedBy: existing.editedBy,
          savedAt: existing.editedAt,
          approvedBy: existing.approvedBy,
          approvedAt: existing.approvedAt,
          data: existing.data,
        };
        const bumped: BusinessStoryArtifact = {
          ...existing,
          version: existing.version + 1,
          status: "Draft",
          editedBy: actor,
          editedAt: now,
          approvedBy: undefined,
          approvedAt: undefined,
          history: [snapshot, ...existing.history],
        };
        set({
          businessStories: {
            ...state.businessStories,
            [projectId]: list.map((s) => (s.id === storyId ? bumped : s)),
          },
        });
        return bumped;
      },

      updateBusinessStoryStatus: (projectId, storyId, status) => {
        const state = get();
        const list = state.businessStories[projectId] ?? [];
        const existing = list.find((s) => s.id === storyId);
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const updated: BusinessStoryArtifact = {
          ...existing,
          status,
          editedBy: actor,
          editedAt: now,
          approvedBy: status === "Approved" ? actor : existing.approvedBy,
          approvedAt: status === "Approved" ? now : existing.approvedAt,
        };
        set({
          businessStories: {
            ...state.businessStories,
            [projectId]: list.map((s) => (s.id === storyId ? updated : s)),
          },
        });
        return updated;
      },

      saveGovernanceSetup: (projectId, data, nextStatus) => {
        const state = get();
        const existing = state.governanceSetups[projectId];
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const feasibility = state.feasibilities[projectId];

        if (!existing) {
          const nextNum = Object.keys(state.governanceSetups).length + 1;
          const created: GovernanceSetupArtifact = {
            id: `GOV-${String(nextNum).padStart(3, "0")}`,
            projectId,
            version: 1,
            status: nextStatus ?? "Draft",
            createdBy: actor,
            createdAt: now,
            editedBy: actor,
            editedAt: now,
            upstreamLinks: [
              { artifactType: "ML Project", artifactId: projectId },
              ...(feasibility
                ? [
                    {
                      artifactType: "Feasibility Assessment",
                      artifactId: feasibility.id,
                      version: feasibility.version,
                    },
                  ]
                : []),
            ],
            history: [],
            data,
          };
          set({
            governanceSetups: {
              ...state.governanceSetups,
              [projectId]: created,
            },
          });
          return created;
        }

        if (existing.status === "Approved") {
          const snapshot = {
            version: existing.version,
            status: existing.status,
            savedBy: existing.editedBy,
            savedAt: existing.editedAt,
            approvedBy: existing.approvedBy,
            approvedAt: existing.approvedAt,
            data: existing.data,
          };
          const bumped: GovernanceSetupArtifact = {
            ...existing,
            version: existing.version + 1,
            status: nextStatus ?? "Draft",
            editedBy: actor,
            editedAt: now,
            approvedBy: undefined,
            approvedAt: undefined,
            history: [snapshot, ...existing.history],
            data,
          };
          set({
            governanceSetups: {
              ...state.governanceSetups,
              [projectId]: bumped,
            },
          });
          return bumped;
        }

        const updated: GovernanceSetupArtifact = {
          ...existing,
          status: nextStatus ?? existing.status,
          editedBy: actor,
          editedAt: now,
          data,
        };
        set({
          governanceSetups: {
            ...state.governanceSetups,
            [projectId]: updated,
          },
        });
        return updated;
      },

      createNewGovernanceSetupVersion: (projectId) => {
        const state = get();
        const existing = state.governanceSetups[projectId];
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const snapshot = {
          version: existing.version,
          status: existing.status,
          savedBy: existing.editedBy,
          savedAt: existing.editedAt,
          approvedBy: existing.approvedBy,
          approvedAt: existing.approvedAt,
          data: existing.data,
        };
        const bumped: GovernanceSetupArtifact = {
          ...existing,
          version: existing.version + 1,
          status: "Draft",
          editedBy: actor,
          editedAt: now,
          approvedBy: undefined,
          approvedAt: undefined,
          history: [snapshot, ...existing.history],
        };
        set({
          governanceSetups: {
            ...state.governanceSetups,
            [projectId]: bumped,
          },
        });
        return bumped;
      },

      updateGovernanceSetupStatus: (projectId, status) => {
        const state = get();
        const existing = state.governanceSetups[projectId];
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const updated: GovernanceSetupArtifact = {
          ...existing,
          status,
          editedBy: actor,
          editedAt: now,
          approvedBy: status === "Approved" ? actor : existing.approvedBy,
          approvedAt: status === "Approved" ? now : existing.approvedAt,
        };
        set({
          governanceSetups: {
            ...state.governanceSetups,
            [projectId]: updated,
          },
        });
        return updated;
      },

      saveProblemAnalysis: (projectId, data, nextStatus) => {
        const state = get();
        const existing = state.problemAnalyses[projectId];
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const gov = state.governanceSetups[projectId];
        const stories = state.businessStories[projectId] ?? [];
        const selectedBr = stories.find((b) => b.id === data.businessStoryId);

        const upstreamLinks = [
          ...(selectedBr
            ? [
                {
                  artifactType: "Business Story Case",
                  artifactId: selectedBr.id,
                  version: selectedBr.version,
                },
              ]
            : []),
          ...(gov
            ? [
                {
                  artifactType: "Governance Setup",
                  artifactId: gov.id,
                  version: gov.version,
                },
              ]
            : []),
        ];

        if (!existing) {
          const nextNum = Object.keys(state.problemAnalyses).length + 1;
          const created: ProblemAnalysisArtifact = {
            id: `PA-${String(nextNum).padStart(3, "0")}`,
            projectId,
            version: 1,
            status: nextStatus ?? "Draft",
            createdBy: actor,
            createdAt: now,
            editedBy: actor,
            editedAt: now,
            upstreamLinks,
            history: [],
            data,
          };
          set({
            problemAnalyses: {
              ...state.problemAnalyses,
              [projectId]: created,
            },
          });
          return created;
        }

        if (existing.status === "Approved") {
          const snapshot = {
            version: existing.version,
            status: existing.status,
            savedBy: existing.editedBy,
            savedAt: existing.editedAt,
            approvedBy: existing.approvedBy,
            approvedAt: existing.approvedAt,
            data: existing.data,
          };
          const bumped: ProblemAnalysisArtifact = {
            ...existing,
            version: existing.version + 1,
            status: nextStatus ?? "Draft",
            editedBy: actor,
            editedAt: now,
            approvedBy: undefined,
            approvedAt: undefined,
            upstreamLinks,
            history: [snapshot, ...existing.history],
            data,
          };
          set({
            problemAnalyses: {
              ...state.problemAnalyses,
              [projectId]: bumped,
            },
          });
          return bumped;
        }

        const updated: ProblemAnalysisArtifact = {
          ...existing,
          status: nextStatus ?? existing.status,
          editedBy: actor,
          editedAt: now,
          upstreamLinks,
          data,
        };
        set({
          problemAnalyses: {
            ...state.problemAnalyses,
            [projectId]: updated,
          },
        });
        return updated;
      },

      createNewProblemAnalysisVersion: (projectId) => {
        const state = get();
        const existing = state.problemAnalyses[projectId];
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const snapshot = {
          version: existing.version,
          status: existing.status,
          savedBy: existing.editedBy,
          savedAt: existing.editedAt,
          approvedBy: existing.approvedBy,
          approvedAt: existing.approvedAt,
          data: existing.data,
        };
        const bumped: ProblemAnalysisArtifact = {
          ...existing,
          version: existing.version + 1,
          status: "Draft",
          editedBy: actor,
          editedAt: now,
          approvedBy: undefined,
          approvedAt: undefined,
          history: [snapshot, ...existing.history],
        };
        set({
          problemAnalyses: {
            ...state.problemAnalyses,
            [projectId]: bumped,
          },
        });
        return bumped;
      },

      updateProblemAnalysisStatus: (projectId, status) => {
        const state = get();
        const existing = state.problemAnalyses[projectId];
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const updated: ProblemAnalysisArtifact = {
          ...existing,
          status,
          editedBy: actor,
          editedAt: now,
          approvedBy: status === "Approved" ? actor : existing.approvedBy,
          approvedAt: status === "Approved" ? now : existing.approvedAt,
        };
        set({
          problemAnalyses: {
            ...state.problemAnalyses,
            [projectId]: updated,
          },
        });
        return updated;
      },

      createDataStory: (projectId) => {
        const state = get();
        const existingList = state.dataStories[projectId] ?? [];
        const totalDataStories = Object.values(state.dataStories).reduce(
          (sum, list) => sum + list.length,
          0
        );
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const pa = state.problemAnalyses[projectId];
        const brs = state.businessStories[projectId] ?? [];
        const defaultBrIds = pa?.data.businessStoryId
          ? [pa.data.businessStoryId]
          : brs[0]
            ? [brs[0].id]
            : [];

        const upstreamLinks = [
          ...(pa
            ? [
                {
                  artifactType: "Problem Analysis",
                  artifactId: pa.id,
                  version: pa.version,
                },
              ]
            : []),
          ...defaultBrIds.map((brId) => {
            const br = brs.find((b) => b.id === brId);
            return {
              artifactType: "Business Story Case",
              artifactId: brId,
              version: br?.version,
            };
          }),
        ];

        const created: DataStoryArtifact = {
          id: `DC${totalDataStories + 1}`,
          projectId,
          version: 1,
          status: "Draft",
          createdBy: actor,
          createdAt: now,
          editedBy: actor,
          editedAt: now,
          upstreamLinks,
          history: [],
          data: createDefaultDataStoryData(defaultBrIds),
        };
        set({
          dataStories: {
            ...state.dataStories,
            [projectId]: [...existingList, created],
          },
        });
        return created;
      },

      saveDataStory: (projectId, dataStoryId, data, nextStatus) => {
        const state = get();
        const list = state.dataStories[projectId] ?? [];
        const existing = list.find((d) => d.id === dataStoryId);
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const pa = state.problemAnalyses[projectId];
        const brs = state.businessStories[projectId] ?? [];

        const upstreamLinks = [
          ...(pa
            ? [
                {
                  artifactType: "Problem Analysis",
                  artifactId: pa.id,
                  version: pa.version,
                },
              ]
            : []),
          ...data.businessStoryIds.map((brId) => {
            const br = brs.find((b) => b.id === brId);
            return {
              artifactType: "Business Story Case",
              artifactId: brId,
              version: br?.version,
            };
          }),
        ];

        let updated: DataStoryArtifact;
        if (existing.status === "Approved") {
          const snapshot = {
            version: existing.version,
            status: existing.status,
            savedBy: existing.editedBy,
            savedAt: existing.editedAt,
            approvedBy: existing.approvedBy,
            approvedAt: existing.approvedAt,
            data: existing.data,
          };
          updated = {
            ...existing,
            version: existing.version + 1,
            status: nextStatus ?? "Draft",
            editedBy: actor,
            editedAt: now,
            approvedBy: undefined,
            approvedAt: undefined,
            upstreamLinks,
            history: [snapshot, ...existing.history],
            data,
          };
        } else {
          updated = {
            ...existing,
            status: nextStatus ?? existing.status,
            editedBy: actor,
            editedAt: now,
            upstreamLinks,
            data,
          };
        }

        set({
          dataStories: {
            ...state.dataStories,
            [projectId]: list.map((d) => (d.id === dataStoryId ? updated : d)),
          },
        });
        return updated;
      },

      createNewDataStoryVersion: (projectId, dataStoryId) => {
        const state = get();
        const list = state.dataStories[projectId] ?? [];
        const existing = list.find((d) => d.id === dataStoryId);
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const snapshot = {
          version: existing.version,
          status: existing.status,
          savedBy: existing.editedBy,
          savedAt: existing.editedAt,
          approvedBy: existing.approvedBy,
          approvedAt: existing.approvedAt,
          data: existing.data,
        };
        const bumped: DataStoryArtifact = {
          ...existing,
          version: existing.version + 1,
          status: "Draft",
          editedBy: actor,
          editedAt: now,
          approvedBy: undefined,
          approvedAt: undefined,
          history: [snapshot, ...existing.history],
        };
        set({
          dataStories: {
            ...state.dataStories,
            [projectId]: list.map((d) => (d.id === dataStoryId ? bumped : d)),
          },
        });
        return bumped;
      },

      updateDataStoryStatus: (projectId, dataStoryId, status) => {
        const state = get();
        const list = state.dataStories[projectId] ?? [];
        const existing = list.find((d) => d.id === dataStoryId);
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const updated: DataStoryArtifact = {
          ...existing,
          status,
          editedBy: actor,
          editedAt: now,
          approvedBy: status === "Approved" ? actor : existing.approvedBy,
          approvedAt: status === "Approved" ? now : existing.approvedAt,
        };
        set({
          dataStories: {
            ...state.dataStories,
            [projectId]: list.map((d) => (d.id === dataStoryId ? updated : d)),
          },
        });
        return updated;
      },

      createModelStory: (projectId) => {
        const state = get();
        const existingList = state.modelStories[projectId] ?? [];
        const totalModelStories = Object.values(state.modelStories).reduce(
          (sum, list) => sum + list.length,
          0
        );
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const pa = state.problemAnalyses[projectId];
        const brs = state.businessStories[projectId] ?? [];
        const dcs = state.dataStories[projectId] ?? [];

        const defaultBrId = pa?.data.businessStoryId || brs[0]?.id || "";
        const defaultDcIds = dcs[0] ? [dcs[0].id] : [];
        const defaultAlgos = pa?.data.algorithms ?? [];

        const upstreamLinks = [
          ...(defaultBrId
            ? [
                {
                  artifactType: "Business Story Case",
                  artifactId: defaultBrId,
                  version: brs.find((b) => b.id === defaultBrId)?.version,
                },
              ]
            : []),
          ...defaultDcIds.map((dcId) => ({
            artifactType: "Data Story Case",
            artifactId: dcId,
            version: dcs.find((d) => d.id === dcId)?.version,
          })),
          ...(pa
            ? [
                {
                  artifactType: "Problem Analysis",
                  artifactId: pa.id,
                  version: pa.version,
                },
              ]
            : []),
        ];

        const created: ModelStoryArtifact = {
          id: `MC${totalModelStories + 1}`,
          projectId,
          version: 1,
          status: "Draft",
          createdBy: actor,
          createdAt: now,
          editedBy: actor,
          editedAt: now,
          upstreamLinks,
          history: [],
          data: createDefaultModelStoryData({
            businessStoryId: defaultBrId,
            dataStoryIds: defaultDcIds,
            algorithms: defaultAlgos,
          }),
        };
        set({
          modelStories: {
            ...state.modelStories,
            [projectId]: [...existingList, created],
          },
        });
        return created;
      },

      saveModelStory: (projectId, modelStoryId, data, nextStatus) => {
        const state = get();
        const list = state.modelStories[projectId] ?? [];
        const existing = list.find((m) => m.id === modelStoryId);
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const pa = state.problemAnalyses[projectId];
        const brs = state.businessStories[projectId] ?? [];
        const dcs = state.dataStories[projectId] ?? [];

        const upstreamLinks = [
          ...(data.businessStoryId
            ? [
                {
                  artifactType: "Business Story Case",
                  artifactId: data.businessStoryId,
                  version: brs.find((b) => b.id === data.businessStoryId)
                    ?.version,
                },
              ]
            : []),
          ...data.dataStoryIds.map((dcId) => ({
            artifactType: "Data Story Case",
            artifactId: dcId,
            version: dcs.find((d) => d.id === dcId)?.version,
          })),
          ...(pa
            ? [
                {
                  artifactType: "Problem Analysis",
                  artifactId: pa.id,
                  version: pa.version,
                },
              ]
            : []),
        ];

        let updated: ModelStoryArtifact;
        if (existing.status === "Approved") {
          const snapshot = {
            version: existing.version,
            status: existing.status,
            savedBy: existing.editedBy,
            savedAt: existing.editedAt,
            approvedBy: existing.approvedBy,
            approvedAt: existing.approvedAt,
            data: existing.data,
          };
          updated = {
            ...existing,
            version: existing.version + 1,
            status: nextStatus ?? "Draft",
            editedBy: actor,
            editedAt: now,
            approvedBy: undefined,
            approvedAt: undefined,
            upstreamLinks,
            history: [snapshot, ...existing.history],
            data,
          };
        } else {
          updated = {
            ...existing,
            status: nextStatus ?? existing.status,
            editedBy: actor,
            editedAt: now,
            upstreamLinks,
            data,
          };
        }

        set({
          modelStories: {
            ...state.modelStories,
            [projectId]: list.map((m) => (m.id === modelStoryId ? updated : m)),
          },
        });
        return updated;
      },

      createNewModelStoryVersion: (projectId, modelStoryId) => {
        const state = get();
        const list = state.modelStories[projectId] ?? [];
        const existing = list.find((m) => m.id === modelStoryId);
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const snapshot = {
          version: existing.version,
          status: existing.status,
          savedBy: existing.editedBy,
          savedAt: existing.editedAt,
          approvedBy: existing.approvedBy,
          approvedAt: existing.approvedAt,
          data: existing.data,
        };
        const bumped: ModelStoryArtifact = {
          ...existing,
          version: existing.version + 1,
          status: "Draft",
          editedBy: actor,
          editedAt: now,
          approvedBy: undefined,
          approvedAt: undefined,
          history: [snapshot, ...existing.history],
        };
        set({
          modelStories: {
            ...state.modelStories,
            [projectId]: list.map((m) => (m.id === modelStoryId ? bumped : m)),
          },
        });
        return bumped;
      },

      updateModelStoryStatus: (projectId, modelStoryId, status) => {
        const state = get();
        const list = state.modelStories[projectId] ?? [];
        const existing = list.find((m) => m.id === modelStoryId);
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const updated: ModelStoryArtifact = {
          ...existing,
          status,
          editedBy: actor,
          editedAt: now,
          approvedBy: status === "Approved" ? actor : existing.approvedBy,
          approvedAt: status === "Approved" ? now : existing.approvedAt,
        };
        set({
          modelStories: {
            ...state.modelStories,
            [projectId]: list.map((m) => (m.id === modelStoryId ? updated : m)),
          },
        });
        return updated;
      },

      saveTestStory: (projectId, data, nextStatus) => {
        const state = get();
        const existing = state.testStories[projectId];
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const mcs = state.modelStories[projectId] ?? [];
        const dcs = state.dataStories[projectId] ?? [];
        const upstreamLinks = [
          ...(data.modelStoryId
            ? [
                {
                  artifactType: "Model Story Case",
                  artifactId: data.modelStoryId,
                  version: mcs.find((m) => m.id === data.modelStoryId)?.version,
                },
              ]
            : []),
          ...data.dataStoryIds.map((dcId) => ({
            artifactType: "Data Story Case",
            artifactId: dcId,
            version: dcs.find((d) => d.id === dcId)?.version,
          })),
        ];

        if (!existing) {
          const nextNum = Object.keys(state.testStories).length + 1;
          const created: TestStoryArtifact = {
            id: `TS-${String(nextNum).padStart(3, "0")}`,
            projectId,
            version: 1,
            status: nextStatus ?? "Draft",
            createdBy: actor,
            createdAt: now,
            editedBy: actor,
            editedAt: now,
            upstreamLinks,
            history: [],
            data,
          };
          set({
            testStories: {
              ...state.testStories,
              [projectId]: created,
            },
          });
          return created;
        }

        if (existing.status === "Approved") {
          const snapshot = {
            version: existing.version,
            status: existing.status,
            savedBy: existing.editedBy,
            savedAt: existing.editedAt,
            approvedBy: existing.approvedBy,
            approvedAt: existing.approvedAt,
            data: existing.data,
          };
          const bumped: TestStoryArtifact = {
            ...existing,
            version: existing.version + 1,
            status: nextStatus ?? "Draft",
            editedBy: actor,
            editedAt: now,
            approvedBy: undefined,
            approvedAt: undefined,
            upstreamLinks,
            history: [snapshot, ...existing.history],
            data,
          };
          set({
            testStories: {
              ...state.testStories,
              [projectId]: bumped,
            },
          });
          return bumped;
        }

        const updated: TestStoryArtifact = {
          ...existing,
          status: nextStatus ?? existing.status,
          editedBy: actor,
          editedAt: now,
          upstreamLinks,
          data,
        };
        set({
          testStories: {
            ...state.testStories,
            [projectId]: updated,
          },
        });
        return updated;
      },

      createNewTestStoryVersion: (projectId) => {
        const state = get();
        const existing = state.testStories[projectId];
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const snapshot = {
          version: existing.version,
          status: existing.status,
          savedBy: existing.editedBy,
          savedAt: existing.editedAt,
          approvedBy: existing.approvedBy,
          approvedAt: existing.approvedAt,
          data: existing.data,
        };
        const bumped: TestStoryArtifact = {
          ...existing,
          version: existing.version + 1,
          status: "Draft",
          editedBy: actor,
          editedAt: now,
          approvedBy: undefined,
          approvedAt: undefined,
          history: [snapshot, ...existing.history],
        };
        set({
          testStories: {
            ...state.testStories,
            [projectId]: bumped,
          },
        });
        return bumped;
      },

      updateTestStoryStatus: (projectId, status) => {
        const state = get();
        const existing = state.testStories[projectId];
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const updated: TestStoryArtifact = {
          ...existing,
          status,
          editedBy: actor,
          editedAt: now,
          approvedBy: status === "Approved" ? actor : existing.approvedBy,
          approvedAt: status === "Approved" ? now : existing.approvedAt,
        };
        set({
          testStories: {
            ...state.testStories,
            [projectId]: updated,
          },
        });
        return updated;
      },

      saveGovernanceReview: (projectId, data, nextStatus) => {
        const state = get();
        const existing = state.governanceReviews[projectId];
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const govSetup = state.governanceSetups[projectId];
        const derivedArtifactStatus: ArtifactStatus =
          nextStatus ??
          (data.reviewStatus === "Approved"
            ? "Approved"
            : data.reviewStatus === "Rejected"
              ? "Rejected"
              : "Submitted");

        const upstreamLinks = govSetup
          ? [
              {
                artifactType: "Governance Setup",
                artifactId: govSetup.id,
                version: govSetup.version,
              },
            ]
          : [];

        if (!existing) {
          const nextNum = Object.keys(state.governanceReviews).length + 1;
          const created: GovernanceReviewArtifact = {
            id: `GR-${String(nextNum).padStart(3, "0")}`,
            projectId,
            version: 1,
            status: derivedArtifactStatus,
            createdBy: actor,
            createdAt: now,
            editedBy: actor,
            editedAt: now,
            approvedBy: data.reviewStatus === "Approved" ? actor : undefined,
            approvedAt: data.reviewStatus === "Approved" ? now : undefined,
            upstreamLinks,
            history: [],
            data,
          };
          set({
            governanceReviews: {
              ...state.governanceReviews,
              [projectId]: created,
            },
          });
          return created;
        }

        const updated: GovernanceReviewArtifact = {
          ...existing,
          status: derivedArtifactStatus,
          editedBy: actor,
          editedAt: now,
          approvedBy:
            data.reviewStatus === "Approved" ? actor : existing.approvedBy,
          approvedAt:
            data.reviewStatus === "Approved" ? now : existing.approvedAt,
          upstreamLinks,
          data,
        };
        set({
          governanceReviews: {
            ...state.governanceReviews,
            [projectId]: updated,
          },
        });
        return updated;
      },

      createNewGovernanceReviewVersion: (projectId) => {
        const state = get();
        const existing = state.governanceReviews[projectId];
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const snapshot = {
          version: existing.version,
          status: existing.status,
          savedBy: existing.editedBy,
          savedAt: existing.editedAt,
          approvedBy: existing.approvedBy,
          approvedAt: existing.approvedAt,
          data: existing.data,
        };
        const bumped: GovernanceReviewArtifact = {
          ...existing,
          version: existing.version + 1,
          status: "Draft",
          editedBy: actor,
          editedAt: now,
          approvedBy: undefined,
          approvedAt: undefined,
          history: [snapshot, ...existing.history],
          data: {
            ...existing.data,
            reviewStatus: "Under re-review",
          },
        };
        set({
          governanceReviews: {
            ...state.governanceReviews,
            [projectId]: bumped,
          },
        });
        return bumped;
      },

      createDeployment: (projectId) => {
        const state = get();
        const existingList = state.deployments[projectId] ?? [];
        const totalDeps = Object.values(state.deployments).reduce(
          (sum, list) => sum + list.length,
          0
        );
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const testStory = state.testStories[projectId];
        const govReview = state.governanceReviews[projectId];
        const mcs = state.modelStories[projectId] ?? [];
        const dcs = state.dataStories[projectId] ?? [];

        const modelStory =
          mcs.find((m) => m.id === testStory?.data.modelStoryId) ?? mcs[0];
        const businessStoryId = modelStory?.data.businessStoryId ?? "";
        const linkedDcs = (modelStory?.data.dataStoryIds ?? [])
          .map((id) => dcs.find((d) => d.id === id))
          .filter((d): d is DataStoryArtifact => Boolean(d));
        const dataVersion =
          linkedDcs.map((d) => `${d.id} v${d.version}`).join(", ") || "—";

        const upstreamLinks = [
          ...(modelStory
            ? [
                {
                  artifactType: "Model Story Case",
                  artifactId: modelStory.id,
                  version: modelStory.version,
                },
              ]
            : []),
          ...(testStory
            ? [
                {
                  artifactType: "Test Story Case",
                  artifactId: testStory.id,
                  version: testStory.version,
                },
              ]
            : []),
          ...(govReview
            ? [
                {
                  artifactType: "Governance Review",
                  artifactId: govReview.id,
                  version: govReview.version,
                },
              ]
            : []),
        ];

        const created: DeploymentArtifact = {
          id: `DEP-${String(totalDeps + 1).padStart(3, "0")}`,
          projectId,
          version: 1,
          status: "Draft",
          createdBy: actor,
          createdAt: now,
          editedBy: actor,
          editedAt: now,
          upstreamLinks,
          history: [],
          data: createDefaultDeploymentData({
            modelStoryId: modelStory?.id ?? "",
            businessStoryId,
            dataVersion,
            deployedBy: state.activeRole,
          }),
        };
        set({
          deployments: {
            ...state.deployments,
            [projectId]: [...existingList, created],
          },
        });
        return created;
      },

      saveDeployment: (projectId, deploymentId, data, nextStatus) => {
        const state = get();
        const list = state.deployments[projectId] ?? [];
        const existing = list.find((d) => d.id === deploymentId);
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);

        let updated: DeploymentArtifact;
        if (existing.status === "Approved") {
          const snapshot = {
            version: existing.version,
            status: existing.status,
            savedBy: existing.editedBy,
            savedAt: existing.editedAt,
            approvedBy: existing.approvedBy,
            approvedAt: existing.approvedAt,
            data: existing.data,
          };
          updated = {
            ...existing,
            version: existing.version + 1,
            status: nextStatus ?? "Draft",
            editedBy: actor,
            editedAt: now,
            approvedBy: undefined,
            approvedAt: undefined,
            history: [snapshot, ...existing.history],
            data,
          };
        } else {
          updated = {
            ...existing,
            status: nextStatus ?? existing.status,
            editedBy: actor,
            editedAt: now,
            data,
          };
        }

        set({
          deployments: {
            ...state.deployments,
            [projectId]: list.map((d) => (d.id === deploymentId ? updated : d)),
          },
        });
        return updated;
      },

      createNewDeploymentVersion: (projectId, deploymentId) => {
        const state = get();
        const list = state.deployments[projectId] ?? [];
        const existing = list.find((d) => d.id === deploymentId);
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const snapshot = {
          version: existing.version,
          status: existing.status,
          savedBy: existing.editedBy,
          savedAt: existing.editedAt,
          approvedBy: existing.approvedBy,
          approvedAt: existing.approvedAt,
          data: existing.data,
        };
        const bumped: DeploymentArtifact = {
          ...existing,
          version: existing.version + 1,
          status: "Draft",
          editedBy: actor,
          editedAt: now,
          approvedBy: undefined,
          approvedAt: undefined,
          history: [snapshot, ...existing.history],
        };
        set({
          deployments: {
            ...state.deployments,
            [projectId]: list.map((d) => (d.id === deploymentId ? bumped : d)),
          },
        });
        return bumped;
      },

      updateDeploymentStatus: (projectId, deploymentId, status) => {
        const state = get();
        const list = state.deployments[projectId] ?? [];
        const existing = list.find((d) => d.id === deploymentId);
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const updated: DeploymentArtifact = {
          ...existing,
          status,
          editedBy: actor,
          editedAt: now,
          approvedBy: status === "Approved" ? actor : existing.approvedBy,
          approvedAt: status === "Approved" ? now : existing.approvedAt,
        };
        set({
          deployments: {
            ...state.deployments,
            [projectId]: list.map((d) => (d.id === deploymentId ? updated : d)),
          },
        });
        return updated;
      },

      saveMonitoring: (projectId, data, nextStatus) => {
        const state = get();
        const existing = state.monitorings[projectId];
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const deps = state.deployments[projectId] ?? [];
        const dep = deps.find((d) => d.id === data.deploymentId);
        const upstreamLinks = dep
          ? [
              {
                artifactType: "Deployment",
                artifactId: dep.id,
                version: dep.version,
              },
            ]
          : [];

        if (!existing) {
          const nextNum = Object.keys(state.monitorings).length + 1;
          const created: MonitoringArtifact = {
            id: `MON-${String(nextNum).padStart(3, "0")}`,
            projectId,
            version: 1,
            status: nextStatus ?? "Submitted",
            createdBy: actor,
            createdAt: now,
            editedBy: actor,
            editedAt: now,
            upstreamLinks,
            history: [],
            data,
          };
          set({
            monitorings: { ...state.monitorings, [projectId]: created },
          });
          return created;
        }

        const updated: MonitoringArtifact = {
          ...existing,
          status: nextStatus ?? existing.status,
          editedBy: actor,
          editedAt: now,
          upstreamLinks,
          data,
        };
        set({
          monitorings: { ...state.monitorings, [projectId]: updated },
        });
        return updated;
      },

      createNewMonitoringVersion: (projectId) => {
        const state = get();
        const existing = state.monitorings[projectId];
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const snapshot = {
          version: existing.version,
          status: existing.status,
          savedBy: existing.editedBy,
          savedAt: existing.editedAt,
          approvedBy: existing.approvedBy,
          approvedAt: existing.approvedAt,
          data: existing.data,
        };
        const bumped: MonitoringArtifact = {
          ...existing,
          version: existing.version + 1,
          status: "Draft",
          editedBy: actor,
          editedAt: now,
          history: [snapshot, ...existing.history],
        };
        set({
          monitorings: { ...state.monitorings, [projectId]: bumped },
        });
        return bumped;
      },

      sendMonitoringToRetraining: (projectId, { modelStoryId, detectedIssue }) => {
        const state = get();
        const existing = state.retrainings[projectId];
        const mon = state.monitorings[projectId];
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);

        const prefilled = createDefaultRetrainingData({
          modelStoryId,
          detectedIssue,
          reviewedBy: state.activeRole,
          cause: "Model issue",
        });

        const upstreamLinks = [
          ...(mon
            ? [
                {
                  artifactType: "Monitoring",
                  artifactId: mon.id,
                  version: mon.version,
                },
              ]
            : []),
          ...(modelStoryId
            ? [{ artifactType: "Model Story Case", artifactId: modelStoryId }]
            : []),
        ];

        if (!existing) {
          const nextNum = Object.keys(state.retrainings).length + 1;
          const created: RetrainingArtifact = {
            id: `RET-${String(nextNum).padStart(3, "0")}`,
            projectId,
            version: 1,
            status: "Draft",
            createdBy: actor,
            createdAt: now,
            editedBy: actor,
            editedAt: now,
            upstreamLinks,
            history: [],
            data: prefilled,
          };
          set({
            retrainings: { ...state.retrainings, [projectId]: created },
          });
          return created;
        }

        const snapshot = {
          version: existing.version,
          status: existing.status,
          savedBy: existing.editedBy,
          savedAt: existing.editedAt,
          approvedBy: existing.approvedBy,
          approvedAt: existing.approvedAt,
          data: existing.data,
        };
        const bumped: RetrainingArtifact = {
          ...existing,
          version: existing.version + 1,
          status: "Draft",
          editedBy: actor,
          editedAt: now,
          approvedBy: undefined,
          approvedAt: undefined,
          upstreamLinks,
          history: [snapshot, ...existing.history],
          data: prefilled,
        };
        set({
          retrainings: { ...state.retrainings, [projectId]: bumped },
        });
        return bumped;
      },

      saveRetraining: (projectId, data, nextStatus) => {
        const state = get();
        const existing = state.retrainings[projectId];
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const derivedStatus: ArtifactStatus =
          nextStatus ??
          (data.decision === "Approved"
            ? "Approved"
            : data.decision === "Rejected"
              ? "Rejected"
              : "Submitted");

        const normalizedData: RetrainingData = {
          ...data,
          returnsTo: getRetrainingReturnTarget(data.cause).label,
        };

        if (!existing) {
          const nextNum = Object.keys(state.retrainings).length + 1;
          const created: RetrainingArtifact = {
            id: `RET-${String(nextNum).padStart(3, "0")}`,
            projectId,
            version: 1,
            status: derivedStatus,
            createdBy: actor,
            createdAt: now,
            editedBy: actor,
            editedAt: now,
            approvedBy: data.decision === "Approved" ? actor : undefined,
            approvedAt: data.decision === "Approved" ? now : undefined,
            upstreamLinks: data.modelStoryId
              ? [
                  {
                    artifactType: "Model Story Case",
                    artifactId: data.modelStoryId,
                  },
                ]
              : [],
            history: [],
            data: normalizedData,
          };
          set({
            retrainings: { ...state.retrainings, [projectId]: created },
          });
          return created;
        }

        const updated: RetrainingArtifact = {
          ...existing,
          status: derivedStatus,
          editedBy: actor,
          editedAt: now,
          approvedBy:
            data.decision === "Approved" ? actor : existing.approvedBy,
          approvedAt:
            data.decision === "Approved" ? now : existing.approvedAt,
          data: normalizedData,
        };
        set({
          retrainings: { ...state.retrainings, [projectId]: updated },
        });
        return updated;
      },

      createNewRetrainingVersion: (projectId) => {
        const state = get();
        const existing = state.retrainings[projectId];
        if (!existing) return null;
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);
        const snapshot = {
          version: existing.version,
          status: existing.status,
          savedBy: existing.editedBy,
          savedAt: existing.editedAt,
          approvedBy: existing.approvedBy,
          approvedAt: existing.approvedAt,
          data: existing.data,
        };
        const bumped: RetrainingArtifact = {
          ...existing,
          version: existing.version + 1,
          status: "Draft",
          editedBy: actor,
          editedAt: now,
          approvedBy: undefined,
          approvedAt: undefined,
          history: [snapshot, ...existing.history],
          data: { ...existing.data, decision: "Pending", executedAt: undefined },
        };
        set({
          retrainings: { ...state.retrainings, [projectId]: bumped },
        });
        return bumped;
      },

      executeRetraining: (projectId) => {
        const state = get();
        const retraining = state.retrainings[projectId];
        if (!retraining || retraining.data.decision !== "Approved") return null;

        const target = getRetrainingReturnTarget(retraining.data.cause);
        const now = new Date().toISOString();
        const actor = getActorLabel(state.activeRole, state.roleAccounts);

        const bumpArtifact = <T,>(art: ArtifactBase<T>): ArtifactBase<T> => ({
          ...art,
          version: art.version + 1,
          status: "Draft",
          editedBy: actor,
          editedAt: now,
          approvedBy: undefined,
          approvedAt: undefined,
          history: [
            {
              version: art.version,
              status: art.status,
              savedBy: art.editedBy,
              savedAt: art.editedAt,
              approvedBy: art.approvedBy,
              approvedAt: art.approvedAt,
              data: art.data,
            },
            ...art.history,
          ],
        });

        let newVersion = 2;

        // 1. Bump target stage artifact to new version (old version archived read-only)
        const nextBusinessStories = { ...state.businessStories };
        const nextProblemAnalyses = { ...state.problemAnalyses };
        const nextDataStories = { ...state.dataStories };
        const nextModelStories = { ...state.modelStories };
        const nextTestStories = { ...state.testStories };
        const nextGovReviews = { ...state.governanceReviews };
        const nextDeployments = { ...state.deployments };

        if (target.slug === "business-story") {
          const brs = state.businessStories[projectId] ?? [];
          if (brs[0]) {
            const bumped = bumpArtifact(brs[0]);
            newVersion = bumped.version;
            nextBusinessStories[projectId] = [bumped, ...brs.slice(1)];
          }
          if (state.problemAnalyses[projectId]) {
            nextProblemAnalyses[projectId] = bumpArtifact(
              state.problemAnalyses[projectId]
            );
          }
          const dcs = state.dataStories[projectId] ?? [];
          if (dcs.length > 0) {
            nextDataStories[projectId] = dcs.map((d) => bumpArtifact(d));
          }
          const mcs = state.modelStories[projectId] ?? [];
          if (mcs.length > 0) {
            nextModelStories[projectId] = mcs.map((m) => bumpArtifact(m));
          }
        } else if (target.slug === "data-story") {
          const dcs = state.dataStories[projectId] ?? [];
          if (dcs[0]) {
            const bumped = bumpArtifact(dcs[0]);
            newVersion = bumped.version;
            nextDataStories[projectId] = [bumped, ...dcs.slice(1)];
          }
          const mcs = state.modelStories[projectId] ?? [];
          if (mcs.length > 0) {
            nextModelStories[projectId] = mcs.map((m) => bumpArtifact(m));
          }
        } else {
          // model-story
          const mcs = state.modelStories[projectId] ?? [];
          const idx = mcs.findIndex(
            (m) => m.id === retraining.data.modelStoryId
          );
          const targetIdx = idx >= 0 ? idx : 0;
          if (mcs[targetIdx]) {
            const bumped = bumpArtifact(mcs[targetIdx]);
            newVersion = bumped.version;
            nextModelStories[projectId] = mcs.map((m, i) =>
              i === targetIdx ? bumped : m
            );
          }
        }

        // Reset downstream Testing, Governance Review, and Deployment for re-approval [ASSUMED]
        if (state.testStories[projectId]) {
          nextTestStories[projectId] = bumpArtifact(
            state.testStories[projectId]
          );
        }
        if (state.governanceReviews[projectId]) {
          const bumpedGr = bumpArtifact(state.governanceReviews[projectId]);
          nextGovReviews[projectId] = {
            ...bumpedGr,
            data: { ...bumpedGr.data, reviewStatus: "Under re-review" },
          };
        }
        const deps = state.deployments[projectId] ?? [];
        if (deps.length > 0) {
          nextDeployments[projectId] = deps.map((d) => bumpArtifact(d));
        }

        set({
          businessStories: nextBusinessStories,
          problemAnalyses: nextProblemAnalyses,
          dataStories: nextDataStories,
          modelStories: nextModelStories,
          testStories: nextTestStories,
          governanceReviews: nextGovReviews,
          deployments: nextDeployments,
          retrainings: {
            ...state.retrainings,
            [projectId]: {
              ...retraining,
              editedBy: actor,
              editedAt: now,
              data: { ...retraining.data, executedAt: now },
            },
          },
        });

        return {
          slug: target.slug,
          targetLabel: target.label,
          newVersion,
        };
      },

      resetDemoData: () => {
        set({
          activeRole: "Admin",
          showReviewNotes: true,
          roleAccounts: SEED_ROLE_ACCOUNTS,
          accessRights: createDefaultAccessRights(),
          projects: SEED_PROJECTS,
          feasibilities: SEED_FEASIBILITIES,
          businessStories: SEED_BUSINESS_STORIES,
          governanceSetups: SEED_GOVERNANCE_SETUPS,
          problemAnalyses: SEED_PROBLEM_ANALYSES,
          dataStories: SEED_DATA_STORIES,
          modelStories: SEED_MODEL_STORIES,
          testStories: SEED_TEST_STORIES,
          governanceReviews: SEED_GOVERNANCE_REVIEWS,
          deployments: SEED_DEPLOYMENTS,
          monitorings: SEED_MONITORINGS,
          retrainings: SEED_RETRAININGS,
        });
      },
    }),
    {
      name: "modelgate-store-v2",
    }
  )
);

