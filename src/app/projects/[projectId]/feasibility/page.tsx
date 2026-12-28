"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  History,
  Lock,
  Plus,
  Save,
  Send,
  Upload,
  XCircle,
} from "lucide-react";
import {
  AVAILABLE_HARDWARE_OPTIONS,
  COMPUTE_AVAILABILITY_STATUS_OPTIONS,
  COMPUTE_HOURS_OPTIONS,
  COMPUTE_UNITS_OPTIONS,
  DATASET_SIZE_UNITS,
  FEASIBILITY_TEAM_ROLES,
  INFERENCE_HARDWARE_OPTIONS,
  INFERENCE_MODE_OPTIONS,
  LABELING_STATUSES,
  PRIVACY_CLEARANCE_OPTIONS,
  SOURCE_ACCESSIBILITY_OPTIONS,
  TRAINING_HARDWARE_OPTIONS,
  YES_NO_OPTIONS,
  type FeasibilityTeamRole,
} from "@/lib/constants";
import {
  calculateBudgetScore,
  calculateCompleteness,
  calculateComputeScore,
  calculateDataFeasibility,
  calculateTeamGap,
  calculateTimelineScore,
  isFeasibilityBlocked,
} from "@/lib/formulas";
import {
  DEFAULT_FEASIBILITY_DATA,
  useGovernanceStore,
} from "@/store/useGovernanceStore";
import { governanceService } from "@/services/governanceService";
import type { FeasibilityAssessmentData } from "@/types/governance";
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

const nonNegNum = z.coerce
  .number()
  .refine((v) => Number.isFinite(v) && v >= 0, "Must be 0 or greater");

const feasibilitySchema = z.object({
  isWorthStarting: z.enum(YES_NO_OPTIONS),
  isMlApplicable: z.enum(YES_NO_OPTIONS),
  reportMode: z.enum(["upload", "auto-generate"]),
  uploadedReportFileName: z.string(),
  data: z.object({
    requiredRows: nonNegNum,
    requiredFeatures: nonNegNum,
    availableRows: nonNegNum,
    availableFeatures: nonNegNum,
    datasetSizeValue: nonNegNum,
    datasetSizeUnit: z.enum(DATASET_SIZE_UNITS),
    labelingStatus: z.enum(LABELING_STATUSES),
    qualityScore: z.coerce
      .number()
      .min(0, "0–100%")
      .max(100, "0–100%"),
    sourceAccessibility: z.enum(SOURCE_ACCESSIBILITY_OPTIONS),
    labelingEffortHrs: nonNegNum,
    annotatorCount: nonNegNum,
    privacyClearance: z.enum(PRIVACY_CLEARANCE_OPTIONS),
  }),
  timeline: z.object({
    requiredHrs: nonNegNum,
    availableHrs: nonNegNum,
  }),
  compute: z.object({
    trainingHardware: z.enum(TRAINING_HARDWARE_OPTIONS),
    trainingUnits: z.enum(COMPUTE_UNITS_OPTIONS),
    trainingHours: z.enum(COMPUTE_HOURS_OPTIONS),
    inferenceHardware: z.enum(INFERENCE_HARDWARE_OPTIONS),
    inferenceMode: z.enum(INFERENCE_MODE_OPTIONS),
    availableHardware: z.enum(AVAILABLE_HARDWARE_OPTIONS),
    availableUnits: z.enum(COMPUTE_UNITS_OPTIONS),
    availableHours: z.enum(COMPUTE_HOURS_OPTIONS),
    availabilityStatus: z.enum(COMPUTE_AVAILABILITY_STATUS_OPTIONS),
  }),
  team: z.object({
    requiredRoles: z.array(z.enum(FEASIBILITY_TEAM_ROLES)),
    availableRoles: z.array(z.enum(FEASIBILITY_TEAM_ROLES)),
  }),
  budget: z.object({
    allocatedBudget: nonNegNum,
    estimatedTotalCost: nonNegNum,
  }),
});

function formatTimestamp(iso?: string): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export default function FeasibilityPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  const activeRole = useGovernanceStore((s) => s.activeRole);
  const rights = useGovernanceStore(
    (s) => s.accessRights[s.activeRole].feasibility
  );
  const artifact = useGovernanceStore((s) => s.feasibilities[projectId]);

  const [viewingHistoryVersion, setViewingHistoryVersion] = useState<
    number | null
  >(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const form = useForm<FeasibilityAssessmentData>({
    resolver: zodResolver(feasibilitySchema),
    defaultValues: artifact?.data ?? DEFAULT_FEASIBILITY_DATA,
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors },
  } = form;

  // Keep form synced when switching projects or creating/bumping versions
  useEffect(() => {
    if (artifact) {
      reset(artifact.data);
    } else {
      reset(DEFAULT_FEASIBILITY_DATA);
    }
    setViewingHistoryVersion(null);
  }, [projectId, artifact?.version, artifact?.id, reset]); // eslint-disable-line react-hooks/exhaustive-deps

  const watched = useWatch({ control });
  const activeSnapshot =
    viewingHistoryVersion !== null
      ? artifact?.history.find((h) => h.version === viewingHistoryVersion)
      : null;

  const displayData: FeasibilityAssessmentData =
    activeSnapshot?.data ??
    ({
      ...DEFAULT_FEASIBILITY_DATA,
      ...watched,
      data: { ...DEFAULT_FEASIBILITY_DATA.data, ...(watched.data ?? {}) },
      timeline: {
        ...DEFAULT_FEASIBILITY_DATA.timeline,
        ...(watched.timeline ?? {}),
      },
      compute: {
        ...DEFAULT_FEASIBILITY_DATA.compute,
        ...(watched.compute ?? {}),
      },
      team: {
        requiredRoles:
          (watched.team?.requiredRoles as FeasibilityTeamRole[] | undefined) ??
          DEFAULT_FEASIBILITY_DATA.team.requiredRoles,
        availableRoles:
          (watched.team?.availableRoles as FeasibilityTeamRole[] | undefined) ??
          DEFAULT_FEASIBILITY_DATA.team.availableRoles,
      },
      budget: {
        ...DEFAULT_FEASIBILITY_DATA.budget,
        ...(watched.budget ?? {}),
      },
    } as FeasibilityAssessmentData);

  // Live scores (pure functions from src/lib/formulas.ts)
  const rowCompleteness = calculateCompleteness(
    Number(displayData.data.availableRows),
    Number(displayData.data.requiredRows)
  );
  const featureCompleteness = calculateCompleteness(
    Number(displayData.data.availableFeatures),
    Number(displayData.data.requiredFeatures)
  );
  const dataFeasibilityScore = calculateDataFeasibility(
    rowCompleteness,
    featureCompleteness,
    Number(displayData.data.qualityScore)
  );
  const timelineScore = calculateTimelineScore(
    Number(displayData.timeline.availableHrs),
    Number(displayData.timeline.requiredHrs)
  );
  const computeScore = calculateComputeScore(
    displayData.compute.trainingHardware,
    displayData.compute.availableHardware
  );
  const teamGap = calculateTeamGap(
    displayData.team.requiredRoles,
    displayData.team.availableRoles
  );
  const budgetScore = calculateBudgetScore(
    Number(displayData.budget.allocatedBudget),
    Number(displayData.budget.estimatedTotalCost)
  );
  const gateBlocked = isFeasibilityBlocked(displayData);

  // 1. Enforce View right
  if (!rights.view) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
          <Lock className="h-8 w-8 text-slate-400" />
          <h2 className="text-base font-semibold text-slate-900">
            Access Restricted
          </h2>
          <p className="max-w-md text-sm text-slate-500">
            Your active role (<strong>{activeRole}</strong>) does not have{" "}
            <strong>View</strong> rights for Feasibility Assessment. Update the
            Access-Rights Matrix under Roles or switch roles.
          </p>
        </CardContent>
      </Card>
    );
  }

  // 2. Empty state when no Feasibility Assessment exists yet
  if (!artifact) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Feasibility Assessment</CardTitle>
          <CardDescription>
            No Feasibility Assessment exists for this project yet.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {rights.create ? (
            <Button
              onClick={() => {
                governanceService.saveFeasibility(
                  projectId,
                  DEFAULT_FEASIBILITY_DATA,
                  "Draft"
                );
              }}
            >
              <Plus className="h-4 w-4" />
              Create Feasibility Assessment
            </Button>
          ) : (
            <div className="space-y-2">
              <Button
                disabled
                title={`Role "${activeRole}" lacks Create right on Feasibility Assessment`}
              >
                <Lock className="h-4 w-4" />
                Create Feasibility Assessment (No Create Right)
              </Button>
              <p className="text-xs text-slate-500">
                Active role <strong>{activeRole}</strong> does not have{" "}
                <strong>Create</strong> rights on Feasibility Assessment.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  const isHistoricalView = viewingHistoryVersion !== null;
  const isApprovedReadOnly = artifact.status === "Approved";
  const isFormDisabled =
    isHistoricalView || isApprovedReadOnly || !rights.edit;

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleSave = (nextStatus?: "Draft" | "Submitted") =>
    handleSubmit((values) => {
      if (isFormDisabled) return;
      governanceService.saveFeasibility(projectId, values, nextStatus);
      flashNotice(
        nextStatus === "Submitted"
          ? "Feasibility Assessment submitted."
          : "Draft saved."
      );
    });

  const handleGateChange = (
    field: "isWorthStarting" | "isMlApplicable",
    value: "Yes" | "No"
  ) => {
    if (isFormDisabled) return;
    setValue(field, value, { shouldDirty: true });
    // Persist gate choice immediately so ProjectStepper reflects lock state live
    const current = getValues();
    governanceService.saveFeasibility(projectId, {
      ...current,
      [field]: value,
    });
  };

  const toggleTeamRole = (
    field: "requiredRoles" | "availableRoles",
    role: FeasibilityTeamRole
  ) => {
    if (isFormDisabled) return;
    const current = getValues(`team.${field}`);
    const next = current.includes(role)
      ? current.filter((r) => r !== role)
      : [...current, role];
    setValue(`team.${field}`, next, { shouldDirty: true });
  };

  return (
    <div className="space-y-6">
      {/* Artifact Metadata Header */}
      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold">
                  Feasibility Assessment
                </h2>
                <Badge variant="outline" className="font-mono">
                  {artifact.id}
                </Badge>
                <Badge variant="secondary">
                  v{activeSnapshot ? activeSnapshot.version : artifact.version}
                  {isHistoricalView ? " (Read-only history)" : ""}
                </Badge>
                <Badge
                  variant={
                    gateBlocked
                      ? "destructive"
                      : (activeSnapshot?.status ?? artifact.status) ===
                          "Approved"
                        ? "success"
                        : (activeSnapshot?.status ?? artifact.status) ===
                            "Rejected"
                          ? "destructive"
                          : (activeSnapshot?.status ?? artifact.status) ===
                              "Submitted"
                            ? "info"
                            : "warning"
                  }
                >
                  {activeSnapshot?.status ?? artifact.status}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>
                  Upstream:{" "}
                  <strong className="font-mono text-slate-700">
                    {artifact.upstreamLinks
                      .map((l) => `${l.artifactType} ${l.artifactId}`)
                      .join(", ")}
                  </strong>
                </span>
                <span>
                  Created: {artifact.createdBy} ({formatTimestamp(artifact.createdAt)})
                </span>
                <span>
                  Edited: {artifact.editedBy} ({formatTimestamp(artifact.editedAt)})
                </span>
                {artifact.approvedBy && (
                  <span>
                    Approved: {artifact.approvedBy} (
                    {formatTimestamp(artifact.approvedAt)})
                  </span>
                )}
              </div>
            </div>

            {/* Action buttons gated by activeRole rights */}
            <div className="flex flex-wrap items-center gap-2">
              {!isHistoricalView && isApprovedReadOnly && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={!rights.edit}
                  title={
                    !rights.edit
                      ? `Role "${activeRole}" lacks Edit right`
                      : "Create a new editable version; current version stays read-only"
                  }
                  onClick={() => {
                    governanceService.createNewFeasibilityVersion(projectId);
                    flashNotice(
                      `Created v${artifact.version + 1} Draft. v${artifact.version} archived read-only.`
                    );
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
                    title={
                      !rights.edit
                        ? `Role "${activeRole}" lacks Edit right`
                        : undefined
                    }
                    onClick={handleSave("Draft")}
                  >
                    <Save className="h-4 w-4" />
                    Save Draft
                  </Button>
                  <Button
                    type="button"
                    disabled={!rights.edit}
                    title={
                      !rights.edit
                        ? `Role "${activeRole}" lacks Edit right`
                        : undefined
                    }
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
                      governanceService.updateFeasibilityStatus(
                        projectId,
                        "Approved"
                      );
                      flashNotice("Feasibility Assessment approved.");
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
                      governanceService.updateFeasibilityStatus(
                        projectId,
                        "Rejected"
                      );
                      flashNotice("Feasibility Assessment rejected.");
                    }}
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ReviewNote
              kind="note"
              question="Artifact statuses are currently set to Draft / Submitted / Approved / Rejected."
            />
            {!rights.edit && !isHistoricalView && (
              <Badge variant="outline" className="gap-1 text-slate-600">
                <Lock className="h-3 w-3" />
                Read-only for {activeRole}
              </Badge>
            )}
            {!rights.approve && (
              <Badge variant="outline" className="gap-1 text-slate-600">
                <Lock className="h-3 w-3" />
                Approval restricted for {activeRole}
              </Badge>
            )}
            {savedNotice && <Badge variant="success">{savedNotice}</Badge>}
          </div>

          {/* Version History Bar */}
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

      {/* Live Score Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">Data Feasibility</p>
            <p
              className="mt-1 text-2xl font-bold text-slate-900"
              data-testid="score-data"
            >
              {dataFeasibilityScore}%
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Row {Math.round(rowCompleteness)}% × Feat{" "}
              {Math.round(featureCompleteness)}% × Qual{" "}
              {Number(displayData.data.qualityScore) || 0}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">Timeline Score</p>
            <p
              className="mt-1 text-2xl font-bold text-slate-900"
              data-testid="score-timeline"
            >
              {timelineScore}%
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {displayData.timeline.availableHrs} /{" "}
              {displayData.timeline.requiredHrs} hrs
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">Compute Score</p>
            <p
              className="mt-1 text-2xl font-bold text-slate-900"
              data-testid="score-compute"
            >
              {computeScore}%
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Req: {displayData.compute.trainingHardware} · Avail:{" "}
              {displayData.compute.availableHardware}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">Team Coverage</p>
            <p
              className="mt-1 text-2xl font-bold text-slate-900"
              data-testid="score-team"
            >
              {teamGap.label}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {teamGap.missingRoles.length > 0
                ? teamGap.missingRoles.join(", ")
                : "All required roles available"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">Budget Score</p>
            <p
              className="mt-1 text-2xl font-bold text-slate-900"
              data-testid="score-budget"
            >
              {budgetScore}%
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              ${Number(displayData.budget.allocatedBudget).toLocaleString()} / $
              {Number(displayData.budget.estimatedTotalCost).toLocaleString()}
            </p>
          </CardContent>
        </Card>
      </div>

      <ReviewNote
        kind="question"
        question="What are the minimum passing scores for Data, Timeline, Compute, Team, and Budget?"
      />

      {/* Gate Questions */}
      <Card className={gateBlocked ? "border-red-300 bg-red-50/30" : undefined}>
        <CardHeader>
          <CardTitle>Feasibility Gate Questions</CardTitle>
          <CardDescription>
            Answering &ldquo;No&rdquo; to either question locks all subsequent
            project stages.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 rounded-md border border-slate-200 bg-white p-4">
              <Label className="text-sm font-semibold text-slate-900">
                Is the project worth starting?
              </Label>
              <div className="flex gap-4 pt-1">
                {YES_NO_OPTIONS.map((option) => (
                  <label
                    key={option}
                    className="inline-flex items-center gap-2 text-sm cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="isWorthStarting"
                      value={option}
                      checked={displayData.isWorthStarting === option}
                      disabled={isFormDisabled}
                      onChange={() =>
                        handleGateChange("isWorthStarting", option)
                      }
                      className="h-4 w-4 text-slate-900 focus:ring-slate-900"
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2 rounded-md border border-slate-200 bg-white p-4">
              <Label className="text-sm font-semibold text-slate-900">
                Is ML applicable to this project/business?
              </Label>
              <div className="flex gap-4 pt-1">
                {YES_NO_OPTIONS.map((option) => (
                  <label
                    key={option}
                    className="inline-flex items-center gap-2 text-sm cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="isMlApplicable"
                      value={option}
                      checked={displayData.isMlApplicable === option}
                      disabled={isFormDisabled}
                      onChange={() =>
                        handleGateChange("isMlApplicable", option)
                      }
                      className="h-4 w-4 text-slate-900 focus:ring-slate-900"
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {gateBlocked && (
            <div className="flex items-start gap-2.5 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <div>
                <p className="font-semibold">
                  All later stages are locked because at least one gate question
                  is &ldquo;No&rdquo;.
                </p>
                <p className="text-xs text-red-700">
                  Business Story Case, Governance Setup, and all downstream
                  stages cannot be opened while blocked.
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <ReviewNote
              kind="note"
              question='Any single "No" currently locks all later stages.'
            />
            <ReviewNote
              kind="question"
              question="What should the rejection workflow be when feasibility is blocked?"
            />
          </div>
        </CardContent>
      </Card>

      {/* Report Mode: Upload OR Auto-Generate */}
      <Card>
        <CardHeader>
          <CardTitle>Feasibility Report</CardTitle>
          <CardDescription>
            Upload an existing feasibility report or auto-generate one from the
            sections below.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="radio"
                value="auto-generate"
                checked={displayData.reportMode === "auto-generate"}
                disabled={isFormDisabled}
                onChange={() => setValue("reportMode", "auto-generate")}
                className="h-4 w-4"
              />
              <FileText className="h-4 w-4 text-slate-500" />
              Auto-generate from sections below
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="radio"
                value="upload"
                checked={displayData.reportMode === "upload"}
                disabled={isFormDisabled}
                onChange={() => setValue("reportMode", "upload")}
                className="h-4 w-4"
              />
              <Upload className="h-4 w-4 text-slate-500" />
              Upload feasibility report
            </label>
          </div>

          {displayData.reportMode === "upload" ? (
            <div className="space-y-2 rounded-md border border-dashed border-slate-300 bg-slate-50 p-4">
              <Label htmlFor="feasibility-file">
                Feasibility Report File
              </Label>
              <Input
                id="feasibility-file"
                type="file"
                disabled={isFormDisabled}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  setValue("uploadedReportFileName", file ? file.name : "");
                }}
              />
              {displayData.uploadedReportFileName && (
                <p className="text-xs text-slate-600">
                  Attached file:{" "}
                  <strong className="font-mono">
                    {displayData.uploadedReportFileName}
                  </strong>
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-md border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-1.5">
              <p className="font-semibold text-slate-900">
                Auto-Generated Feasibility Summary (Live Preview)
              </p>
              <p>
                Gate Decision:{" "}
                <strong>
                  {gateBlocked
                    ? "BLOCKED (No on gate question)"
                    : "GO (Worth starting & ML applicable)"}
                </strong>
              </p>
              <p>
                Data Feasibility: <strong>{dataFeasibilityScore}%</strong> (Row{" "}
                {Math.round(rowCompleteness)}%, Feature{" "}
                {Math.round(featureCompleteness)}%, Quality{" "}
                {displayData.data.qualityScore}%, Privacy:{" "}
                {displayData.data.privacyClearance}) · Timeline:{" "}
                <strong>{timelineScore}%</strong> · Compute:{" "}
                <strong>{computeScore}%</strong> ({displayData.compute.availabilityStatus}) · Team:{" "}
                <strong>{teamGap.label}</strong> · Budget:{" "}
                <strong>{budgetScore}%</strong>
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Section: Data */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Data</CardTitle>
            <CardDescription>
              Data feasibility = row completeness × feature completeness ×
              quality score.
            </CardDescription>
          </div>
          <Badge variant="info" className="text-sm">
            Data Feasibility: {dataFeasibilityScore}%
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="data-req-rows">Required Rows (estimated)</Label>
              <Input
                id="data-req-rows"
                type="number"
                min={0}
                disabled={isFormDisabled}
                {...register("data.requiredRows")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="data-avail-rows">Available Rows (actual)</Label>
              <Input
                id="data-avail-rows"
                type="number"
                min={0}
                disabled={isFormDisabled}
                {...register("data.availableRows")}
              />
              <p className="text-xs text-slate-500">
                Row completeness: <strong>{Math.round(rowCompleteness)}%</strong>
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="data-req-features">
                Required Features (estimated)
              </Label>
              <Input
                id="data-req-features"
                type="number"
                min={0}
                disabled={isFormDisabled}
                {...register("data.requiredFeatures")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="data-avail-features">
                Available Features (actual)
              </Label>
              <Input
                id="data-avail-features"
                type="number"
                min={0}
                disabled={isFormDisabled}
                {...register("data.availableFeatures")}
              />
              <p className="text-xs text-slate-500">
                Feature completeness:{" "}
                <strong>{Math.round(featureCompleteness)}%</strong>
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="data-size-val">Dataset Size</Label>
              <div className="flex gap-2">
                <Input
                  id="data-size-val"
                  type="number"
                  min={0}
                  disabled={isFormDisabled}
                  {...register("data.datasetSizeValue")}
                />
                <Select
                  aria-label="Dataset size unit"
                  disabled={isFormDisabled}
                  className="w-24"
                  {...register("data.datasetSizeUnit")}
                >
                  {DATASET_SIZE_UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="data-labeling">Labeling Status</Label>
              <Select
                id="data-labeling"
                disabled={isFormDisabled}
                {...register("data.labelingStatus")}
              >
                {LABELING_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="data-quality">Quality Score (%)</Label>
              <Input
                id="data-quality"
                type="number"
                min={0}
                max={100}
                disabled={isFormDisabled}
                {...register("data.qualityScore")}
              />
              {errors.data?.qualityScore && (
                <p className="text-xs text-red-600">
                  {errors.data.qualityScore.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="data-source">Source Accessibility</Label>
              <Select
                id="data-source"
                disabled={isFormDisabled}
                {...register("data.sourceAccessibility")}
              >
                {SOURCE_ACCESSIBILITY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="data-effort">Labeling Effort (hrs)</Label>
              <Input
                id="data-effort"
                type="number"
                min={0}
                disabled={isFormDisabled}
                {...register("data.labelingEffortHrs")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="data-annotators">
                Number of Annotators (supervised)
              </Label>
              <Input
                id="data-annotators"
                type="number"
                min={0}
                disabled={isFormDisabled}
                {...register("data.annotatorCount")}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="data-privacy">Privacy / Consent Clearance</Label>
              <Select
                id="data-privacy"
                disabled={isFormDisabled}
                {...register("data.privacyClearance")}
              >
                {PRIVACY_CLEARANCE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <ReviewNote
            kind="note"
            question="Row completeness and feature completeness are capped at 100%."
          />
        </CardContent>
      </Card>

      {/* Section: Timeline */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Timeline</CardTitle>
            <CardDescription>
              Score = min(100, available ÷ required × 100).
            </CardDescription>
          </div>
          <Badge variant="info" className="text-sm">
            Timeline Score: {timelineScore}%
          </Badge>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="timeline-req">Required Hours</Label>
              <Input
                id="timeline-req"
                type="number"
                min={0}
                disabled={isFormDisabled}
                {...register("timeline.requiredHrs")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="timeline-avail">Available Hours</Label>
              <Input
                id="timeline-avail"
                type="number"
                min={0}
                disabled={isFormDisabled}
                {...register("timeline.availableHrs")}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Section: Compute */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Compute</CardTitle>
            <CardDescription>
              Ranking: A100 &gt; V100 &gt; T4. Meets requirement = 100%, lower
              hardware = 60%, none = 0%.
            </CardDescription>
          </div>
          <Badge variant="info" className="text-sm">
            Compute Score: {computeScore}%
          </Badge>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Training */}
          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-slate-800">Training</h4>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="compute-train-hw">Hardware</Label>
                <Select
                  id="compute-train-hw"
                  disabled={isFormDisabled}
                  {...register("compute.trainingHardware")}
                >
                  {TRAINING_HARDWARE_OPTIONS.map((hw) => (
                    <option key={hw} value={hw}>
                      {hw}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="compute-train-units">Units</Label>
                <Select
                  id="compute-train-units"
                  disabled={isFormDisabled}
                  {...register("compute.trainingUnits")}
                >
                  {COMPUTE_UNITS_OPTIONS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="compute-train-hrs">Hours</Label>
                <Select
                  id="compute-train-hrs"
                  disabled={isFormDisabled}
                  {...register("compute.trainingHours")}
                >
                  {COMPUTE_HOURS_OPTIONS.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </div>

          {/* Inference */}
          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-slate-800">Inference</h4>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="compute-inf-hw">Hardware</Label>
                <Select
                  id="compute-inf-hw"
                  disabled={isFormDisabled}
                  {...register("compute.inferenceHardware")}
                >
                  {INFERENCE_HARDWARE_OPTIONS.map((hw) => (
                    <option key={hw} value={hw}>
                      {hw}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="compute-inf-mode">Mode</Label>
                <Select
                  id="compute-inf-mode"
                  disabled={isFormDisabled}
                  {...register("compute.inferenceMode")}
                >
                  {INFERENCE_MODE_OPTIONS.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </div>

          {/* Available */}
          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-slate-800">Available</h4>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="compute-avail-hw">Hardware</Label>
                <Select
                  id="compute-avail-hw"
                  disabled={isFormDisabled}
                  {...register("compute.availableHardware")}
                >
                  {AVAILABLE_HARDWARE_OPTIONS.map((hw) => (
                    <option key={hw} value={hw}>
                      {hw}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="compute-avail-units">Units</Label>
                <Select
                  id="compute-avail-units"
                  disabled={isFormDisabled}
                  {...register("compute.availableUnits")}
                >
                  {COMPUTE_UNITS_OPTIONS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="compute-avail-hrs">Hours</Label>
                <Select
                  id="compute-avail-hrs"
                  disabled={isFormDisabled}
                  {...register("compute.availableHours")}
                >
                  {COMPUTE_HOURS_OPTIONS.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="compute-avail-status">Status</Label>
                <Select
                  id="compute-avail-status"
                  disabled={isFormDisabled}
                  {...register("compute.availabilityStatus")}
                >
                  {COMPUTE_AVAILABILITY_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <ReviewNote
              kind="question"
              question="Should lower hardware (e.g. needs A100, has V100) score 60%, and how should TPU / CPU cluster be ranked?"
            />
            <ReviewNote
              kind="question"
              question="How should unit or hour shortfalls affect the Compute score?"
            />
          </div>
        </CardContent>
      </Card>

      {/* Section: Team */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Team</CardTitle>
            <CardDescription>
              Select required roles and available roles to identify staffing
              gaps.
            </CardDescription>
          </div>
          <Badge
            variant={teamGap.missingCount === 0 ? "success" : "warning"}
            className="text-sm"
          >
            {teamGap.label}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-slate-800">
                Required Roles
              </Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {FEASIBILITY_TEAM_ROLES.map((role) => (
                  <label
                    key={`req-${role}`}
                    className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={displayData.team.requiredRoles.includes(role)}
                      disabled={isFormDisabled}
                      onChange={() => toggleTeamRole("requiredRoles", role)}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    <span>{role}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-semibold text-slate-800">
                Available Roles
              </Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {FEASIBILITY_TEAM_ROLES.map((role) => (
                  <label
                    key={`avail-${role}`}
                    className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={displayData.team.availableRoles.includes(role)}
                      disabled={isFormDisabled}
                      onChange={() => toggleTeamRole("availableRoles", role)}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    <span>{role}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <ReviewNote
            kind="question"
            question="Should Team also display a percentage score, or only 'X of Y missing'?"
          />
        </CardContent>
      </Card>

      {/* Section: Budget */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Budget</CardTitle>
            <CardDescription>
              Score = allocated ÷ estimated × 100, max 100%.
            </CardDescription>
          </div>
          <Badge variant="info" className="text-sm">
            Budget Score: {budgetScore}%
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="budget-allocated">Total Allocated ($)</Label>
              <Input
                id="budget-allocated"
                type="number"
                min={0}
                disabled={isFormDisabled}
                {...register("budget.allocatedBudget")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="budget-estimated">Estimated Total Cost ($)</Label>
              <Input
                id="budget-estimated"
                type="number"
                min={0}
                disabled={isFormDisabled}
                {...register("budget.estimatedTotalCost")}
              />
            </div>
          </div>

          <ReviewNote
            kind="note"
            question="Budget score is capped at 100% when allocated exceeds estimated cost."
          />
        </CardContent>
      </Card>
    </div>
  );
}

