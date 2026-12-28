"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import {
  CheckCircle2,
  History,
  Lock,
  Plus,
  Save,
  Send,
  XCircle,
} from "lucide-react";
import {
  CLASSIFICATION_CLASS_BALANCES,
  CLASSIFICATION_COSTLIER_ERRORS,
  CLASSIFICATION_PRIMARY_METRICS,
  CLASSIFICATION_ROBUSTNESS_TESTS,
  REGRESSION_COSTLIER_ERRORS,
  REGRESSION_OUTLIERS,
  REGRESSION_PRIMARY_METRICS,
  REGRESSION_ROBUSTNESS_TESTS,
  TEST_DEPLOYMENT_CONTEXTS,
  TEST_ENVIRONMENTS,
} from "@/lib/constants";
import {
  computeProjectStageGates,
  evaluateTestScorecard,
} from "@/lib/formulas";
import {
  createDefaultTestCriteria,
  createDefaultTestStoryData,
  useGovernanceStore,
} from "@/store/useGovernanceStore";
import { governanceService } from "@/services/governanceService";
import type { TestScorecardCriterion, TestStoryData } from "@/types/governance";
import { ReviewNote } from "@/components/ReviewNote";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

function formatTimestamp(iso?: string): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export default function TestStoryPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  const activeRole = useGovernanceStore((s) => s.activeRole);
  const rights = useGovernanceStore(
    (s) => s.accessRights[s.activeRole].test_story
  );
  const project = useGovernanceStore((s) =>
    s.projects.find((p) => p.id === projectId)
  );
  const feasibility = useGovernanceStore((s) => s.feasibilities[projectId]);
  const businessStories =
    useGovernanceStore((s) => s.businessStories[projectId]) ?? [];
  const governanceSetup = useGovernanceStore(
    (s) => s.governanceSetups[projectId]
  );
  const problemAnalysis = useGovernanceStore(
    (s) => s.problemAnalyses[projectId]
  );
  const dataStories = useGovernanceStore((s) => s.dataStories[projectId]) ?? [];
  const modelStories =
    useGovernanceStore((s) => s.modelStories[projectId]) ?? [];
  const artifact = useGovernanceStore((s) => s.testStories[projectId]);

  const [viewingHistoryVersion, setViewingHistoryVersion] = useState<
    number | null
  >(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const businessStoryComplete = businessStories.some(
    (br) => br.status === "Submitted" || br.status === "Approved"
  );
  const governanceSetupComplete =
    governanceSetup?.status === "Submitted" ||
    governanceSetup?.status === "Approved";
  const problemAnalysisComplete =
    problemAnalysis?.status === "Submitted" ||
    problemAnalysis?.status === "Approved";
  const dataStoryComplete = dataStories.some(
    (dc) => dc.status === "Submitted" || dc.status === "Approved"
  );
  const modelStoryComplete = modelStories.some(
    (mc) => mc.status === "Submitted" || mc.status === "Approved"
  );

  const gates = computeProjectStageGates({
    hasProject: Boolean(project),
    feasibility: feasibility
      ? { data: feasibility.data, status: feasibility.status }
      : undefined,
    businessStoryComplete,
    governanceSetupComplete,
    problemAnalysisComplete,
    dataStoryComplete,
    modelStoryComplete,
  });

  const inferredProblemType: "Classification" | "Regression" =
    problemAnalysis?.data.problemType === "Regression"
      ? "Regression"
      : "Classification";

  const linkedBr = businessStories.find(
    (b) => b.id === (modelStories[0]?.data.businessStoryId ?? "")
  );

  const form = useForm<TestStoryData>({
    defaultValues:
      artifact?.data ??
      createDefaultTestStoryData({
        modelStoryId: modelStories[0]?.id ?? "",
        dataStoryIds: modelStories[0]?.data.dataStoryIds ?? [],
        problemType: inferredProblemType,
        businessStory: linkedBr,
      }),
  });

  const { register, control, handleSubmit, reset, setValue, getValues } = form;

  useEffect(() => {
    if (artifact) {
      reset(artifact.data);
    } else {
      reset(
        createDefaultTestStoryData({
          modelStoryId: modelStories[0]?.id ?? "",
          dataStoryIds: modelStories[0]?.data.dataStoryIds ?? [],
          problemType: inferredProblemType,
          businessStory: linkedBr,
        })
      );
    }
    setViewingHistoryVersion(null);
  }, [projectId, artifact?.id, artifact?.version, reset]); // eslint-disable-line react-hooks/exhaustive-deps

  const watched = useWatch({ control });
  const activeSnapshot =
    viewingHistoryVersion !== null
      ? artifact?.history.find((h) => h.version === viewingHistoryVersion)
      : null;

  const displayData: TestStoryData =
    activeSnapshot?.data ??
    ({
      ...createDefaultTestStoryData({ problemType: inferredProblemType }),
      ...watched,
      dataStoryIds: (watched.dataStoryIds as string[] | undefined) ?? [],
      classificationRobustnessTests:
        (watched.classificationRobustnessTests as string[] | undefined) ?? [],
      regressionRobustnessTests:
        (watched.regressionRobustnessTests as string[] | undefined) ?? [],
      criteria:
        (watched.criteria as TestScorecardCriterion[] | undefined) ?? [],
    } as TestStoryData);

  const scorecard = evaluateTestScorecard(displayData.criteria);

  // Stage gate check
  if (!gates.test_story.unlocked) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
          <Lock className="h-8 w-8 text-red-500" />
          <h2 className="text-base font-semibold text-slate-900">
            Test Story Case Locked
          </h2>
          <p className="max-w-md text-sm text-slate-500">
            {gates.test_story.reason}
          </p>
        </CardContent>
      </Card>
    );
  }

  // View right check
  if (!rights.view) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
          <Lock className="h-8 w-8 text-slate-400" />
          <h2 className="text-base font-semibold text-slate-900">
            Access Restricted
          </h2>
          <p className="max-w-md text-sm text-slate-500">
            Active role <strong>{activeRole}</strong> does not have{" "}
            <strong>View</strong> rights for Test Story Case.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!artifact) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Test Story Case</CardTitle>
          <CardDescription>
            Evaluate the trained model against Business Story limits. Overall
            must be Pass to unlock Deployment.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {rights.create ? (
            <Button
              onClick={() =>
                governanceService.saveTestStory(
                  projectId,
                  createDefaultTestStoryData({
                    modelStoryId: modelStories[0]?.id ?? "",
                    dataStoryIds: modelStories[0]?.data.dataStoryIds ?? [],
                    problemType: inferredProblemType,
                    businessStory: linkedBr,
                  }),
                  "Draft"
                )
              }
            >
              <Plus className="h-4 w-4" />
              Create Test Story Case
            </Button>
          ) : (
            <Button
              disabled
              title={`Role "${activeRole}" lacks Create right on Test Story Case`}
            >
              <Lock className="h-4 w-4" />
              Create Test Story Case (No Create Right)
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  const isHistoricalView = viewingHistoryVersion !== null;
  const isApprovedReadOnly = artifact.status === "Approved";
  const isFormDisabled = isHistoricalView || isApprovedReadOnly || !rights.edit;

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleSave = (nextStatus?: "Draft" | "Submitted") =>
    handleSubmit((values) => {
      if (isFormDisabled) return;
      const normalizedCriteria = values.criteria.map((c) => ({
        ...c,
        limit: Number(c.limit),
        measured: Number(c.measured),
      }));
      const evalResult = evaluateTestScorecard(normalizedCriteria);
      governanceService.saveTestStory(
        projectId,
        {
          ...values,
          criteria: normalizedCriteria,
          overallResult: evalResult.overall,
        },
        nextStatus
      );
      flashNotice(
        `Saved (Overall = ${evalResult.overall}).`
      );
    });

  const handleSwitchProblemType = (nextType: "Classification" | "Regression") => {
    if (isFormDisabled) return;
    setValue("problemType", nextType, { shouldDirty: true });
    setValue("criteria", createDefaultTestCriteria(nextType, linkedBr), {
      shouldDirty: true,
    });
  };

  const toggleDataStory = (dcId: string) => {
    if (isFormDisabled) return;
    const current = getValues("dataStoryIds");
    const next = current.includes(dcId)
      ? current.filter((id) => id !== dcId)
      : [...current, dcId];
    setValue("dataStoryIds", next, { shouldDirty: true });
  };

  const toggleRobustness = (
    field: "classificationRobustnessTests" | "regressionRobustnessTests",
    testName: string
  ) => {
    if (isFormDisabled) return;
    const current = getValues(field);
    const next = current.includes(testName)
      ? current.filter((t) => t !== testName)
      : [...current, testName];
    setValue(field, next, { shouldDirty: true });
  };

  return (
    <div className="space-y-6">
      {/* Artifact Metadata Header */}
      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold">Test Story Case</h2>
                <Badge variant="outline" className="font-mono">
                  {artifact.id}
                </Badge>
                <Badge variant="secondary">
                  v{activeSnapshot ? activeSnapshot.version : artifact.version}
                  {isHistoricalView ? " (Read-only history)" : ""}
                </Badge>
                <Badge
                  variant={scorecard.overall === "Pass" ? "success" : "destructive"}
                  data-testid="test-overall-badge"
                >
                  Overall: {scorecard.overall}
                </Badge>
                <Badge variant="outline">
                  {activeSnapshot?.status ?? artifact.status}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>
                  Upstream:{" "}
                  <strong className="font-mono text-slate-700">
                    {artifact.upstreamLinks
                      .map(
                        (l) =>
                          `${l.artifactType} ${l.artifactId}${l.version ? ` v${l.version}` : ""}`
                      )
                      .join(", ") || "—"}
                  </strong>
                </span>
                <span>
                  Created: {artifact.createdBy} (
                  {formatTimestamp(artifact.createdAt)})
                </span>
                <span>
                  Edited: {artifact.editedBy} (
                  {formatTimestamp(artifact.editedAt)})
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isHistoricalView && isApprovedReadOnly && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={!rights.edit}
                  onClick={() => {
                    governanceService.createNewTestStoryVersion(projectId);
                    flashNotice(`Created v${artifact.version + 1} Draft.`);
                  }}
                >
                  Edit (Create v{artifact.version + 1})
                </Button>
              )}

              {!isHistoricalView && !isApprovedReadOnly && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!rights.edit}
                    onClick={handleSave("Draft")}
                  >
                    <Save className="h-4 w-4" />
                    Save Draft
                  </Button>
                  <Button
                    type="button"
                    disabled={!rights.edit}
                    onClick={handleSave("Submitted")}
                  >
                    <Send className="h-4 w-4" />
                    Submit
                  </Button>
                </>
              )}

              {!isHistoricalView && rights.approve && (
                <>
                  <Button
                    type="button"
                    variant="success"
                    disabled={artifact.status === "Approved"}
                    onClick={() => {
                      governanceService.updateTestStoryStatus(
                        projectId,
                        "Approved"
                      );
                      flashNotice("Test Story Case approved.");
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={artifact.status === "Rejected"}
                    onClick={() => {
                      governanceService.updateTestStoryStatus(
                        projectId,
                        "Rejected"
                      );
                      flashNotice("Test Story Case rejected.");
                    }}
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </Button>
                </>
              )}
            </div>
          </div>

          {savedNotice && (
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success">{savedNotice}</Badge>
            </div>
          )}

          {artifact.history.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs">
              <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                <History className="h-3.5 w-3.5" />
                Versions:
              </span>
              <Button
                type="button"
                size="sm"
                variant={viewingHistoryVersion === null ? "default" : "outline"}
                onClick={() => setViewingHistoryVersion(null)}
              >
                v{artifact.version} ({artifact.status})
              </Button>
              {artifact.history.map((snap) => (
                <Button
                  key={snap.version}
                  type="button"
                  size="sm"
                  variant={
                    viewingHistoryVersion === snap.version
                      ? "default"
                      : "outline"
                  }
                  onClick={() => setViewingHistoryVersion(snap.version)}
                >
                  v{snap.version} ({snap.status})
                </Button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Common Fields: Model Case (Radio), Data Cases (Multi), Env, Context */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Model Case (Select One)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {modelStories.map((mc) => (
              <label
                key={mc.id}
                className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50"
              >
                <input
                  type="radio"
                  name="test-model-story"
                  value={mc.id}
                  checked={displayData.modelStoryId === mc.id}
                  disabled={isFormDisabled}
                  onChange={() =>
                    setValue("modelStoryId", mc.id, { shouldDirty: true })
                  }
                  className="h-4 w-4"
                />
                <span className="font-mono font-medium">{mc.id}</span>
                <Badge variant="outline" className="ml-auto text-xs">
                  v{mc.version} · {mc.status}
                </Badge>
              </label>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Data Cases (Multi-Select)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {dataStories.map((dc) => (
              <label
                key={dc.id}
                className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  checked={displayData.dataStoryIds.includes(dc.id)}
                  disabled={isFormDisabled}
                  onChange={() => toggleDataStory(dc.id)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                <span className="font-mono font-medium">{dc.id}</span>
                <Badge variant="outline" className="ml-auto text-xs">
                  v{dc.version}
                </Badge>
              </label>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Test Configuration</CardTitle>
          <CardDescription>
            Problem type defaults from Problem Analysis (
            {problemAnalysis?.data.problemType || "Classification"}). Switch
            below to preview Classification vs Regression forms.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="ts-env">Environment</Label>
            <Select
              id="ts-env"
              disabled={isFormDisabled}
              {...register("environment")}
            >
              {TEST_ENVIRONMENTS.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ts-ctx">Deployment Context</Label>
            <Select
              id="ts-ctx"
              disabled={isFormDisabled}
              {...register("deploymentContext")}
            >
              {TEST_DEPLOYMENT_CONTEXTS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ts-ptype">Problem Type Form</Label>
            <Select
              id="ts-ptype"
              disabled={isFormDisabled}
              value={displayData.problemType}
              onChange={(e) =>
                handleSwitchProblemType(
                  e.target.value as "Classification" | "Regression"
                )
              }
            >
              <option value="Classification">Classification</option>
              <option value="Regression">Regression</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Problem-Type Specific Form: Classification OR Regression */}
      {displayData.problemType === "Classification" ? (
        <Card>
          <CardHeader>
            <CardTitle>Classification Evaluation Setup</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="cls-balance">Class Balance</Label>
                <Select
                  id="cls-balance"
                  disabled={isFormDisabled}
                  {...register("classBalance")}
                >
                  {CLASSIFICATION_CLASS_BALANCES.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cls-error">Costlier Error</Label>
                <Select
                  id="cls-error"
                  disabled={isFormDisabled}
                  {...register("classificationCostlierError")}
                >
                  {CLASSIFICATION_COSTLIER_ERRORS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cls-metric">Primary Metric</Label>
                <Select
                  id="cls-metric"
                  disabled={isFormDisabled}
                  {...register("classificationPrimaryMetric")}
                >
                  {CLASSIFICATION_PRIMARY_METRICS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Robustness Tests (max drop 5% example limit)</Label>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {CLASSIFICATION_ROBUSTNESS_TESTS.map((t) => (
                  <label
                    key={t}
                    className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={displayData.classificationRobustnessTests.includes(
                        t
                      )}
                      disabled={isFormDisabled}
                      onChange={() =>
                        toggleRobustness("classificationRobustnessTests", t)
                      }
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    <span>{t}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="max-w-md space-y-1.5">
              <Label htmlFor="cls-fairness-factor">
                Fairness Factor (ratio per factor, min 0.8 example)
              </Label>
              <Input
                id="cls-fairness-factor"
                placeholder="e.g. Region, Income bracket"
                disabled={isFormDisabled}
                {...register("fairnessFactor")}
              />
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Regression Evaluation Setup</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="reg-error">Costlier Error</Label>
                <Select
                  id="reg-error"
                  disabled={isFormDisabled}
                  {...register("regressionCostlierError")}
                >
                  {REGRESSION_COSTLIER_ERRORS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-outliers">Outliers in Target</Label>
                <Select
                  id="reg-outliers"
                  disabled={isFormDisabled}
                  {...register("targetOutliers")}
                >
                  {REGRESSION_OUTLIERS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-metric">Primary Metric</Label>
                <Select
                  id="reg-metric"
                  disabled={isFormDisabled}
                  {...register("regressionPrimaryMetric")}
                >
                  {REGRESSION_PRIMARY_METRICS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>
                Robustness Tests (max error increase 10% example limit)
              </Label>
              <div className="grid gap-2 sm:grid-cols-3">
                {REGRESSION_ROBUSTNESS_TESTS.map((t) => (
                  <label
                    key={t}
                    className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={displayData.regressionRobustnessTests.includes(
                        t
                      )}
                      disabled={isFormDisabled}
                      onChange={() =>
                        toggleRobustness("regressionRobustnessTests", t)
                      }
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    <span>{t}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="max-w-md space-y-1.5">
                <Label htmlFor="reg-explain">
                  Explainability Method
                </Label>
                <Input
                  id="reg-explain"
                  placeholder="e.g. SHAP, LIME, Feature Importance"
                  disabled={isFormDisabled}
                  {...register("explainabilityMethod")}
                />
              </div>
              <ReviewNote
                kind="question"
                question="Should Explainability method also be captured in Model Story Case so it auto-fills here?"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Scorecard (Live Pass/Fail/Not applicable) */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Test Scorecard</CardTitle>
            <CardDescription>
              Overall = Pass only if every applicable criterion passes. Uncheck
              &ldquo;Required&rdquo; to mark a criterion as Not applicable.
            </CardDescription>
          </div>
          <Badge
            variant={scorecard.overall === "Pass" ? "success" : "destructive"}
            className="text-sm"
          >
            Overall: {scorecard.overall}
          </Badge>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-2 pr-3">Required</th>
                  <th className="py-2 pr-3">Criterion</th>
                  <th className="py-2 pr-3">Limit</th>
                  <th className="py-2 pr-3">Measured Value</th>
                  <th className="py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayData.criteria.map((criterion, idx) => {
                  const status = scorecard.results[criterion.id] ?? "Fail";
                  return (
                    <tr key={criterion.id}>
                      <td className="py-2.5 pr-3">
                        <input
                          type="checkbox"
                          checked={criterion.required}
                          disabled={isFormDisabled}
                          onChange={(e) =>
                            setValue(
                              `criteria.${idx}.required`,
                              e.target.checked,
                              { shouldDirty: true }
                            )
                          }
                          className="h-4 w-4 rounded border-slate-300"
                        />
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">
                        {criterion.label}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs text-slate-500">
                            {criterion.operator}
                          </span>
                          <Input
                            type="number"
                            step="any"
                            disabled={isFormDisabled || !criterion.required}
                            className="h-8 w-24"
                            {...register(`criteria.${idx}.limit`, {
                              valueAsNumber: true,
                            })}
                          />
                          <span className="text-xs text-slate-500">
                            {criterion.unit}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-1.5">
                          <Input
                            type="number"
                            step="any"
                            disabled={isFormDisabled || !criterion.required}
                            className="h-8 w-28"
                            {...register(`criteria.${idx}.measured`, {
                              valueAsNumber: true,
                            })}
                          />
                          <span className="text-xs text-slate-500">
                            {criterion.unit}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 text-right">
                        <Badge
                          variant={
                            status === "Pass"
                              ? "success"
                              : status === "Fail"
                                ? "destructive"
                                : "secondary"
                          }
                        >
                          {status}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

