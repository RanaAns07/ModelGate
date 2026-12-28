"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import {
  CheckCircle2,
  History,
  Leaf,
  Link2,
  Lock,
  Plus,
  Save,
  Send,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import {
  EXPERIMENTATION_MODES,
  SUSTAINABILITY_INPUT_MODES,
  TRAINED_MODEL_SOURCE_MODES,
} from "@/lib/constants";
import { computeProjectStageGates } from "@/lib/formulas";
import {
  createDefaultModelStoryData,
  useGovernanceStore,
} from "@/store/useGovernanceStore";
import { governanceService } from "@/services/governanceService";
import type { ModelStoryData } from "@/types/governance";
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

export default function ModelStoryPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  const activeRole = useGovernanceStore((s) => s.activeRole);
  const rights = useGovernanceStore(
    (s) => s.accessRights[s.activeRole].model_story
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

  const [selectedId, setSelectedId] = useState<string | null>(
    modelStories[0]?.id ?? null
  );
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

  const gates = computeProjectStageGates({
    hasProject: Boolean(project),
    feasibility: feasibility
      ? { data: feasibility.data, status: feasibility.status }
      : undefined,
    businessStoryComplete,
    governanceSetupComplete,
    problemAnalysisComplete,
    dataStoryComplete,
  });

  const activeStory =
    modelStories.find((m) => m.id === selectedId) ?? modelStories[0] ?? null;

  const problemAnalysisAlgorithms = problemAnalysis?.data.algorithms ?? [];

  const form = useForm<ModelStoryData>({
    defaultValues: activeStory?.data ?? createDefaultModelStoryData(),
  });

  const { register, control, handleSubmit, reset, setValue, getValues } = form;
  const { fields: hpFields, append, remove } = useFieldArray({
    control,
    name: "hyperparameters",
  });

  useEffect(() => {
    if (activeStory) {
      setSelectedId(activeStory.id);
      reset(activeStory.data);
    } else {
      reset(createDefaultModelStoryData());
    }
    setViewingHistoryVersion(null);
  }, [projectId, activeStory?.id, activeStory?.version, reset]); // eslint-disable-line react-hooks/exhaustive-deps

  const watched = useWatch({ control });
  const activeSnapshot =
    viewingHistoryVersion !== null
      ? activeStory?.history.find((h) => h.version === viewingHistoryVersion)
      : null;

  const displayData: ModelStoryData =
    activeSnapshot?.data ??
    ({
      ...createDefaultModelStoryData(),
      ...watched,
      dataStoryIds: (watched.dataStoryIds as string[] | undefined) ?? [],
      algorithms: (watched.algorithms as string[] | undefined) ?? [],
      hyperparameters:
        (watched.hyperparameters as
          | ModelStoryData["hyperparameters"]
          | undefined) ?? [],
    } as ModelStoryData);

  // Stage gate check
  if (!gates.model_story.unlocked) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
          <Lock className="h-8 w-8 text-red-500" />
          <h2 className="text-base font-semibold text-slate-900">
            Model Story Case Locked
          </h2>
          <p className="max-w-md text-sm text-slate-500">
            {gates.model_story.reason}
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
            <strong>View</strong> rights for Model Story Case.
          </p>
        </CardContent>
      </Card>
    );
  }

  const handleCreate = () => {
    if (!rights.create) return;
    const created = governanceService.createModelStory(projectId);
    setSelectedId(created.id);
  };

  if (!activeStory) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Model Story Case</CardTitle>
          <CardDescription>
            No Model Story Cases exist yet. Create MC1 to link Business Story,
            Data Story Cases, algorithms from Problem Analysis, and training
            details.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {rights.create ? (
            <Button onClick={handleCreate}>
              <Plus className="h-4 w-4" />
              Create Model Story Case
            </Button>
          ) : (
            <Button
              disabled
              title={`Role "${activeRole}" lacks Create right on Model Story Case`}
            >
              <Lock className="h-4 w-4" />
              Create Model Story Case (No Create Right)
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  const isHistoricalView = viewingHistoryVersion !== null;
  const isApprovedReadOnly = activeStory.status === "Approved";
  const isFormDisabled = isHistoricalView || isApprovedReadOnly || !rights.edit;

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleSave = (nextStatus?: "Draft" | "Submitted") =>
    handleSubmit((values) => {
      if (isFormDisabled) return;
      governanceService.saveModelStory(
        projectId,
        activeStory.id,
        {
          ...values,
          durationHrs: Number(values.durationHrs),
          energyKwh: Number(values.energyKwh),
          co2eKg: Number(values.co2eKg),
        },
        nextStatus
      );
      flashNotice(
        nextStatus === "Submitted"
          ? `${activeStory.id} submitted.`
          : `${activeStory.id} draft saved.`
      );
    });

  const toggleDataStory = (dcId: string) => {
    if (isFormDisabled) return;
    const current = getValues("dataStoryIds");
    const next = current.includes(dcId)
      ? current.filter((id) => id !== dcId)
      : [...current, dcId];
    setValue("dataStoryIds", next, { shouldDirty: true });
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
      {/* Selector bar for multiple MCs (MC1, MC2...) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 uppercase">
            Model Story Cases:
          </span>
          {modelStories.map((mc) => (
            <Button
              key={mc.id}
              type="button"
              size="sm"
              variant={mc.id === activeStory.id ? "default" : "outline"}
              onClick={() => setSelectedId(mc.id)}
            >
              {mc.id} ({mc.status})
            </Button>
          ))}
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!rights.create}
          onClick={handleCreate}
        >
          <Plus className="h-3.5 w-3.5" />
          New MC
        </Button>
      </div>

      {/* Artifact Metadata Header */}
      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold">Model Story Case</h2>
                <Badge variant="outline" className="font-mono">
                  {activeStory.id}
                </Badge>
                <Badge variant="secondary">
                  v{activeSnapshot ? activeSnapshot.version : activeStory.version}
                  {isHistoricalView ? " (Read-only history)" : ""}
                </Badge>
                <Badge
                  variant={
                    (activeSnapshot?.status ?? activeStory.status) === "Approved"
                      ? "success"
                      : (activeSnapshot?.status ?? activeStory.status) ===
                          "Rejected"
                        ? "destructive"
                        : (activeSnapshot?.status ?? activeStory.status) ===
                            "Submitted"
                          ? "info"
                          : "warning"
                  }
                >
                  {activeSnapshot?.status ?? activeStory.status}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>
                  Upstream:{" "}
                  <strong className="font-mono text-slate-700">
                    {activeStory.upstreamLinks
                      .map(
                        (l) =>
                          `${l.artifactType} ${l.artifactId}${l.version ? ` v${l.version}` : ""}`
                      )
                      .join(", ") || "—"}
                  </strong>
                </span>
                <span>
                  Created: {activeStory.createdBy} (
                  {formatTimestamp(activeStory.createdAt)})
                </span>
                <span>
                  Edited: {activeStory.editedBy} (
                  {formatTimestamp(activeStory.editedAt)})
                </span>
                {activeStory.approvedBy && (
                  <span>
                    Approved: {activeStory.approvedBy} (
                    {formatTimestamp(activeStory.approvedAt)})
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
                    governanceService.createNewModelStoryVersion(
                      projectId,
                      activeStory.id
                    );
                    flashNotice(
                      `Created v${activeStory.version + 1} Draft. v${activeStory.version} archived read-only.`
                    );
                  }}
                >
                  Edit (Create v{activeStory.version + 1})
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
                    disabled={activeStory.status === "Approved"}
                    onClick={() => {
                      governanceService.updateModelStoryStatus(
                        projectId,
                        activeStory.id,
                        "Approved"
                      );
                      flashNotice(`${activeStory.id} approved.`);
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={activeStory.status === "Rejected"}
                    onClick={() => {
                      governanceService.updateModelStoryStatus(
                        projectId,
                        activeStory.id,
                        "Rejected"
                      );
                      flashNotice(`${activeStory.id} rejected.`);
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

          {activeStory.history.length > 0 && (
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
                v{activeStory.version} ({activeStory.status})
              </Button>
              {activeStory.history.map((snap) => (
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

      {/* Upstream Links: One Business Case (Radio) + Data Cases (Multi) */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Business Story Case (Select One)</CardTitle>
            <CardDescription>
              Radio selection of the governing Business Story Case.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {businessStories.length === 0 ? (
              <p className="text-sm text-slate-500">
                No Business Story Cases available.
              </p>
            ) : (
              businessStories.map((br) => (
                <label
                  key={br.id}
                  className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50"
                >
                  <input
                    type="radio"
                    name="model-business-story"
                    value={br.id}
                    checked={displayData.businessStoryId === br.id}
                    disabled={isFormDisabled}
                    onChange={() =>
                      setValue("businessStoryId", br.id, { shouldDirty: true })
                    }
                    className="h-4 w-4"
                  />
                  <span className="font-mono font-medium">{br.id}</span>
                  <Badge variant="outline" className="ml-auto text-xs">
                    v{br.version} · {br.status}
                  </Badge>
                </label>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Data Story Cases (Multi-Select)</CardTitle>
            <CardDescription>
              Select all datasets used to train/evaluate this model.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {dataStories.length === 0 ? (
              <p className="text-sm text-slate-500">
                No Data Story Cases available.
              </p>
            ) : (
              dataStories.map((dc) => (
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
                  <span className="text-xs text-slate-500">
                    ({dc.data.dataType}, {dc.data.splitTrain}/
                    {dc.data.splitTest}/{dc.data.splitVal})
                  </span>
                  <Badge variant="outline" className="ml-auto text-xs">
                    v{dc.version}
                  </Badge>
                </label>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Experimentation & Algorithms from Problem Analysis */}
      <Card>
        <CardHeader>
          <CardTitle>Experimentation &amp; Algorithms</CardTitle>
          <CardDescription>
            Algorithms are inherited from Problem Analysis (
            {problemAnalysis?.id ?? "not created"}).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="max-w-xs space-y-1.5">
            <Label htmlFor="mc-exp-mode">Experimentation Mode</Label>
            <Select
              id="mc-exp-mode"
              disabled={isFormDisabled}
              {...register("experimentationMode")}
            >
              {EXPERIMENTATION_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Algorithms from Problem Analysis</Label>
            {problemAnalysisAlgorithms.length === 0 ? (
              <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                No algorithms were selected in Problem Analysis yet. Select
                algorithms in Problem Analysis to populate this list.
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {problemAnalysisAlgorithms.map((algo) => (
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
            )}
          </div>
        </CardContent>
      </Card>

      {/* Hyperparameters (Add rows) */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Hyperparameters</CardTitle>
            <CardDescription>
              Add key/value hyperparameter rows for reproducibility.
            </CardDescription>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isFormDisabled}
            onClick={() => append({ key: "", value: "" })}
          >
            <Plus className="h-4 w-4" />
            Add Row
          </Button>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {hpFields.map((field, index) => (
            <div key={field.id} className="grid gap-2 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <Input
                  placeholder="Parameter (e.g. max_depth)"
                  disabled={isFormDisabled}
                  {...register(`hyperparameters.${index}.key`)}
                />
              </div>
              <div className="sm:col-span-6">
                <Input
                  placeholder="Value (e.g. 6)"
                  disabled={isFormDisabled}
                  {...register(`hyperparameters.${index}.value`)}
                />
              </div>
              <div className="flex justify-end sm:col-span-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isFormDisabled}
                  onClick={() => remove(index)}
                  aria-label="Remove hyperparameter row"
                >
                  <Trash2 className="h-4 w-4 text-slate-500" />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Trained Model & Training Timestamps */}
      <Card>
        <CardHeader>
          <CardTitle>Trained Model &amp; Timestamps</CardTitle>
          <CardDescription>
            Provide a code file, URL, or model registry reference, plus training
            start and end timestamps.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4">
            {TRAINED_MODEL_SOURCE_MODES.map((mode) => (
              <label
                key={mode}
                className="inline-flex items-center gap-2 text-sm font-medium capitalize cursor-pointer"
              >
                <input
                  type="radio"
                  value={mode}
                  checked={displayData.trainedModelMode === mode}
                  disabled={isFormDisabled}
                  onChange={() => setValue("trainedModelMode", mode)}
                  className="h-4 w-4"
                />
                {mode === "file" ? (
                  <Upload className="h-4 w-4 text-slate-500" />
                ) : mode === "url" ? (
                  <Link2 className="h-4 w-4 text-slate-500" />
                ) : null}
                <span>
                  {mode === "file"
                    ? "Code file"
                    : mode === "url"
                      ? "URL"
                      : "Reference"}
                </span>
              </label>
            ))}
          </div>

          {displayData.trainedModelMode === "file" && (
            <div className="space-y-2 rounded-md border border-dashed border-slate-300 bg-slate-50 p-4">
              <Label htmlFor="mc-code-file">Trained Model Code File</Label>
              <Input
                id="mc-code-file"
                type="file"
                disabled={isFormDisabled}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  setValue("trainedModelFileName", file ? file.name : "");
                }}
              />
              {displayData.trainedModelFileName && (
                <p className="text-xs text-slate-600">
                  Attached file:{" "}
                  <strong className="font-mono">
                    {displayData.trainedModelFileName}
                  </strong>
                </p>
              )}
            </div>
          )}

          {displayData.trainedModelMode === "url" && (
            <div className="space-y-1.5">
              <Label htmlFor="mc-url">Trained Model URL</Label>
              <Input
                id="mc-url"
                placeholder="https://registry.example.org/models/credit-risk-v1"
                disabled={isFormDisabled}
                {...register("trainedModelUrl")}
              />
            </div>
          )}

          {displayData.trainedModelMode === "reference" && (
            <div className="space-y-1.5">
              <Label htmlFor="mc-ref">Trained Model Reference</Label>
              <Input
                id="mc-ref"
                placeholder="e.g. mlflow://models/credit-risk/1"
                disabled={isFormDisabled}
                {...register("trainedModelReference")}
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mc-start">Training Start Timestamp</Label>
              <Input
                id="mc-start"
                type="datetime-local"
                disabled={isFormDisabled}
                {...register("trainingStart")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mc-end">Training End Timestamp</Label>
              <Input
                id="mc-end"
                type="datetime-local"
                disabled={isFormDisabled}
                {...register("trainingEnd")}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Sustainability: CodeCarbon CSV OR Manual */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Leaf className="h-4 w-4 text-emerald-600" />
            Sustainability
          </CardTitle>
          <CardDescription>
            Upload a CodeCarbon CSV or enter duration, energy, and CO2e
            manually.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4">
            {SUSTAINABILITY_INPUT_MODES.map((mode) => (
              <label
                key={mode}
                className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer"
              >
                <input
                  type="radio"
                  value={mode}
                  checked={displayData.sustainabilityMode === mode}
                  disabled={isFormDisabled}
                  onChange={() => setValue("sustainabilityMode", mode)}
                  className="h-4 w-4"
                />
                <span>
                  {mode === "codecarbon"
                    ? "Upload CodeCarbon CSV"
                    : "Enter duration, energy & CO2e"}
                </span>
              </label>
            ))}
          </div>

          {displayData.sustainabilityMode === "codecarbon" ? (
            <div className="space-y-2 rounded-md border border-dashed border-slate-300 bg-slate-50 p-4">
              <Label htmlFor="mc-codecarbon">CodeCarbon CSV File</Label>
              <Input
                id="mc-codecarbon"
                type="file"
                accept=".csv"
                disabled={isFormDisabled}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  setValue("codeCarbonFileName", file ? file.name : "");
                }}
              />
              {displayData.codeCarbonFileName && (
                <p className="text-xs text-slate-600">
                  Attached CSV:{" "}
                  <strong className="font-mono">
                    {displayData.codeCarbonFileName}
                  </strong>
                </p>
              )}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="mc-dur">Duration (hrs)</Label>
                <Input
                  id="mc-dur"
                  type="number"
                  step="any"
                  min={0}
                  disabled={isFormDisabled}
                  {...register("durationHrs", { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mc-energy">Energy (kWh)</Label>
                <Input
                  id="mc-energy"
                  type="number"
                  step="any"
                  min={0}
                  disabled={isFormDisabled}
                  {...register("energyKwh", { valueAsNumber: true })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mc-co2e">CO2e (kg)</Label>
                <Input
                  id="mc-co2e"
                  type="number"
                  step="any"
                  min={0}
                  disabled={isFormDisabled}
                  {...register("co2eKg", { valueAsNumber: true })}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

