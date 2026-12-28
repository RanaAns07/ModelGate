import type {
  AccessRightAction,
  AccessRightModuleKey,
  ArtifactStatus,
  AuditTrailOption,
  AvailableHardware,
  BusinessNonFunctionalOption,
  CarbonComputeTarget,
  CarbonHardware,
  ComputeAvailabilityStatus,
  ComputeHours,
  ComputeUnits,
  DataStoryCorpus,
  DataStoryType,
  DatasetSizeUnit,
  DeploymentEnvironment,
  DeploymentIntegration,
  DeploymentMethod,
  DeploymentRoleOption,
  DriftSeverity,
  DriftStatus,
  EthicalConstraintOption,
  ExperimentationMode,
  FeasibilityTeamRole,
  GovernanceCategoryKey,
  GovernanceReviewStatus,
  InferenceHardware,
  InferenceMode,
  InputOutputOption,
  LabelingStatus,
  MlVariantOption,
  ModelsDeployedAs,
  MonitoringPeriod,
  PrivacyClearance,
  ProjectNonFunctionalOption,
  RetrainingCause,
  RetrainingDecision,
  RetrainingOrigin,
  RetrainingSource,
  RetrainingTriggerType,
  SourceAccessibility,
  SustainabilityInputMode,
  SystemRole,
  TestDeploymentContext,
  TestEnvironment,
  TrainedModelSourceMode,
  TrainingHardware,
  YesNoOption,
} from "@/lib/constants";

// Common metadata for every governance artifact (SPEC.md: "Every artifact")
export interface UpstreamLink {
  artifactType: string;
  artifactId: string;
  version?: number;
}

export interface ArtifactVersionSnapshot<TData> {
  version: number;
  status: ArtifactStatus;
  savedBy: string;
  savedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  data: TData;
}

export interface ArtifactBase<TData> {
  id: string;
  projectId: string;
  version: number;
  status: ArtifactStatus;
  createdBy: string;
  createdAt: string;
  editedBy: string;
  editedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  upstreamLinks: UpstreamLink[];
  history: ArtifactVersionSnapshot<TData>[];
  data: TData;
}

// Roles & Access Rights
export interface RoleAccount {
  id: string;
  name: string;
  role: SystemRole;
  email: string;
  username: string;
  password: string; // Mock-only UI field per SPEC.md
  createdAt: string;
}

export type ModuleRights = Record<AccessRightAction, boolean>;
export type RoleModuleMatrix = Record<AccessRightModuleKey, ModuleRights>;
export type AccessRightsMatrix = Record<SystemRole, RoleModuleMatrix>;

// 1. ML Project
export interface MLProject {
  id: string;
  title: string;
  primaryClientOwner: string;
  projectManager: string;
  createdBy: string;
  createdAt: string;
  editedBy: string;
  editedAt: string;
}

// 2. Feasibility Assessment
export interface FeasibilityDataSection {
  requiredRows: number;
  requiredFeatures: number;
  availableRows: number;
  availableFeatures: number;
  datasetSizeValue: number;
  datasetSizeUnit: DatasetSizeUnit;
  labelingStatus: LabelingStatus;
  qualityScore: number; // 0-100 %
  sourceAccessibility: SourceAccessibility;
  labelingEffortHrs: number;
  annotatorCount: number;
  privacyClearance: PrivacyClearance;
}

export interface FeasibilityTimelineSection {
  requiredHrs: number;
  availableHrs: number;
}

export interface FeasibilityComputeSection {
  trainingHardware: TrainingHardware;
  trainingUnits: ComputeUnits;
  trainingHours: ComputeHours;
  inferenceHardware: InferenceHardware;
  inferenceMode: InferenceMode;
  availableHardware: AvailableHardware;
  availableUnits: ComputeUnits;
  availableHours: ComputeHours;
  availabilityStatus: ComputeAvailabilityStatus;
}

export interface FeasibilityTeamSection {
  requiredRoles: FeasibilityTeamRole[];
  availableRoles: FeasibilityTeamRole[];
}

export interface FeasibilityBudgetSection {
  allocatedBudget: number;
  estimatedTotalCost: number;
}

export interface FeasibilityAssessmentData {
  isWorthStarting: YesNoOption;
  isMlApplicable: YesNoOption;
  reportMode: "upload" | "auto-generate";
  uploadedReportFileName: string;
  data: FeasibilityDataSection;
  timeline: FeasibilityTimelineSection;
  compute: FeasibilityComputeSection;
  team: FeasibilityTeamSection;
  budget: FeasibilityBudgetSection;
}

export type FeasibilityArtifact = ArtifactBase<FeasibilityAssessmentData>;

// 3. Business Story Case (IDs BR-001, BR-002...)
export interface BusinessFunctionalRequirement {
  id: string; // BFR1, BFR2...
  description: string;
}

export interface BusinessNonFunctionalItem {
  name: BusinessNonFunctionalOption;
  enabled: boolean;
  target: string;
  otherLabel?: string;
}

export interface BusinessStoryData {
  projectNonFunctional: ProjectNonFunctionalOption[];
  projectNonFunctionalOther: string;
  functionalRequirements: BusinessFunctionalRequirement[];
  businessNonFunctional: BusinessNonFunctionalItem[];
  ethicalConstraints: EthicalConstraintOption[];
  ethicalConstraintsOther: string;
}
export type BusinessStoryArtifact = ArtifactBase<BusinessStoryData>;

// 4. Governance & Compliance Setup
export interface GovernanceSetupData {
  selectedCategories: GovernanceCategoryKey[];
  dataEthics: {
    consentBasis: string;
    sourcedLegallyEthically: string;
    vulnerablePopulation: string;
  };
  transparency: {
    disclosureMethod: string;
    userAwarenessLevel: string;
    explanation: string;
  };
  humanOversight: {
    level: string;
    override: string;
    escalation: string;
  };
  accountability: {
    signOff: string;
    ownershipRecord: string;
  };
  responsibleAiPolicy: {
    policyReference: string;
    prohibitedUseCheck: string;
    reviewCadence: string;
  };
  regulatoryCompliance: {
    frameworks: string[];
    otherLaw: string;
  };
  thirdPartySharing: {
    sharingBasis: string;
    thirdPartyType: string;
    crossBorderTransfer: string;
  };
}
export type GovernanceSetupArtifact = ArtifactBase<GovernanceSetupData>;

// 5. Problem Analysis
export interface CarbonEstimateData {
  computeTarget: CarbonComputeTarget;
  hardware: CarbonHardware;
  units: number;
  powerPerUnitKw: number;
  runtimeHrs: number;
  pue: number;
  gridIntensity: number;
}

export interface ProblemAnalysisData {
  businessStoryId: string;
  inputOutput: InputOutputOption;
  inputOutputOther: string;
  mlVariant: MlVariantOption;
  learningType: string;
  problemType: string;
  algorithms: string[];
  carbonEstimate: CarbonEstimateData;
}
export type ProblemAnalysisArtifact = ArtifactBase<ProblemAnalysisData>;

// 6. Data Story Case (IDs DC1, DC2...)
export interface DataStoryData {
  businessStoryIds: string[];
  datasetSourceMode: "url" | "upload";
  datasetUrl: string;
  datasetFileName: string;
  collectionSource: string;
  dataType: DataStoryType;
  corpus: DataStoryCorpus;
  instances: number;
  features: number;
  splitTrain: number;
  splitTest: number;
  splitVal: number;
}
export type DataStoryArtifact = ArtifactBase<DataStoryData>;

// 7. Model Story Case (IDs MC1, MC2...)
export interface ModelStoryData {
  businessStoryId: string;
  dataStoryIds: string[];
  experimentationMode: ExperimentationMode;
  algorithms: string[];
  hyperparameters: { key: string; value: string }[];
  trainedModelMode: TrainedModelSourceMode;
  trainedModelFileName: string;
  trainedModelUrl: string;
  trainedModelReference: string;
  trainingStart: string;
  trainingEnd: string;
  sustainabilityMode: SustainabilityInputMode;
  codeCarbonFileName: string;
  durationHrs: number;
  energyKwh: number;
  co2eKg: number;
}
export type ModelStoryArtifact = ArtifactBase<ModelStoryData>;

// 8. Test Story Case
export interface TestScorecardCriterion {
  id: string;
  label: string;
  required: boolean;
  operator: ">=" | "<=";
  limit: number;
  measured: number;
  unit: string;
}

export interface TestStoryData {
  modelStoryId: string;
  dataStoryIds: string[];
  environment: TestEnvironment;
  deploymentContext: TestDeploymentContext;
  problemType: "Classification" | "Regression";
  // Classification-specific
  classBalance: string;
  classificationCostlierError: string;
  classificationPrimaryMetric: string;
  classificationRobustnessTests: string[];
  fairnessFactor: string;
  // Regression-specific
  regressionCostlierError: string;
  targetOutliers: string;
  regressionPrimaryMetric: string;
  regressionRobustnessTests: string[];
  explainabilityMethod: string;
  // Scorecard
  criteria: TestScorecardCriterion[];
  overallResult: "Pass" | "Fail";
}
export type TestStoryArtifact = ArtifactBase<TestStoryData>;

// 9. Governance Review
export interface GovernanceReviewData {
  reviewStatus: GovernanceReviewStatus;
  auditTrail: AuditTrailOption;
  reviewedBy: string;
}
export type GovernanceReviewArtifact = ArtifactBase<GovernanceReviewData>;

// 10. Deployment
export interface DeploymentData {
  modelStoryId: string;
  businessStoryId: string;
  dataVersion: string;
  role: DeploymentRoleOption;
  environment: DeploymentEnvironment;
  method: DeploymentMethod;
  deployedBy: SystemRole;
  modelsDeployedAs: ModelsDeployedAs;
  integration: DeploymentIntegration;
}
export type DeploymentArtifact = ArtifactBase<DeploymentData>;

// 11. Monitoring
export interface MonitoringMetricRow {
  id: string;
  parameter: string;
  threshold: string;
  current: string;
  status: "Pass" | "Fail";
}

export interface MonitoringData {
  deploymentId: string;
  period: MonitoringPeriod;
  customPeriod: string;
  metrics: MonitoringMetricRow[];
  dataDrift: {
    status: DriftStatus;
    severity: DriftSeverity;
  };
  conceptDrift: {
    status: DriftStatus;
    severity: DriftSeverity;
  };
  issuesFound: number;
}
export type MonitoringArtifact = ArtifactBase<MonitoringData>;

// 12. Retraining
export type RetrainingReturnStage =
  | "Business Story"
  | "Data Story"
  | "Model Story";

export interface RetrainingData {
  modelStoryId: string;
  origin: RetrainingOrigin;
  source: RetrainingSource;
  detectedIssue: string;
  triggerType: RetrainingTriggerType;
  reviewedBy: SystemRole;
  cause: RetrainingCause;
  returnsTo: RetrainingReturnStage;
  estimatedCost: number;
  estimatedEnergyKwh: number;
  decision: RetrainingDecision;
  executedAt?: string;
}
export type RetrainingArtifact = ArtifactBase<RetrainingData>;

export interface StageGateState {
  unlocked: boolean;
  completed: boolean;
  blockedByFeasibility: boolean;
  reason?: string;
}

