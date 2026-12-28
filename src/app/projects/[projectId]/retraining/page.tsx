"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import {
  ArrowRight,
  History,
  Lock,
  Plus,
  RefreshCw,
  Save,
} from "lucide-react";
import {
  RETRAINING_CAUSES,
  RETRAINING_DECISIONS,
  RETRAINING_ORIGINS,
  RETRAINING_SOURCES,
  RETRAINING_TRIGGER_TYPES,
  SYSTEM_ROLES,
  type RetrainingCause,
} from "@/lib/constants";
import {
  computeProjectStageGates,
  getRetrainingReturnTarget,
} from "@/lib/formulas";
import {
  createDefaultRetrainingData,
  useGovernanceStore,
} from "@/store/useGovernanceStore";
import { governanceService } from "@/services/governanceService";
import type { RetrainingData } from "@/types/governance";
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

export default function RetrainingPage() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const projectId = params.projectId;

  const activeRole = useGovernanceStore((s) => s.activeRole);
  const rights = useGovernanceStore(
    (s) => s.accessRights[s.activeRole].retraining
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
  const testStory = useGovernanceStore((s) => s.testStories[projectId]);
  const governanceReview = useGovernanceStore(
    (s) => s.governanceReviews[projectId]
  );
  const deployments = useGovernanceStore((s) => s.deployments[projectId]) ?? [];
  const monitoring = useGovernanceStore((s) => s.monitorings[projectId]);
  const artifact = useGovernanceStore((s) => s.retrainings[projectId]);

  const [viewingHistoryVersion, setViewingHistoryVersion] = useState<
    number | null
  >(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const gates = computeProjectStageGates({
    hasProject: Boolean(project),
    feasibility: feasibility
      ? { data: feasibility.data, status: feasibility.status }
      : undefined,
    businessStoryComplete: businessStories.some(
      (br) => br.status === "Submitted" || br.status === "Approved"
    ),
    governanceSetupComplete:
      governanceSetup?.status === "Submitted" ||
      governanceSetup?.status === "Approved",
    problemAnalysisComplete:
      problemAnalysis?.status === "Submitted" ||
      problemAnalysis?.status === "Approved",
    dataStoryComplete: dataStories.some(
      (dc) => dc.status === "Submitted" || dc.status === "Approved"
    ),
    modelStoryComplete: modelStories.some(
      (mc) => mc.status === "Submitted" || mc.status === "Approved"
    ),
    testResultPass: testStory?.data.overallResult === "Pass",
    governanceReviewApproved:
      governanceReview?.data.reviewStatus === "Approved",
    deploymentComplete: deployments.some(
      (d) => d.status === "Submitted" || d.status === "Approved"
    ),
    monitoringComplete: Boolean(monitoring) || Boolean(artifact),
  });

  const form = useForm<RetrainingData>({
    defaultValues:
      artifact?.data ??
      createDefaultRetrainingData({
        modelStoryId: modelStories[0]?.id ?? "",
        reviewedBy: activeRole,
      }),
  });

  const { register, control, handleSubmit, reset, setValue } = form;

  useEffect(() => {
    if (artifact) {
      reset(artifact.data);
    } else {
      reset(
        createDefaultRetrainingData({
          modelStoryId: modelStories[0]?.id ?? "",
          reviewedBy: activeRole,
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

  const displayData: RetrainingData =
    activeSnapshot?.data ??
    ({
      ...createDefaultRetrainingData(),
      ...watched,
    } as RetrainingData);

  const returnTarget = getRetrainingReturnTarget(
    (displayData.cause as RetrainingCause) || "Model issue"
  );

  // Stage gate check
  if (!gates.retraining.unlocked) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
          <Lock className="h-8 w-8 text-red-500" />
          <h2 className="text-base font-semibold text-slate-900">
            Retraining Locked
          </h2>
          <p className="max-w-md text-sm text-slate-500">
            {gates.retraining.reason}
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
            <strong>View</strong> rights for Retraining.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!artifact) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Retraining</CardTitle>
          <CardDescription>
            Create a retraining request or send one directly from Monitoring.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {rights.create ? (
            <Button
              onClick={() =>
                governanceService.saveRetraining(
                  projectId,
                  createDefaultRetrainingData({
                    modelStoryId: modelStories[0]?.id ?? "",
                    detectedIssue: "Manual retraining review requested",
                    reviewedBy: activeRole,
                  }),
                  "Draft"
                )
              }
            >
              <Plus className="h-4 w-4" />
              Create Retraining Request
            </Button>
          ) : (
            <Button
              disabled
              title={`Role "${activeRole}" lacks Create right on Retraining`}
            >
              <Lock className="h-4 w-4" />
              Create Retraining Request (No Create Right)
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  const isHistoricalView = viewingHistoryVersion !== null;
  const canEditOrApprove = rights.edit || rights.approve;
  const isFormDisabled = isHistoricalView || !canEditOrApprove;

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleSave = handleSubmit((values) => {
    if (isFormDisabled) return;
    if (values.decision === "Approved" && !rights.approve) {
      flashNotice(`Role "${activeRole}" lacks Approve right on Retraining.`);
      return;
    }
    governanceService.saveRetraining(projectId, {
      ...values,
      returnsTo: getRetrainingReturnTarget(values.cause).label,
      estimatedCost: Number(values.estimatedCost),
      estimatedEnergyKwh: Number(values.estimatedEnergyKwh),
    });
    flashNotice(`Retraining saved (${values.decision}).`);
  });

  const handleStartRetraining = handleSubmit((values) => {
    if (values.decision !== "Approved") return;
    // Save latest values first, then execute retraining version bump + return
    governanceService.saveRetraining(projectId, {
      ...values,
      returnsTo: getRetrainingReturnTarget(values.cause).label,
      estimatedCost: Number(values.estimatedCost),
      estimatedEnergyKwh: Number(values.estimatedEnergyKwh),
    });
    const result = governanceService.executeRetraining(projectId);
    if (result) {
      router.push(`/projects/${projectId}/${result.slug}`);
    }
  });

  const canStartRetraining =
    !isHistoricalView && displayData.decision === "Approved";

  return (
    <div className="space-y-6">
      {/* Artifact Metadata Header */}
      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold">Retraining</h2>
                <Badge variant="outline" className="font-mono">
                  {artifact.id}
                </Badge>
                <Badge variant="secondary">
                  v{activeSnapshot ? activeSnapshot.version : artifact.version}
                  {isHistoricalView ? " (Read-only history)" : ""}
                </Badge>
                <Badge
                  variant={
                    (activeSnapshot?.data.decision ?? displayData.decision) ===
                    "Approved"
                      ? "success"
                      : (activeSnapshot?.data.decision ??
                            displayData.decision) === "Rejected"
                        ? "destructive"
                        : "warning"
                  }
                >
                  Decision:{" "}
                  {activeSnapshot?.data.decision ?? displayData.decision}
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
                  Edited: {artifact.editedBy} (
                  {formatTimestamp(artifact.editedAt)})
                </span>
                {artifact.data.executedAt && (
                  <span>
                    Last executed: {formatTimestamp(artifact.data.executedAt)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isHistoricalView && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!canEditOrApprove}
                    onClick={() => {
                      governanceService.createNewRetrainingVersion(projectId);
                      flashNotice(`Created v${artifact.version + 1} Draft.`);
                    }}
                  >
                    New Version
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!canEditOrApprove}
                    onClick={handleSave}
                  >
                    <Save className="h-4 w-4" />
                    Save
                  </Button>
                  <Button
                    type="button"
                    variant="success"
                    disabled={!canStartRetraining}
                    title={
                      !canStartRetraining
                        ? 'Decision must be "Approved" to start retraining'
                        : `Creates a new version in ${returnTarget.label} and resets later stages`
                    }
                    onClick={handleStartRetraining}
                  >
                    <RefreshCw className="h-4 w-4" />
                    Start Retraining
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ReviewNote
              kind="note"
              question="Starting retraining creates a new Draft version of the target stage (old version stays read-only) and resets later stages for re-approval."
            />
            {savedNotice && <Badge variant="info">{savedNotice}</Badge>}
          </div>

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
                v{artifact.version} ({artifact.data.decision})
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
                  v{snap.version} ({snap.data.decision})
                </Button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Trigger Details */}
      <Card>
        <CardHeader>
          <CardTitle>Retraining Trigger &amp; Routing</CardTitle>
          <CardDescription>
            &ldquo;Returns to&rdquo; is automatically set based on the root
            cause.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="ret-model">Affected Model</Label>
              <Select
                id="ret-model"
                disabled={isFormDisabled}
                {...register("modelStoryId")}
              >
                <option value="">Select Model Story Case</option>
                {modelStories.map((mc) => (
                  <option key={mc.id} value={mc.id}>
                    {mc.id} (v{mc.version})
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ret-origin">Origin</Label>
              <Select
                id="ret-origin"
                disabled={isFormDisabled}
                {...register("origin")}
              >
                {RETRAINING_ORIGINS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ret-source">Source</Label>
              <Select
                id="ret-source"
                disabled={isFormDisabled}
                {...register("source")}
              >
                {RETRAINING_SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ret-issue">Detected Issue (Read-Only)</Label>
            <Input
              id="ret-issue"
              readOnly
              value={displayData.detectedIssue}
              className="bg-slate-50 text-slate-700"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="ret-trigger">Trigger Type</Label>
              <Select
                id="ret-trigger"
                disabled={isFormDisabled}
                {...register("triggerType")}
              >
                {RETRAINING_TRIGGER_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
              <ReviewNote
                kind="question"
                question='Confirm whether "Annual review" should be included as a trigger type.'
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ret-reviewed">Reviewed By (Role)</Label>
              <Select
                id="ret-reviewed"
                disabled={isFormDisabled}
                {...register("reviewedBy")}
              >
                {SYSTEM_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ret-decision">Decision</Label>
              <Select
                id="ret-decision"
                disabled={isFormDisabled}
                {...register("decision")}
              >
                {RETRAINING_DECISIONS.map((d) => (
                  <option
                    key={d}
                    value={d}
                    disabled={d === "Approved" && !rights.approve}
                  >
                    {d}
                    {d === "Approved" && !rights.approve
                      ? " (Requires Approve right)"
                      : ""}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Cause -> Auto Returns To */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ret-cause">Cause</Label>
              <Select
                id="ret-cause"
                disabled={isFormDisabled}
                value={displayData.cause}
                onChange={(e) => {
                  const nextCause = e.target.value as RetrainingCause;
                  setValue("cause", nextCause, { shouldDirty: true });
                  setValue(
                    "returnsTo",
                    getRetrainingReturnTarget(nextCause).label,
                    { shouldDirty: true }
                  );
                }}
              >
                {RETRAINING_CAUSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Returns To (Auto-Set)</Label>
              <div
                className="flex h-9 items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-900"
                data-testid="retraining-returns-to"
              >
                <span>{returnTarget.label}</span>
                <Badge variant="info" className="text-xs">
                  Auto
                </Badge>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ret-cost">Estimated Cost ($)</Label>
              <Input
                id="ret-cost"
                type="number"
                min={0}
                step="any"
                disabled={isFormDisabled}
                {...register("estimatedCost", { valueAsNumber: true })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ret-energy">Estimated Energy (kWh)</Label>
              <Input
                id="ret-energy"
                type="number"
                min={0}
                step="any"
                disabled={isFormDisabled}
                {...register("estimatedEnergyKwh", { valueAsNumber: true })}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

