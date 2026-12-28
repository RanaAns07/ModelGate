// Single source of truth for all dropdown options and enum lists from SPEC.md

export const SYSTEM_ROLES = [
  "Project Manager",
  "Business Analyst",
  "Data Engineer",
  "Data Scientist",
  "ML Solution Architect",
  "Quality Compliance Officer",
  "ML Engineer",
  "Admin",
] as const;

export type SystemRole = (typeof SYSTEM_ROLES)[number];

export const ACCESS_RIGHT_ACTIONS = [
  "create",
  "view",
  "edit",
  "approve",
] as const;

export type AccessRightAction = (typeof ACCESS_RIGHT_ACTIONS)[number];

export const ACCESS_RIGHT_MODULES = [
  { key: "feasibility", label: "Feasibility Assessment" },
  { key: "governance_setup", label: "Governance & Compliance Setup" },
  { key: "business_story", label: "Business Story Case" },
  { key: "problem_analysis", label: "Problem Analysis" },
  { key: "data_story", label: "Data Story Case" },
  { key: "model_story", label: "Model Story Case" },
  { key: "test_story", label: "Test Story Case" },
  { key: "governance_review", label: "Governance Review" },
  { key: "deployment", label: "Deployment" },
  { key: "monitoring", label: "Monitoring" },
  { key: "retraining", label: "Retraining" },
] as const;

export type AccessRightModuleKey = (typeof ACCESS_RIGHT_MODULES)[number]["key"];

export const ARTIFACT_STATUSES = [
  "Draft",
  "Submitted",
  "Approved",
  "Rejected",
] as const;

export type ArtifactStatus = (typeof ARTIFACT_STATUSES)[number];

export const YES_NO_OPTIONS = ["Yes", "No"] as const;
export type YesNoOption = (typeof YES_NO_OPTIONS)[number];

// Section 2: Feasibility Assessment options
export const DATASET_SIZE_UNITS = ["MB", "GB", "TB"] as const;
export type DatasetSizeUnit = (typeof DATASET_SIZE_UNITS)[number];

export const LABELING_STATUSES = [
  "Labeled",
  "Partly labeled",
  "Unlabeled",
] as const;
export type LabelingStatus = (typeof LABELING_STATUSES)[number];

export const SOURCE_ACCESSIBILITY_OPTIONS = [
  "Internal DB",
  "Third-party API",
  "Manual collection",
] as const;
export type SourceAccessibility = (typeof SOURCE_ACCESSIBILITY_OPTIONS)[number];

export const PRIVACY_CLEARANCE_OPTIONS = [
  "Cleared",
  "Pending",
  "Legal review",
] as const;
export type PrivacyClearance = (typeof PRIVACY_CLEARANCE_OPTIONS)[number];

export const TRAINING_HARDWARE_OPTIONS = [
  "A100",
  "V100",
  "T4",
  "CPU cluster",
  "TPU",
] as const;
export type TrainingHardware = (typeof TRAINING_HARDWARE_OPTIONS)[number];

export const AVAILABLE_HARDWARE_OPTIONS = [
  "None",
  ...TRAINING_HARDWARE_OPTIONS,
] as const;
export type AvailableHardware = (typeof AVAILABLE_HARDWARE_OPTIONS)[number];

export const COMPUTE_UNITS_OPTIONS = ["1", "2", "4", "8+"] as const;
export type ComputeUnits = (typeof COMPUTE_UNITS_OPTIONS)[number];

export const COMPUTE_HOURS_OPTIONS = [
  "<10",
  "10–50",
  "50–100",
  "100+",
] as const;
export type ComputeHours = (typeof COMPUTE_HOURS_OPTIONS)[number];

export const INFERENCE_HARDWARE_OPTIONS = [
  "A100",
  "V100",
  "T4",
  "CPU only",
] as const;
export type InferenceHardware = (typeof INFERENCE_HARDWARE_OPTIONS)[number];

export const INFERENCE_MODE_OPTIONS = [
  "Always on",
  "On-demand",
  "Batch scheduled",
] as const;
export type InferenceMode = (typeof INFERENCE_MODE_OPTIONS)[number];

export const COMPUTE_AVAILABILITY_STATUS_OPTIONS = [
  "In-house owned",
  "Cloud quote approved",
  "Cloud quote pending",
] as const;
export type ComputeAvailabilityStatus =
  (typeof COMPUTE_AVAILABILITY_STATUS_OPTIONS)[number];

export const FEASIBILITY_TEAM_ROLES = [
  "Manager",
  "Business Analyst",
  "ML Engineer",
  "Data Scientist",
  "Data Engineer",
  "ML Solution Architect",
  "QA",
] as const;
export type FeasibilityTeamRole = (typeof FEASIBILITY_TEAM_ROLES)[number];

// Section 3: Business Story Case options
export const PROJECT_NON_FUNCTIONAL_OPTIONS = [
  "Security (data encryption)",
  "Data Governance",
  "Compliance (governance linked)",
  "Availability",
  "Cost ceiling",
  "Other",
] as const;
export type ProjectNonFunctionalOption =
  (typeof PROJECT_NON_FUNCTIONAL_OPTIONS)[number];

export const BUSINESS_NON_FUNCTIONAL_OPTIONS = [
  "Latency",
  "Accuracy/Performance",
  "Fairness",
  "Explainability",
  "Drift sensitivity",
  "Hallucination/Factuality (foundation models only)",
  "Other",
] as const;
export type BusinessNonFunctionalOption =
  (typeof BUSINESS_NON_FUNCTIONAL_OPTIONS)[number];

export const ETHICAL_CONSTRAINTS_OPTIONS = [
  "No use of protected attributes (race, religion…)",
  "Must allow human override on adverse decisions",
  "Data use limited to this BR's stated purpose",
  "No use on vulnerable/financially distressed users",
  "Requires explicit user consent for data use",
  "Other",
] as const;
export type EthicalConstraintOption =
  (typeof ETHICAL_CONSTRAINTS_OPTIONS)[number];

// Section 4: Governance & Compliance Setup options
export const GOVERNANCE_CATEGORIES = [
  { key: "data_ethics", label: "Data Ethics" },
  { key: "transparency", label: "Transparency" },
  { key: "human_oversight", label: "Human Oversight" },
  { key: "accountability", label: "Accountability" },
  { key: "responsible_ai_policy", label: "Responsible AI Policy" },
  { key: "regulatory_compliance", label: "Regulatory Compliance" },
  { key: "third_party_sharing", label: "Third-Party Data Sharing" },
] as const;
export type GovernanceCategoryKey =
  (typeof GOVERNANCE_CATEGORIES)[number]["key"];

export const CONSENT_BASIS_OPTIONS = [
  "Explicit consent obtained",
  "Legitimate interest",
  "Public data",
  "Contractual necessity",
] as const;

export const DATA_SOURCED_ETHICALLY_OPTIONS = [
  "Yes, verified",
  "Yes, self-declared",
  "Under review",
] as const;

export const VULNERABLE_POPULATION_OPTIONS = [
  "No",
  "Yes, children",
  "Yes, patients or health data",
  "Yes, other population",
] as const;

export const DISCLOSURE_METHOD_OPTIONS = [
  "In-app notice to end user",
  "In Terms of Service",
  "Not disclosed to end user",
  "Regulatory filing only",
] as const;

export const USER_AWARENESS_LEVEL_OPTIONS = [
  "Must know AI is involved",
  "Must know AI and how it works",
  "No disclosure required",
] as const;

export const EXPLANATION_OPTIONS = [
  "Yes, on request",
  "Yes, proactively",
  "No",
] as const;

export const HUMAN_OVERSIGHT_LEVEL_OPTIONS = [
  "Full autonomy (no human review)",
  "Human in the loop for high-impact decisions",
  "Human review of every decision",
] as const;

export const HUMAN_OVERRIDE_OPTIONS = [
  "Human can override",
  "Model decision is final",
] as const;

export const ESCALATION_OPTIONS = [
  "Low-confidence predictions",
  "All high-impact decisions",
  "None defined",
] as const;

export const SIGN_OFF_OPTIONS = [
  "Single approval",
  "Dual approval (PM + QA)",
  "Committee review",
] as const;

export const OWNERSHIP_RECORD_OPTIONS = [
  "Yes, named owner per deployment",
  "No, team lead",
] as const;

export const POLICY_REFERENCE_OPTIONS = [
  "Organization-wide Responsible AI charter",
  "Industry code (IEEE, ACM)",
  "No formal policy, ad hoc review",
] as const;

export const PROHIBITED_USE_CHECK_OPTIONS = [
  "No prohibited use confirmed",
  "Under review",
] as const;

export const REVIEW_CADENCE_OPTIONS = [
  "Quarterly",
  "Annually",
  "Per major model version",
] as const;

export const REGULATORY_COMPLIANCE_OPTIONS = [
  "EU AI Act",
  "GDPR",
  "HIPAA",
  "PCI-DSS",
  "PDPA (Pakistan, Singapore)",
  "ISO/IEC 27001",
  "ISO/IEC 42001",
  "NIST AI RMF",
  "SOC 2",
  "Other data protection law",
] as const;

export const SHARING_BASIS_OPTIONS = [
  "Yes, unrestricted",
  "Yes, with data processing agreement",
  "Yes, anonymized data only",
  "No sharing",
] as const;

export const THIRD_PARTY_TYPE_OPTIONS = [
  "Cloud/infra vendor",
  "Analytics/monitoring vendor",
  "Business partner",
  "Not applicable",
] as const;

export const CROSS_BORDER_TRANSFER_OPTIONS = [
  "Yes, within same regulatory region",
  "Yes, across regions (SCCs required)",
  "No",
] as const;

// Section 5: Problem Analysis options
export const INPUT_OUTPUT_OPTIONS = [
  "Text→Text",
  "Text→Image",
  "Text→Audio",
  "Text→Video",
  "Image→Text",
  "Other",
] as const;
export type InputOutputOption = (typeof INPUT_OUTPUT_OPTIONS)[number];

export const ML_VARIANT_OPTIONS = [
  "Classical ML/RL",
  "Neural networks",
  "Foundation model",
] as const;
export type MlVariantOption = (typeof ML_VARIANT_OPTIONS)[number];

export const LEARNING_TYPES_BY_VARIANT: Record<
  MlVariantOption,
  readonly string[]
> = {
  "Classical ML/RL": ["Supervised", "Unsupervised", "Reinforcement"],
  "Neural networks": [], // [ASK]
  "Foundation model": [], // [ASK]
};

export const PROBLEM_TYPES_BY_LEARNING_TYPE: Record<string, readonly string[]> =
  {
    Supervised: ["Classification", "Regression"],
    Unsupervised: ["Clustering", "Dimensionality reduction"],
    Reinforcement: ["Model-free", "Model-based"],
  };

export const ALGORITHMS_BY_PROBLEM_TYPE: Record<string, readonly string[]> = {
  Classification: ["Logistic Regression", "SVM", "Naive Bayes", "KNN"],
  Regression: [
    "Linear Regression",
    "Ridge",
    "Random Forest Regressor",
    "SVR",
  ],
  Clustering: [], // [ASK]
  "Dimensionality reduction": ["PCA", "Wrapper"],
  "Model-free": [], // [ASK]
  "Model-based": [], // [ASK]
};

export const CARBON_COMPUTE_TARGET_OPTIONS = [
  "Cloud GPU",
  "On-premises",
  "Edge device",
  "TPU",
  "Hybrid (cloud + edge)",
] as const;
export type CarbonComputeTarget =
  (typeof CARBON_COMPUTE_TARGET_OPTIONS)[number];

export const CARBON_HARDWARE_OPTIONS = ["A100", "V100", "T4", "TPU"] as const;
export type CarbonHardware = (typeof CARBON_HARDWARE_OPTIONS)[number];

export const GRID_INTENSITY_OPTIONS = [
  { label: "Mixed (0.35 kg CO2e/kWh)", value: 0.35 },
  { label: "Hydro-nuclear (0.10 kg CO2e/kWh)", value: 0.1 },
  { label: "Coal-heavy (0.65 kg CO2e/kWh)", value: 0.65 },
] as const;

// Section 6: Data Story Case options
export const DATA_STORY_TYPES = ["Text", "Image", "Audio", "Video"] as const;
export type DataStoryType = (typeof DATA_STORY_TYPES)[number];

export const DATA_STORY_CORPUS_OPTIONS = [
  "Monolingual",
  "Multilingual",
  "Cross-lingual",
] as const;
export type DataStoryCorpus = (typeof DATA_STORY_CORPUS_OPTIONS)[number];

// Section 7: Model Story Case options
export const EXPERIMENTATION_MODES = ["Parallel", "Serial"] as const;
export type ExperimentationMode = (typeof EXPERIMENTATION_MODES)[number];

export const TRAINED_MODEL_SOURCE_MODES = ["file", "url", "reference"] as const;
export type TrainedModelSourceMode = (typeof TRAINED_MODEL_SOURCE_MODES)[number];

export const SUSTAINABILITY_INPUT_MODES = ["codecarbon", "manual"] as const;
export type SustainabilityInputMode = (typeof SUSTAINABILITY_INPUT_MODES)[number];

// Section 8: Test Story Case options
export const TEST_ENVIRONMENTS = ["Alpha", "Beta", "Real world"] as const;
export type TestEnvironment = (typeof TEST_ENVIRONMENTS)[number];

export const TEST_DEPLOYMENT_CONTEXTS = [
  "Real-time decisions",
  "Batch scoring",
  "Human reviews output",
] as const;
export type TestDeploymentContext = (typeof TEST_DEPLOYMENT_CONTEXTS)[number];

export const CLASSIFICATION_CLASS_BALANCES = [
  "Balanced",
  "Moderately imbalanced",
  "Highly imbalanced",
] as const;

export const CLASSIFICATION_COSTLIER_ERRORS = [
  "Missed positive",
  "False alarm",
  "Both equal",
] as const;

export const CLASSIFICATION_PRIMARY_METRICS = [
  "Recall",
  "Accuracy",
  "Precision",
  "F1",
  "ROC-AUC",
  "PR-AUC",
] as const;

export const CLASSIFICATION_ROBUSTNESS_TESTS = [
  "Noise/input perturbation",
  "Distribution shift",
  "Adversarial examples",
  "Edge case set",
] as const;

export const REGRESSION_COSTLIER_ERRORS = [
  "Large errors",
  "All errors equal",
  "Over-prediction",
  "Under-prediction",
] as const;

export const REGRESSION_OUTLIERS = ["Few", "Some", "Many"] as const;

export const REGRESSION_PRIMARY_METRICS = [
  "MAE",
  "RMSE",
  "MAPE",
  "R²",
] as const;

export const REGRESSION_ROBUSTNESS_TESTS = [
  "Noise/input perturbation",
  "Distribution shift",
  "Edge case set",
] as const;

// Section 9: Governance Review options
export const GOVERNANCE_REVIEW_STATUSES = [
  "Pending",
  "Approved",
  "Flagged",
  "Rejected",
  "Under re-review",
] as const;
export type GovernanceReviewStatus =
  (typeof GOVERNANCE_REVIEW_STATUSES)[number];

export const AUDIT_TRAIL_OPTIONS = [
  "Complete",
  "Incomplete",
  "Not applicable",
] as const;
export type AuditTrailOption = (typeof AUDIT_TRAIL_OPTIONS)[number];

// Section 10: Deployment options
export const DEPLOYMENT_ROLES = [
  "Champion/Challenger",
  "Canary/Shadow",
] as const;
export type DeploymentRoleOption = (typeof DEPLOYMENT_ROLES)[number];

export const DEPLOYMENT_ENVIRONMENTS = ["Staging", "Production"] as const;
export type DeploymentEnvironment = (typeof DEPLOYMENT_ENVIRONMENTS)[number];

export const DEPLOYMENT_METHODS = ["Real-time API", "Batch job"] as const;
export type DeploymentMethod = (typeof DEPLOYMENT_METHODS)[number];

export const MODELS_DEPLOYED_AS_OPTIONS = [
  "Single",
  "Ensemble",
  "Champion-Challenger",
] as const;
export type ModelsDeployedAs = (typeof MODELS_DEPLOYED_AS_OPTIONS)[number];

export const DEPLOYMENT_INTEGRATION_OPTIONS = [
  "Standalone",
  "Integrated",
] as const;
export type DeploymentIntegration =
  (typeof DEPLOYMENT_INTEGRATION_OPTIONS)[number];

// Section 11: Monitoring options
export const MONITORING_PERIOD_OPTIONS = [
  "24 hours",
  "7 days",
  "30 days",
  "Custom",
] as const;
export type MonitoringPeriod = (typeof MONITORING_PERIOD_OPTIONS)[number];

export const DRIFT_SEVERITY_OPTIONS = ["None", "Low", "Medium", "High"] as const;
export type DriftSeverity = (typeof DRIFT_SEVERITY_OPTIONS)[number];

export const DRIFT_STATUS_OPTIONS = ["Not detected", "Detected"] as const;
export type DriftStatus = (typeof DRIFT_STATUS_OPTIONS)[number];

// Section 12: Retraining options
export const RETRAINING_ORIGINS = [
  "Pre-deployment",
  "Post-deployment",
] as const;
export type RetrainingOrigin = (typeof RETRAINING_ORIGINS)[number];

export const RETRAINING_SOURCES = ["Testing", "Monitoring"] as const;
export type RetrainingSource = (typeof RETRAINING_SOURCES)[number];

export const RETRAINING_TRIGGER_TYPES = [
  "Manual review",
  "Annual review",
  "Failed test case",
] as const;
export type RetrainingTriggerType = (typeof RETRAINING_TRIGGER_TYPES)[number];

export const RETRAINING_CAUSES = [
  "Data issue",
  "Requirement issue",
  "Model issue",
] as const;
export type RetrainingCause = (typeof RETRAINING_CAUSES)[number];

export const RETRAINING_DECISIONS = ["Approved", "Pending", "Rejected"] as const;
export type RetrainingDecision = (typeof RETRAINING_DECISIONS)[number];

// Project lifecycle stages in SPEC.md Flow order
export const PROJECT_STAGES = [
  { key: "project", label: "Add Project", slug: "overview", moduleKey: null },
  {
    key: "feasibility",
    label: "Feasibility",
    slug: "feasibility",
    moduleKey: "feasibility" as AccessRightModuleKey,
  },
  {
    key: "business_story",
    label: "Business Story Case",
    slug: "business-story",
    moduleKey: "business_story" as AccessRightModuleKey,
    parallelGroup: "stage-3",
  },
  {
    key: "governance_setup",
    label: "Governance Setup",
    slug: "governance-setup",
    moduleKey: "governance_setup" as AccessRightModuleKey,
    parallelGroup: "stage-3",
  },
  {
    key: "problem_analysis",
    label: "Problem Analysis",
    slug: "problem-analysis",
    moduleKey: "problem_analysis" as AccessRightModuleKey,
  },
  {
    key: "data_story",
    label: "Data Story Case",
    slug: "data-story",
    moduleKey: "data_story" as AccessRightModuleKey,
  },
  {
    key: "model_story",
    label: "Model Story Case",
    slug: "model-story",
    moduleKey: "model_story" as AccessRightModuleKey,
  },
  {
    key: "test_story",
    label: "Test Story Case",
    slug: "test-story",
    moduleKey: "test_story" as AccessRightModuleKey,
    parallelGroup: "stage-8",
  },
  {
    key: "governance_review",
    label: "Governance Review",
    slug: "governance-review",
    moduleKey: "governance_review" as AccessRightModuleKey,
    parallelGroup: "stage-8",
  },
  {
    key: "deployment",
    label: "Deployment",
    slug: "deployment",
    moduleKey: "deployment" as AccessRightModuleKey,
  },
  {
    key: "monitoring",
    label: "Monitoring",
    slug: "monitoring",
    moduleKey: "monitoring" as AccessRightModuleKey,
  },
  {
    key: "retraining",
    label: "Retraining",
    slug: "retraining",
    moduleKey: "retraining" as AccessRightModuleKey,
  },
] as const;

export type ProjectStageKey = (typeof PROJECT_STAGES)[number]["key"];

