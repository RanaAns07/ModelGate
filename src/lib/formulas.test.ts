import { describe, expect, it } from "vitest";
import {
  calculateBudgetScore,
  calculateCompleteness,
  calculateComputeScore,
  calculateDataFeasibility,
  calculateDatasetSplitTotal,
  calculateTeamGap,
  calculateTimelineScore,
  calculateTrainingCo2eKg,
  calculateTrainingEnergyKwh,
  computeProjectStageGates,
  countMonitoringIssues,
  evaluateTestCriterion,
  evaluateTestScorecard,
  getRetrainingReturnTarget,
  isFeasibilityBlocked,
} from "./formulas";

describe("Feasibility formulas", () => {
  it("computes row and feature completeness capped at 100%", () => {
    expect(calculateCompleteness(640, 1000)).toBe(64);
    expect(calculateCompleteness(70, 100)).toBe(70);
    expect(calculateCompleteness(150, 100)).toBe(100);
    expect(calculateCompleteness(50, 0)).toBe(0);
  });

  it("computes data feasibility: 64% × 70% × 72% = 32%", () => {
    expect(calculateDataFeasibility(64, 70, 72)).toBe(32);
    expect(calculateDataFeasibility(100, 100, 100)).toBe(100);
    expect(calculateDataFeasibility(0, 70, 72)).toBe(0);
  });

  it("computes timeline score: 40/50 = 80%, 50/40 = 100%", () => {
    expect(calculateTimelineScore(40, 50)).toBe(80);
    expect(calculateTimelineScore(50, 40)).toBe(100);
    expect(calculateTimelineScore(0, 50)).toBe(0);
    expect(calculateTimelineScore(50, 0)).toBe(0);
  });

  it("computes compute score according to hardware ranking", () => {
    expect(calculateComputeScore("A100", "A100")).toBe(100);
    expect(calculateComputeScore("V100", "A100")).toBe(100);
    expect(calculateComputeScore("A100", "V100")).toBe(60);
    expect(calculateComputeScore("A100", "T4")).toBe(60);
    expect(calculateComputeScore("A100", "None")).toBe(0);
  });

  it("computes team gap as X of Y missing", () => {
    const gap = calculateTeamGap(
      ["Manager", "Data Scientist", "ML Engineer", "QA"],
      ["Manager", "Data Scientist"]
    );
    expect(gap.missingCount).toBe(2);
    expect(gap.requiredCount).toBe(4);
    expect(gap.label).toBe("2 of 4 missing");
  });

  it("computes budget score capped at 100%", () => {
    expect(calculateBudgetScore(80000, 100000)).toBe(80);
    expect(calculateBudgetScore(120000, 100000)).toBe(100);
    expect(calculateBudgetScore(50000, 0)).toBe(0);
  });

  it("locks all later stages if either feasibility gate is No", () => {
    expect(
      isFeasibilityBlocked({ isWorthStarting: "No", isMlApplicable: "Yes" })
    ).toBe(true);
    expect(
      isFeasibilityBlocked({ isWorthStarting: "Yes", isMlApplicable: "No" })
    ).toBe(true);
    expect(
      isFeasibilityBlocked({ isWorthStarting: "Yes", isMlApplicable: "Yes" })
    ).toBe(false);

    const gatesWithNo = computeProjectStageGates({
      hasProject: true,
      feasibility: {
        data: { isWorthStarting: "Yes", isMlApplicable: "No" },
        status: "Approved",
      },
    });
    expect(gatesWithNo.business_story.unlocked).toBe(false);
    expect(gatesWithNo.business_story.blockedByFeasibility).toBe(true);
    expect(gatesWithNo.governance_setup.unlocked).toBe(false);
    expect(gatesWithNo.deployment.unlocked).toBe(false);
    expect(gatesWithNo.retraining.unlocked).toBe(false);

    const gatesWithYes = computeProjectStageGates({
      hasProject: true,
      feasibility: {
        data: { isWorthStarting: "Yes", isMlApplicable: "Yes" },
        status: "Approved",
      },
    });
    expect(gatesWithYes.business_story.unlocked).toBe(true);
    expect(gatesWithYes.governance_setup.unlocked).toBe(true);
    expect(gatesWithYes.problem_analysis.unlocked).toBe(false);
  });
});

describe("Problem Analysis carbon estimate & stage gates", () => {
  it("computes training energy (kWh) and CO2e (kg): 4 kWh at 0.35 = 1.4 kg CO2e", () => {
    const energy = calculateTrainingEnergyKwh(0.4, 2, 4, 1.25);
    expect(energy).toBe(4);
    expect(calculateTrainingCo2eKg(energy, 0.35)).toBe(1.4);
    expect(calculateTrainingCo2eKg(4, 0.1)).toBe(0.4);
    expect(calculateTrainingCo2eKg(4, 0.65)).toBe(2.6);
    expect(calculateTrainingEnergyKwh(-1, 2, 4, 1.25)).toBe(0);
  });

  it("unlocks Problem Analysis only after both Business Story and Governance Setup are complete", () => {
    const feasible = {
      data: { isWorthStarting: "Yes" as const, isMlApplicable: "Yes" as const },
      status: "Approved",
    };

    const onlyBusiness = computeProjectStageGates({
      hasProject: true,
      feasibility: feasible,
      businessStoryComplete: true,
      governanceSetupComplete: false,
    });
    expect(onlyBusiness.problem_analysis.unlocked).toBe(false);

    const onlyGovernance = computeProjectStageGates({
      hasProject: true,
      feasibility: feasible,
      businessStoryComplete: false,
      governanceSetupComplete: true,
    });
    expect(onlyGovernance.problem_analysis.unlocked).toBe(false);

    const bothComplete = computeProjectStageGates({
      hasProject: true,
      feasibility: feasible,
      businessStoryComplete: true,
      governanceSetupComplete: true,
    });
    expect(bothComplete.problem_analysis.unlocked).toBe(true);
  });
});

describe("Data Story split validation & Model Story stage gates", () => {
  it("validates dataset split must total 100%", () => {
    expect(calculateDatasetSplitTotal(70, 20, 10)).toEqual({
      total: 100,
      isValid: true,
    });
    expect(calculateDatasetSplitTotal(70, 20, 5)).toEqual({
      total: 95,
      isValid: false,
    });
    expect(calculateDatasetSplitTotal(80, 20, 10)).toEqual({
      total: 110,
      isValid: false,
    });
    expect(calculateDatasetSplitTotal(-10, 60, 50)).toEqual({
      total: 100,
      isValid: false,
    });
  });

  it("unlocks Data Story after Problem Analysis and Model Story after Data Story", () => {
    const feasible = {
      data: { isWorthStarting: "Yes" as const, isMlApplicable: "Yes" as const },
      status: "Approved",
    };

    const afterProblem = computeProjectStageGates({
      hasProject: true,
      feasibility: feasible,
      businessStoryComplete: true,
      governanceSetupComplete: true,
      problemAnalysisComplete: true,
      dataStoryComplete: false,
    });
    expect(afterProblem.data_story.unlocked).toBe(true);
    expect(afterProblem.model_story.unlocked).toBe(false);

    const afterData = computeProjectStageGates({
      hasProject: true,
      feasibility: feasible,
      businessStoryComplete: true,
      governanceSetupComplete: true,
      problemAnalysisComplete: true,
      dataStoryComplete: true,
    });
    expect(afterData.model_story.unlocked).toBe(true);
  });
});

describe("Test Story scorecard & Deployment gate", () => {
  it("evaluates individual criteria and Not applicable state", () => {
    expect(
      evaluateTestCriterion({
        required: true,
        operator: ">=",
        limit: 90,
        measured: 91,
      })
    ).toBe("Pass");
    expect(
      evaluateTestCriterion({
        required: true,
        operator: "<=",
        limit: 5,
        measured: 6,
      })
    ).toBe("Fail");
    expect(
      evaluateTestCriterion({
        required: false,
        operator: ">=",
        limit: 0.8,
        measured: 0.2,
      })
    ).toBe("Not applicable");
  });

  it("sets Overall = Fail if any single applicable criterion fails", () => {
    const passing = evaluateTestScorecard([
      {
        id: "primary",
        label: "F1",
        required: true,
        operator: ">=",
        limit: 90,
        measured: 92,
        unit: "%",
      },
      {
        id: "fairness",
        label: "Fairness",
        required: true,
        operator: ">=",
        limit: 0.8,
        measured: 0.85,
        unit: "ratio",
      },
      {
        id: "optional",
        label: "Adversarial",
        required: false,
        operator: "<=",
        limit: 5,
        measured: 20,
        unit: "% drop",
      },
    ]);
    expect(passing.overall).toBe("Pass");
    expect(passing.results.optional).toBe("Not applicable");

    const oneFailed = evaluateTestScorecard([
      {
        id: "primary",
        label: "F1",
        required: true,
        operator: ">=",
        limit: 90,
        measured: 92,
        unit: "%",
      },
      {
        id: "robustness",
        label: "Noise drop",
        required: true,
        operator: "<=",
        limit: 5,
        measured: 7,
        unit: "% drop",
      },
    ]);
    expect(oneFailed.overall).toBe("Fail");
    expect(oneFailed.failedCount).toBe(1);
  });

  it("keeps Deployment disabled unless Test = Pass AND Governance Review = Approved", () => {
    const base = {
      hasProject: true,
      feasibility: {
        data: { isWorthStarting: "Yes" as const, isMlApplicable: "Yes" as const },
        status: "Approved",
      },
      businessStoryComplete: true,
      governanceSetupComplete: true,
      problemAnalysisComplete: true,
      dataStoryComplete: true,
      modelStoryComplete: true,
    };

    expect(
      computeProjectStageGates({
        ...base,
        testResultPass: true,
        governanceReviewApproved: false,
      }).deployment.unlocked
    ).toBe(false);

    expect(
      computeProjectStageGates({
        ...base,
        testResultPass: false,
        governanceReviewApproved: true,
      }).deployment.unlocked
    ).toBe(false);

    expect(
      computeProjectStageGates({
        ...base,
        testResultPass: true,
        governanceReviewApproved: true,
      }).deployment.unlocked
    ).toBe(true);
  });
});

describe("Monitoring issues & Retraining cause routing", () => {
  it("counts failed monitoring metrics and detected drifts", () => {
    expect(
      countMonitoringIssues({
        metrics: [
          {
            id: "m1",
            parameter: "Accuracy",
            threshold: "≥ 90%",
            current: "91%",
            status: "Pass",
          },
          {
            id: "m2",
            parameter: "Latency",
            threshold: "≤ 200 ms",
            current: "240 ms",
            status: "Fail",
          },
        ],
        dataDrift: { status: "Not detected", severity: "None" },
        conceptDrift: { status: "Detected", severity: "High" },
      })
    ).toBe(2);
  });

  it("maps each Retraining cause to the exact return stage", () => {
    expect(getRetrainingReturnTarget("Requirement issue")).toEqual({
      label: "Business Story",
      slug: "business-story",
    });
    expect(getRetrainingReturnTarget("Data issue")).toEqual({
      label: "Data Story",
      slug: "data-story",
    });
    expect(getRetrainingReturnTarget("Model issue")).toEqual({
      label: "Model Story",
      slug: "model-story",
    });
  });
});

