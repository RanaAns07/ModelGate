"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  History,
  Link2,
  Lock,
  Plus,
  Save,
  Send,
  Upload,
  XCircle,
} from "lucide-react";
import {
  DATA_STORY_CORPUS_OPTIONS,
  DATA_STORY_TYPES,
} from "@/lib/constants";
import {
  calculateDatasetSplitTotal,
  computeProjectStageGates,
} from "@/lib/formulas";
import {
  createDefaultDataStoryData,
  useGovernanceStore,
} from "@/store/useGovernanceStore";
import { governanceService } from "@/services/governanceService";
import type { DataStoryData } from "@/types/governance";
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

export default function DataStoryPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  const activeRole = useGovernanceStore((s) => s.activeRole);
  const rights = useGovernanceStore(
    (s) => s.accessRights[s.activeRole].data_story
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

  const [selectedId, setSelectedId] = useState<string | null>(
    dataStories[0]?.id ?? null
  );
  const [viewingHistoryVersion, setViewingHistoryVersion] = useState<
    number | null
  >(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [splitError, setSplitError] = useState<string | null>(null);

  const businessStoryComplete = businessStories.some(
    (br) => br.status === "Submitted" || br.status === "Approved"
  );
  const governanceSetupComplete =
    governanceSetup?.status === "Submitted" ||
    governanceSetup?.status === "Approved";
  const problemAnalysisComplete =
    problemAnalysis?.status === "Submitted" ||
    problemAnalysis?.status === "Approved";

  const gates = computeProjectStageGates({
    hasProject: Boolean(project),
    feasibility: feasibility
      ? { data: feasibility.data, status: feasibility.status }
      : undefined,
    businessStoryComplete,
    governanceSetupComplete,
    problemAnalysisComplete,
  });

  const activeStory =
    dataStories.find((d) => d.id === selectedId) ?? dataStories[0] ?? null;

  const form = useForm<DataStoryData>({
    defaultValues: activeStory?.data ?? createDefaultDataStoryData(),
  });

  const { register, control, handleSubmit, reset, setValue, getValues } = form;

  useEffect(() => {
    if (activeStory) {
      setSelectedId(activeStory.id);
      reset(activeStory.data);
    } else {
      reset(createDefaultDataStoryData());
    }
    setViewingHistoryVersion(null);
    setSplitError(null);
  }, [projectId, activeStory?.id, activeStory?.version, reset]); // eslint-disable-line react-hooks/exhaustive-deps

  const watched = useWatch({ control });
  const activeSnapshot =
    viewingHistoryVersion !== null
      ? activeStory?.history.find((h) => h.version === viewingHistoryVersion)
      : null;

  const displayData: DataStoryData =
    activeSnapshot?.data ??
    ({
      ...createDefaultDataStoryData(),
      ...watched,
      businessStoryIds: (watched.businessStoryIds as string[] | undefined) ?? [],
    } as DataStoryData);

  const splitCheck = calculateDatasetSplitTotal(
    Number(displayData.splitTrain),
    Number(displayData.splitTest),
    Number(displayData.splitVal)
  );

  // Stage gate check
  if (!gates.data_story.unlocked) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
          <Lock className="h-8 w-8 text-red-500" />
          <h2 className="text-base font-semibold text-slate-900">
            Data Story Case Locked
          </h2>
          <p className="max-w-md text-sm text-slate-500">
            {gates.data_story.reason}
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
            <strong>View</strong> rights for Data Story Case.
          </p>
        </CardContent>
      </Card>
    );
  }

  const handleCreate = () => {
    if (!rights.create) return;
    const created = governanceService.createDataStory(projectId);
    setSelectedId(created.id);
  };

  if (!activeStory) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Data Story Case</CardTitle>
          <CardDescription>
            No Data Story Cases exist yet. Create DC1 to link datasets, split
            ratios, and upstream business requests.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {rights.create ? (
            <Button onClick={handleCreate}>
              <Plus className="h-4 w-4" />
              Create Data Story Case
            </Button>
          ) : (
            <Button
              disabled
              title={`Role "${activeRole}" lacks Create right on Data Story Case`}
            >
              <Lock className="h-4 w-4" />
              Create Data Story Case (No Create Right)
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
      const check = calculateDatasetSplitTotal(
        Number(values.splitTrain),
        Number(values.splitTest),
        Number(values.splitVal)
      );
      if (!check.isValid) {
        setSplitError(
          `Training + Testing + Validation split must total 100% (currently ${check.total}%).`
        );
        return;
      }
      setSplitError(null);
      governanceService.saveDataStory(
        projectId,
        activeStory.id,
        {
          ...values,
          instances: Number(values.instances),
          features: Number(values.features),
          splitTrain: Number(values.splitTrain),
          splitTest: Number(values.splitTest),
          splitVal: Number(values.splitVal),
        },
        nextStatus
      );
      flashNotice(
        nextStatus === "Submitted"
          ? `${activeStory.id} submitted.`
          : `${activeStory.id} draft saved.`
      );
    });

  const toggleBusinessStory = (brId: string) => {
    if (isFormDisabled) return;
    const current = getValues("businessStoryIds");
    const next = current.includes(brId)
      ? current.filter((id) => id !== brId)
      : [...current, brId];
    setValue("businessStoryIds", next, { shouldDirty: true });
  };

  return (
    <div className="space-y-6">
      {/* Selector bar for multiple DCs (DC1, DC2...) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 uppercase">
            Data Story Cases:
          </span>
          {dataStories.map((dc) => (
            <Button
              key={dc.id}
              type="button"
              size="sm"
              variant={dc.id === activeStory.id ? "default" : "outline"}
              onClick={() => setSelectedId(dc.id)}
            >
              {dc.id} ({dc.status})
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
          New DC
        </Button>
      </div>

      {/* Artifact Metadata Header */}
      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold">Data Story Case</h2>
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
                    governanceService.createNewDataStoryVersion(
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
                    disabled={!rights.edit || !splitCheck.isValid}
                    onClick={handleSave("Draft")}
                  >
                    <Save className="h-4 w-4" />
                    Save Draft
                  </Button>
                  <Button
                    type="button"
                    disabled={!rights.edit || !splitCheck.isValid}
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
                      governanceService.updateDataStoryStatus(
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
                      governanceService.updateDataStoryStatus(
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

      {/* Associated Business Requests (Multi-select) */}
      <Card>
        <CardHeader>
          <CardTitle>Associated Business Requests</CardTitle>
          <CardDescription>
            Select one or more upstream Business Story Cases linked to this
            dataset.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {businessStories.length === 0 ? (
            <p className="text-sm text-slate-500">
              No Business Story Cases found for this project.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {businessStories.map((br) => (
                <label
                  key={br.id}
                  className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={displayData.businessStoryIds.includes(br.id)}
                    disabled={isFormDisabled}
                    onChange={() => toggleBusinessStory(br.id)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  <span className="font-mono font-medium">{br.id}</span>
                  <Badge variant="outline" className="ml-auto text-xs">
                    v{br.version} · {br.status}
                  </Badge>
                </label>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dataset Source & Metadata */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Dataset Details</CardTitle>
            <CardDescription>
              Provide a dataset URL or upload a dataset file.
            </CardDescription>
          </div>
          <Link
            href={`/projects/${projectId}/data-story/preprocess`}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
          >
            Preprocess dataset
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="radio"
                value="url"
                checked={displayData.datasetSourceMode === "url"}
                disabled={isFormDisabled}
                onChange={() => setValue("datasetSourceMode", "url")}
                className="h-4 w-4"
              />
              <Link2 className="h-4 w-4 text-slate-500" />
              Dataset URL
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="radio"
                value="upload"
                checked={displayData.datasetSourceMode === "upload"}
                disabled={isFormDisabled}
                onChange={() => setValue("datasetSourceMode", "upload")}
                className="h-4 w-4"
              />
              <Upload className="h-4 w-4 text-slate-500" />
              File Upload
            </label>
          </div>

          {displayData.datasetSourceMode === "url" ? (
            <div className="space-y-1.5">
              <Label htmlFor="dc-url">Dataset URL</Label>
              <Input
                id="dc-url"
                placeholder="https://storage.example.org/datasets/credit-v1.parquet"
                disabled={isFormDisabled}
                {...register("datasetUrl")}
              />
            </div>
          ) : (
            <div className="space-y-2 rounded-md border border-dashed border-slate-300 bg-slate-50 p-4">
              <Label htmlFor="dc-file">Upload Dataset File</Label>
              <Input
                id="dc-file"
                type="file"
                disabled={isFormDisabled}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  setValue("datasetFileName", file ? file.name : "");
                }}
              />
              {displayData.datasetFileName && (
                <p className="text-xs text-slate-600">
                  Attached file:{" "}
                  <strong className="font-mono">
                    {displayData.datasetFileName}
                  </strong>
                </p>
              )}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="dc-source">Collection Source</Label>
              <Input
                id="dc-source"
                placeholder="e.g. Core Banking Warehouse"
                disabled={isFormDisabled}
                {...register("collectionSource")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dc-type">Type</Label>
              <Select
                id="dc-type"
                disabled={isFormDisabled}
                {...register("dataType")}
              >
                {DATA_STORY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dc-corpus">Corpus</Label>
              <Select
                id="dc-corpus"
                disabled={isFormDisabled}
                {...register("corpus")}
              >
                {DATA_STORY_CORPUS_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dc-instances">Number of Instances</Label>
              <Input
                id="dc-instances"
                type="number"
                min={0}
                disabled={isFormDisabled}
                {...register("instances", { valueAsNumber: true })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dc-features">Number of Features</Label>
              <Input
                id="dc-features"
                type="number"
                min={0}
                disabled={isFormDisabled}
                {...register("features", { valueAsNumber: true })}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Split % Training / Testing / Validation (Must total 100%) */}
      <Card
        className={!splitCheck.isValid ? "border-red-300 bg-red-50/20" : undefined}
      >
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Dataset Split (%)</CardTitle>
            <CardDescription>
              Training, Testing, and Validation percentages must total 100%.
            </CardDescription>
          </div>
          <Badge
            variant={splitCheck.isValid ? "success" : "destructive"}
            className="text-sm"
            data-testid="split-total"
          >
            Total: {splitCheck.total}% {splitCheck.isValid ? "(Valid)" : "(Must equal 100%)"}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="dc-split-train">Training (%)</Label>
              <Input
                id="dc-split-train"
                type="number"
                min={0}
                max={100}
                step="any"
                disabled={isFormDisabled}
                {...register("splitTrain", { valueAsNumber: true })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dc-split-test">Testing (%)</Label>
              <Input
                id="dc-split-test"
                type="number"
                min={0}
                max={100}
                step="any"
                disabled={isFormDisabled}
                {...register("splitTest", { valueAsNumber: true })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dc-split-val">Validation (%)</Label>
              <Input
                id="dc-split-val"
                type="number"
                min={0}
                max={100}
                step="any"
                disabled={isFormDisabled}
                {...register("splitVal", { valueAsNumber: true })}
              />
            </div>
          </div>

          {(!splitCheck.isValid || splitError) && (
            <div className="flex items-center gap-2 rounded-md border border-red-300 bg-red-50 p-3 text-xs font-medium text-red-800">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                {splitError ??
                  `Split percentages must total exactly 100% (currently ${splitCheck.total}%). Save and Submit are disabled until valid.`}
              </span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

