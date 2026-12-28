"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import {
  CheckCircle2,
  History,
  Lock,
  Plus,
  Save,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  ETHICAL_CONSTRAINTS_OPTIONS,
  PROJECT_NON_FUNCTIONAL_OPTIONS,
  type EthicalConstraintOption,
  type ProjectNonFunctionalOption,
} from "@/lib/constants";
import { computeProjectStageGates } from "@/lib/formulas";
import {
  createDefaultBusinessStoryData,
  useGovernanceStore,
} from "@/store/useGovernanceStore";
import { governanceService } from "@/services/governanceService";
import type { BusinessStoryData } from "@/types/governance";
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

function formatTimestamp(iso?: string): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export default function BusinessStoryPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  const activeRole = useGovernanceStore((s) => s.activeRole);
  const rights = useGovernanceStore(
    (s) => s.accessRights[s.activeRole].business_story
  );
  const project = useGovernanceStore((s) =>
    s.projects.find((p) => p.id === projectId)
  );
  const feasibility = useGovernanceStore((s) => s.feasibilities[projectId]);
  const stories = useGovernanceStore((s) => s.businessStories[projectId]) ?? [];

  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(
    stories[0]?.id ?? null
  );
  const [viewingHistoryVersion, setViewingHistoryVersion] = useState<
    number | null
  >(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const gates = computeProjectStageGates({
    hasProject: Boolean(project),
    feasibility: feasibility
      ? { data: feasibility.data, status: feasibility.status }
      : undefined,
  });

  const activeStory =
    stories.find((s) => s.id === selectedStoryId) ?? stories[0] ?? null;

  const form = useForm<BusinessStoryData>({
    defaultValues: activeStory?.data ?? createDefaultBusinessStoryData(),
  });

  const { register, control, handleSubmit, reset, setValue, getValues } = form;
  const { fields: bfrFields, append, remove } = useFieldArray({
    control,
    name: "functionalRequirements",
  });

  useEffect(() => {
    if (activeStory) {
      setSelectedStoryId(activeStory.id);
      reset(activeStory.data);
    } else {
      reset(createDefaultBusinessStoryData());
    }
    setViewingHistoryVersion(null);
  }, [projectId, activeStory?.id, activeStory?.version, reset]); // eslint-disable-line react-hooks/exhaustive-deps

  const watched = useWatch({ control });
  const activeSnapshot =
    viewingHistoryVersion !== null
      ? activeStory?.history.find((h) => h.version === viewingHistoryVersion)
      : null;

  const displayData: BusinessStoryData =
    activeSnapshot?.data ??
    ({
      ...createDefaultBusinessStoryData(),
      ...watched,
      projectNonFunctional:
        (watched.projectNonFunctional as
          | ProjectNonFunctionalOption[]
          | undefined) ?? [],
      ethicalConstraints:
        (watched.ethicalConstraints as EthicalConstraintOption[] | undefined) ??
        [],
      functionalRequirements:
        (watched.functionalRequirements as
          | BusinessStoryData["functionalRequirements"]
          | undefined) ?? [],
      businessNonFunctional:
        (watched.businessNonFunctional as
          | BusinessStoryData["businessNonFunctional"]
          | undefined) ?? createDefaultBusinessStoryData().businessNonFunctional,
    } as BusinessStoryData);

  // Stage gate check
  if (!gates.business_story.unlocked) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
          <Lock className="h-8 w-8 text-red-500" />
          <h2 className="text-base font-semibold text-slate-900">
            Business Story Case Locked
          </h2>
          <p className="max-w-md text-sm text-slate-500">
            {gates.business_story.reason}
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
            <strong>View</strong> rights for Business Story Case.
          </p>
        </CardContent>
      </Card>
    );
  }

  const handleCreateStory = () => {
    if (!rights.create) return;
    const created = governanceService.createBusinessStory(projectId);
    setSelectedStoryId(created.id);
  };

  if (!activeStory) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Business Story Case</CardTitle>
          <CardDescription>
            No Business Story Cases exist for this project yet. Create BR-001 to
            define requirements and ethical constraints.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {rights.create ? (
            <Button onClick={handleCreateStory}>
              <Plus className="h-4 w-4" />
              Create Business Story Case
            </Button>
          ) : (
            <Button
              disabled
              title={`Role "${activeRole}" lacks Create right on Business Story Case`}
            >
              <Lock className="h-4 w-4" />
              Create Business Story Case (No Create Right)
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
      governanceService.saveBusinessStory(
        projectId,
        activeStory.id,
        values,
        nextStatus
      );
      flashNotice(
        nextStatus === "Submitted"
          ? `${activeStory.id} submitted.`
          : `${activeStory.id} draft saved.`
      );
    });

  const toggleProjectNfr = (opt: ProjectNonFunctionalOption) => {
    if (isFormDisabled) return;
    const current = getValues("projectNonFunctional");
    const next = current.includes(opt)
      ? current.filter((item) => item !== opt)
      : [...current, opt];
    setValue("projectNonFunctional", next, { shouldDirty: true });
  };

  const toggleEthical = (opt: EthicalConstraintOption) => {
    if (isFormDisabled) return;
    const current = getValues("ethicalConstraints");
    const next = current.includes(opt)
      ? current.filter((item) => item !== opt)
      : [...current, opt];
    setValue("ethicalConstraints", next, { shouldDirty: true });
  };

  return (
    <div className="space-y-6">
      {/* Selector bar for multiple BRs (BR-001, BR-002...) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 uppercase">
            Business Stories:
          </span>
          {stories.map((br) => (
            <Button
              key={br.id}
              type="button"
              size="sm"
              variant={br.id === activeStory.id ? "default" : "outline"}
              onClick={() => setSelectedStoryId(br.id)}
            >
              {br.id} ({br.status})
            </Button>
          ))}
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!rights.create}
          title={
            !rights.create
              ? `Role "${activeRole}" lacks Create right`
              : undefined
          }
          onClick={handleCreateStory}
        >
          <Plus className="h-3.5 w-3.5" />
          New BR
        </Button>
      </div>

      {/* Artifact Metadata Header */}
      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold">Business Story Case</h2>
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
                      .map((l) => `${l.artifactType} ${l.artifactId}`)
                      .join(", ")}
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
                    governanceService.createNewBusinessStoryVersion(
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
                      governanceService.updateBusinessStoryStatus(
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
                      governanceService.updateBusinessStoryStatus(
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

      {/* 1. Project-level non-functional */}
      <Card>
        <CardHeader>
          <CardTitle>Project-Level Non-Functional Requirements</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {PROJECT_NON_FUNCTIONAL_OPTIONS.map((opt) => (
              <label
                key={opt}
                className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  checked={displayData.projectNonFunctional.includes(opt)}
                  disabled={isFormDisabled}
                  onChange={() => toggleProjectNfr(opt)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>

          {displayData.projectNonFunctional.includes("Other") && (
            <div className="space-y-1.5">
              <Label htmlFor="proj-nfr-other">Other Project-Level NFR</Label>
              <Input
                id="proj-nfr-other"
                placeholder="Specify other project-level non-functional requirement"
                disabled={isFormDisabled}
                {...register("projectNonFunctionalOther")}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. Business functional requirements (repeatable BFR1...) */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Business Functional Requirements</CardTitle>
            <CardDescription>
              Repeatable list of functional requirements (BFR1, BFR2…).
            </CardDescription>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isFormDisabled}
            onClick={() =>
              append({
                id: `BFR${bfrFields.length + 1}`,
                description: "",
              })
            }
          >
            <Plus className="h-4 w-4" />
            Add BFR
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {bfrFields.map((field, index) => (
            <div key={field.id} className="flex items-center gap-2">
              <Badge
                variant="outline"
                className="w-16 justify-center font-mono shrink-0"
              >
                BFR{index + 1}
              </Badge>
              <Input
                placeholder={`Describe functional requirement BFR${index + 1}`}
                disabled={isFormDisabled}
                {...register(`functionalRequirements.${index}.description`)}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isFormDisabled || bfrFields.length <= 1}
                onClick={() => remove(index)}
                aria-label={`Remove BFR${index + 1}`}
              >
                <Trash2 className="h-4 w-4 text-slate-500" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* 3. Business non-functional with target values */}
      <Card>
        <CardHeader>
          <CardTitle>Business Non-Functional Requirements</CardTitle>
          <CardDescription>
            Enable applicable metrics and set target values for Testing and
            Monitoring.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ReviewNote
            kind="note"
            question="Each enabled business non-functional target is reused as a threshold in Testing and Monitoring."
          />

          <div className="space-y-2.5">
            {displayData.businessNonFunctional.map((item, idx) => (
              <div
                key={item.name}
                className="grid items-center gap-3 rounded-md border border-slate-200 p-3 sm:grid-cols-12"
              >
                <label className="inline-flex items-center gap-2 text-sm font-medium sm:col-span-5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.enabled}
                    disabled={isFormDisabled}
                    onChange={(e) =>
                      setValue(
                        `businessNonFunctional.${idx}.enabled`,
                        e.target.checked,
                        { shouldDirty: true }
                      )
                    }
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  <span>{item.name}</span>
                </label>

                {item.name === "Other" && item.enabled ? (
                  <div className="sm:col-span-3">
                    <Input
                      placeholder="Metric name"
                      disabled={isFormDisabled}
                      {...register(`businessNonFunctional.${idx}.otherLabel`)}
                    />
                  </div>
                ) : null}

                <div
                  className={
                    item.name === "Other" && item.enabled
                      ? "sm:col-span-4"
                      : "sm:col-span-7"
                  }
                >
                  <Input
                    placeholder="Target value (e.g. ≤ 200 ms, ≥ 90%, ≤ 5%)"
                    disabled={isFormDisabled || !item.enabled}
                    {...register(`businessNonFunctional.${idx}.target`)}
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 4. Ethical constraints */}
      <Card>
        <CardHeader>
          <CardTitle>Ethical Constraints</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            {ETHICAL_CONSTRAINTS_OPTIONS.map((opt) => (
              <label
                key={opt}
                className="inline-flex items-start gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  checked={displayData.ethicalConstraints.includes(opt)}
                  disabled={isFormDisabled}
                  onChange={() => toggleEthical(opt)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300"
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>

          {displayData.ethicalConstraints.includes("Other") && (
            <div className="space-y-1.5">
              <Label htmlFor="ethical-other">Other Ethical Constraint</Label>
              <Input
                id="ethical-other"
                placeholder="Specify other ethical constraint"
                disabled={isFormDisabled}
                {...register("ethicalConstraintsOther")}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

