"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import {
  CheckCircle2,
  History,
  Leaf,
  Lock,
  Plus,
  Save,
  Send,
  XCircle,
} from "lucide-react";
import {
  ALGORITHMS_BY_PROBLEM_TYPE,
  CARBON_COMPUTE_TARGET_OPTIONS,
  CARBON_HARDWARE_OPTIONS,
  GRID_INTENSITY_OPTIONS,
  INPUT_OUTPUT_OPTIONS,
  LEARNING_TYPES_BY_VARIANT,
  ML_VARIANT_OPTIONS,
  PROBLEM_TYPES_BY_LEARNING_TYPE,
  type MlVariantOption,
} from "@/lib/constants";
import {
  calculateTrainingCo2eKg,
  calculateTrainingEnergyKwh,
  computeProjectStageGates,
} from "@/lib/formulas";
import {
  DEFAULT_PROBLEM_ANALYSIS_DATA,
  useGovernanceStore,
} from "@/store/useGovernanceStore";
import { governanceService } from "@/services/governanceService";
import type { ProblemAnalysisData } from "@/types/governance";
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

export default function ProblemAnalysisPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  const activeRole = useGovernanceStore((s) => s.activeRole);
  const rights = useGovernanceStore(
    (s) => s.accessRights[s.activeRole].problem_analysis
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
  const artifact = useGovernanceStore((s) => s.problemAnalyses[projectId]);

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

  const gates = computeProjectStageGates({
    hasProject: Boolean(project),
    feasibility: feasibility
      ? { data: feasibility.data, status: feasibility.status }
      : undefined,
    businessStoryComplete,
    governanceSetupComplete,
  });

  const initialDefaults: ProblemAnalysisData = artifact?.data ?? {
    ...DEFAULT_PROBLEM_ANALYSIS_DATA,
    businessStoryId: businessStories[0]?.id ?? "",
  };

  const form = useForm<ProblemAnalysisData>({
    defaultValues: initialDefaults,
  });

  const { register, control, handleSubmit, reset, setValue, getValues } = form;

  useEffect(() => {
    if (artifact) {
      reset(artifact.data);
    } else {
      reset({
        ...DEFAULT_PROBLEM_ANALYSIS_DATA,
        businessStoryId: businessStories[0]?.id ?? "",
      });
    }
    setViewingHistoryVersion(null);
  }, [projectId, artifact?.id, artifact?.version, reset]); // eslint-disable-line react-hooks/exhaustive-deps

  const watched = useWatch({ control });
  const activeSnapshot =
    viewingHistoryVersion !== null
      ? artifact?.history.find((h) => h.version === viewingHistoryVersion)
      : null;

  const displayData: ProblemAnalysisData =
    activeSnapshot?.data ??
    ({
      ...DEFAULT_PROBLEM_ANALYSIS_DATA,
      ...watched,
      algorithms: (watched.algorithms as string[] | undefined) ?? [],
      carbonEstimate: {
        ...DEFAULT_PROBLEM_ANALYSIS_DATA.carbonEstimate,
        ...(watched.carbonEstimate ?? {}),
      },
    } as ProblemAnalysisData);

  // Live carbon estimate (pure formulas)
  const energyKwh = calculateTrainingEnergyKwh(
    Number(displayData.carbonEstimate.powerPerUnitKw),
    Number(displayData.carbonEstimate.units),
    Number(displayData.carbonEstimate.runtimeHrs),
    Number(displayData.carbonEstimate.pue)
  );
  const co2eKg = calculateTrainingCo2eKg(
    energyKwh,
    Number(displayData.carbonEstimate.gridIntensity)
  );

  // Stage gate check: requires BOTH Business Story AND Governance Setup
  if (!gates.problem_analysis.unlocked) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
          <Lock className="h-8 w-8 text-red-500" />
          <h2 className="text-base font-semibold text-slate-900">
            Problem Analysis Locked
          </h2>
          <p className="max-w-md text-sm text-slate-500">
            {gates.problem_analysis.reason}
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2 text-xs">
            <Badge variant={businessStoryComplete ? "success" : "warning"}>
              Business Story Case:{" "}
              {businessStoryComplete ? "Complete" : "Incomplete"}
            </Badge>
            <Badge variant={governanceSetupComplete ? "success" : "warning"}>
              Governance Setup:{" "}
              {governanceSetupComplete ? "Complete" : "Incomplete"}
            </Badge>
          </div>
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
            <strong>View</strong> rights for Problem Analysis.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!artifact) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Problem Analysis</CardTitle>
          <CardDescription>
            Both Business Story Case and Governance Setup are complete. Start
            Problem Analysis to define the ML formulation and training carbon
            estimate.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {rights.create ? (
            <Button
              onClick={() =>
                governanceService.saveProblemAnalysis(
                  projectId,
                  {
                    ...DEFAULT_PROBLEM_ANALYSIS_DATA,
                    businessStoryId: businessStories[0]?.id ?? "",
                  },
                  "Draft"
                )
              }
            >
              <Plus className="h-4 w-4" />
              Create Problem Analysis
            </Button>
          ) : (
            <Button
              disabled
              title={`Role "${activeRole}" lacks Create right on Problem Analysis`}
            >
              <Lock className="h-4 w-4" />
              Create Problem Analysis (No Create Right)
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
      governanceService.saveProblemAnalysis(
        projectId,
        {
          ...values,
          carbonEstimate: {
            ...values.carbonEstimate,
            units: Number(values.carbonEstimate.units),
            powerPerUnitKw: Number(values.carbonEstimate.powerPerUnitKw),
            runtimeHrs: Number(values.carbonEstimate.runtimeHrs),
            pue: Number(values.carbonEstimate.pue),
            gridIntensity: Number(values.carbonEstimate.gridIntensity),
          },
        },
        nextStatus
      );
      flashNotice(
        nextStatus === "Submitted"
          ? "Problem Analysis submitted."
          : "Problem Analysis draft saved."
      );
    });

  // Cascading dropdown options & reset handlers
  const availableLearningTypes =
    LEARNING_TYPES_BY_VARIANT[displayData.mlVariant] ?? [];
  const availableProblemTypes = displayData.learningType
    ? (PROBLEM_TYPES_BY_LEARNING_TYPE[displayData.learningType] ?? [])
    : [];
  const availableAlgorithms = displayData.problemType
    ? (ALGORITHMS_BY_PROBLEM_TYPE[displayData.problemType] ?? [])
    : [];

  const handleVariantChange = (nextVariant: MlVariantOption) => {
    setValue("mlVariant", nextVariant, { shouldDirty: true });
    // Reset all dependent children when parent changes
    setValue("learningType", "", { shouldDirty: true });
    setValue("problemType", "", { shouldDirty: true });
    setValue("algorithms", [], { shouldDirty: true });
  };

  const handleLearningTypeChange = (nextLearning: string) => {
    setValue("learningType", nextLearning, { shouldDirty: true });
    // Reset dependent children when parent changes
    setValue("problemType", "", { shouldDirty: true });
    setValue("algorithms", [], { shouldDirty: true });
  };

  const handleProblemTypeChange = (nextProblem: string) => {
    setValue("problemType", nextProblem, { shouldDirty: true });
    // Reset dependent algorithms when parent changes
    setValue("algorithms", [], { shouldDirty: true });
  };

  const toggleAlgorithm = (algo: string) => {
    if (isFormDisabled) return;
    const current = getValues("algorithms");
    const next = current.includes(algo)
      ? current.filter((a) => a !== algo)
      : [...current, algo];
    setValue("algorithms", next, { shouldDirty: true });
  };

  return (
    <div className="space-y-6">
      {/* Artifact Metadata Header */}
      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold">Problem Analysis</h2>
                <Badge variant="outline" className="font-mono">
                  {artifact.id}
                </Badge>
                <Badge variant="secondary">
                  v{activeSnapshot ? activeSnapshot.version : artifact.version}
                  {isHistoricalView ? " (Read-only history)" : ""}
                </Badge>
                <Badge
                  variant={
                    (activeSnapshot?.status ?? artifact.status) === "Approved"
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
                {artifact.approvedBy && (
                  <span>
                    Approved: {artifact.approvedBy} (
                    {formatTimestamp(artifact.approvedAt)})
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isHistoricalView && isApprovedReadOnly && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={!rights.edit}
                  onClick={() => {
                    governanceService.createNewProblemAnalysisVersion(
                      projectId
                    );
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
                      governanceService.updateProblemAnalysisStatus(
                        projectId,
                        "Approved"
                      );
                      flashNotice("Problem Analysis approved.");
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
                      governanceService.updateProblemAnalysisStatus(
                        projectId,
                        "Rejected"
                      );
                      flashNotice("Problem Analysis rejected.");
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

      {/* ML Problem Formulation */}
      <Card>
        <CardHeader>
          <CardTitle>ML Problem Formulation</CardTitle>
          <CardDescription>
            Learning type, problem type, and algorithms depend on earlier
            choices and reset whenever a parent selection changes.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pa-br">Associated Business Story Case</Label>
              <Select
                id="pa-br"
                disabled={isFormDisabled}
                {...register("businessStoryId")}
              >
                <option value="">Select Business Story Case</option>
                {businessStories.map((br) => (
                  <option key={br.id} value={br.id}>
                    {br.id} (v{br.version} — {br.status})
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pa-io">Input / Output</Label>
              <Select
                id="pa-io"
                disabled={isFormDisabled}
                {...register("inputOutput")}
              >
                {INPUT_OUTPUT_OPTIONS.map((io) => (
                  <option key={io} value={io}>
                    {io}
                  </option>
                ))}
              </Select>
            </div>

            {displayData.inputOutput === "Other" && (
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="pa-io-other">Other Input / Output</Label>
                <Input
                  id="pa-io-other"
                  placeholder="Specify input → output modality"
                  disabled={isFormDisabled}
                  {...register("inputOutputOther")}
                />
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {/* ML Variant */}
            <div className="space-y-1.5">
              <Label htmlFor="pa-variant">ML Variant</Label>
              <Select
                id="pa-variant"
                disabled={isFormDisabled}
                value={displayData.mlVariant}
                onChange={(e) =>
                  handleVariantChange(e.target.value as MlVariantOption)
                }
              >
                {ML_VARIANT_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </Select>
            </div>

            {/* Learning Type (depends on ML Variant) */}
            <div className="space-y-1.5">
              <Label htmlFor="pa-learning">Learning Type</Label>
              <Select
                id="pa-learning"
                disabled={isFormDisabled || availableLearningTypes.length === 0}
                value={displayData.learningType}
                onChange={(e) => handleLearningTypeChange(e.target.value)}
              >
                <option value="">
                  {availableLearningTypes.length === 0
                    ? "Not applicable for this variant"
                    : "Select Learning Type"}
                </option>
                {availableLearningTypes.map((lt) => (
                  <option key={lt} value={lt}>
                    {lt}
                  </option>
                ))}
              </Select>
              {availableLearningTypes.length === 0 && (
                <ReviewNote
                  kind="question"
                  question={`Which learning types should be listed for "${displayData.mlVariant}"?`}
                />
              )}
            </div>

            {/* Problem Type (depends on Learning Type) */}
            <div className="space-y-1.5">
              <Label htmlFor="pa-problem-type">Problem Type</Label>
              <Select
                id="pa-problem-type"
                disabled={isFormDisabled || availableProblemTypes.length === 0}
                value={displayData.problemType}
                onChange={(e) => handleProblemTypeChange(e.target.value)}
              >
                <option value="">
                  {availableProblemTypes.length === 0
                    ? "Select a Learning Type first"
                    : "Select Problem Type"}
                </option>
                {availableProblemTypes.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Algorithms (depends on Problem Type) */}
          <div className="space-y-2">
            <Label>Algorithms</Label>
            {availableAlgorithms.length > 0 ? (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {availableAlgorithms.map((algo) => (
                  <label
                    key={algo}
                    className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={displayData.algorithms.includes(algo)}
                      disabled={isFormDisabled}
                      onChange={() => toggleAlgorithm(algo)}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    <span>{algo}</span>
                  </label>
                ))}
              </div>
            ) : displayData.problemType ? (
              <ReviewNote
                kind="question"
                question={`Which algorithms should be listed for "${displayData.problemType}"?`}
              />
            ) : (
              <p className="text-xs text-slate-500">
                Select a Problem Type to choose candidate algorithms.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Carbon Estimate per Training Cycle */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Leaf className="h-4 w-4 text-emerald-600" />
              Carbon Estimate per Training Cycle
            </CardTitle>
            <CardDescription>
              Energy (kWh) = power × units × hours × PUE; CO2e (kg) = energy ×
              grid intensity.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info" className="text-sm" data-testid="carbon-energy">
              Energy: {energyKwh} kWh
            </Badge>
            <Badge
              variant="success"
              className="text-sm"
              data-testid="carbon-co2e"
            >
              CO2e: {co2eKg} kg
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="carbon-target">Compute Target</Label>
              <Select
                id="carbon-target"
                disabled={isFormDisabled}
                {...register("carbonEstimate.computeTarget")}
              >
                {CARBON_COMPUTE_TARGET_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="carbon-hw">Hardware</Label>
              <Select
                id="carbon-hw"
                disabled={isFormDisabled}
                {...register("carbonEstimate.hardware")}
              >
                {CARBON_HARDWARE_OPTIONS.map((hw) => (
                  <option key={hw} value={hw}>
                    {hw}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="carbon-units">Number of Units</Label>
              <Input
                id="carbon-units"
                type="number"
                step="any"
                min={0}
                disabled={isFormDisabled}
                {...register("carbonEstimate.units", { valueAsNumber: true })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="carbon-power">Power per Unit (kW)</Label>
              <Input
                id="carbon-power"
                type="number"
                step="any"
                min={0}
                disabled={isFormDisabled}
                {...register("carbonEstimate.powerPerUnitKw", {
                  valueAsNumber: true,
                })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="carbon-runtime">Runtime (hrs)</Label>
              <Input
                id="carbon-runtime"
                type="number"
                step="any"
                min={0}
                disabled={isFormDisabled}
                {...register("carbonEstimate.runtimeHrs", {
                  valueAsNumber: true,
                })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="carbon-pue">PUE</Label>
              <Input
                id="carbon-pue"
                type="number"
                step="any"
                min={0}
                disabled={isFormDisabled}
                {...register("carbonEstimate.pue", { valueAsNumber: true })}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="carbon-intensity">
                Grid Intensity (kg CO2e/kWh)
              </Label>
              <Select
                id="carbon-intensity"
                disabled={isFormDisabled}
                value={String(displayData.carbonEstimate.gridIntensity)}
                onChange={(e) =>
                  setValue(
                    "carbonEstimate.gridIntensity",
                    Number(e.target.value),
                    { shouldDirty: true }
                  )
                }
              >
                {GRID_INTENSITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={String(opt.value)}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

