"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import {
  CheckCircle2,
  History,
  Lock,
  Plus,
  Rocket,
  Save,
  Send,
  XCircle,
} from "lucide-react";
import {
  DEPLOYMENT_ENVIRONMENTS,
  DEPLOYMENT_INTEGRATION_OPTIONS,
  DEPLOYMENT_METHODS,
  DEPLOYMENT_ROLES,
  MODELS_DEPLOYED_AS_OPTIONS,
  SYSTEM_ROLES,
} from "@/lib/constants";
import { computeProjectStageGates } from "@/lib/formulas";
import {
  createDefaultDeploymentData,
  useGovernanceStore,
} from "@/store/useGovernanceStore";
import { governanceService } from "@/services/governanceService";
import type { DeploymentData } from "@/types/governance";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

export default function DeploymentPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  const activeRole = useGovernanceStore((s) => s.activeRole);
  const rights = useGovernanceStore(
    (s) => s.accessRights[s.activeRole].deployment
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

  const [selectedId, setSelectedId] = useState<string | null>(
    deployments[0]?.id ?? null
  );
  const [viewingHistoryVersion, setViewingHistoryVersion] = useState<
    number | null
  >(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const testResultPass = testStory?.data.overallResult === "Pass";
  const governanceReviewApproved =
    governanceReview?.data.reviewStatus === "Approved";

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
    testResultPass,
    governanceReviewApproved,
  });

  const activeDeployment =
    deployments.find((d) => d.id === selectedId) ?? deployments[0] ?? null;

  const form = useForm<DeploymentData>({
    defaultValues: activeDeployment?.data ?? createDefaultDeploymentData(),
  });

  const { register, control, handleSubmit, reset } = form;

  useEffect(() => {
    if (activeDeployment) {
      setSelectedId(activeDeployment.id);
      reset(activeDeployment.data);
    } else {
      reset(createDefaultDeploymentData());
    }
    setViewingHistoryVersion(null);
  }, [projectId, activeDeployment?.id, activeDeployment?.version, reset]); // eslint-disable-line react-hooks/exhaustive-deps

  const watched = useWatch({ control });
  const activeSnapshot =
    viewingHistoryVersion !== null
      ? activeDeployment?.history.find(
          (h) => h.version === viewingHistoryVersion
        )
      : null;

  const displayData: DeploymentData =
    activeSnapshot?.data ??
    ({
      ...createDefaultDeploymentData(),
      ...watched,
    } as DeploymentData);

  // Strict Deployment Gate: disabled unless Test = Pass AND Governance Review = Approved
  if (!gates.deployment.unlocked) {
    return (
      <Card className="border-red-200 bg-red-50/20">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
          <Lock className="h-8 w-8 text-red-500" />
          <h2 className="text-base font-semibold text-slate-900">
            Deployment Disabled
          </h2>
          <p className="max-w-lg text-sm text-slate-600">
            {gates.deployment.reason}
          </p>
          <div className="flex flex-wrap justify-center gap-2 text-xs">
            <Badge variant={testResultPass ? "success" : "destructive"}>
              Test Story Result:{" "}
              {testStory ? testStory.data.overallResult : "Not completed"} (must
              be Pass)
            </Badge>
            <Badge variant={governanceReviewApproved ? "success" : "destructive"}>
              Governance Review:{" "}
              {governanceReview
                ? governanceReview.data.reviewStatus
                : "Not completed"}{" "}
              (must be Approved)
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
            <strong>View</strong> rights for Deployment.
          </p>
        </CardContent>
      </Card>
    );
  }

  const handleCreate = () => {
    if (!rights.create) return;
    const created = governanceService.createDeployment(projectId);
    setSelectedId(created.id);
  };

  if (!activeDeployment) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Rocket className="h-4 w-4 text-emerald-600" />
            Deployment Unlocked
          </CardTitle>
          <CardDescription>
            Both Test Story Case (Pass) and Governance Review (Approved) gates
            are satisfied. Create a deployment record.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {rights.create ? (
            <Button onClick={handleCreate}>
              <Plus className="h-4 w-4" />
              Create Deployment
            </Button>
          ) : (
            <Button
              disabled
              title={`Role "${activeRole}" lacks Create right on Deployment`}
            >
              <Lock className="h-4 w-4" />
              Create Deployment (No Create Right)
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  const isHistoricalView = viewingHistoryVersion !== null;
  const isApprovedReadOnly = activeDeployment.status === "Approved";
  const isFormDisabled = isHistoricalView || isApprovedReadOnly || !rights.edit;

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleSave = (nextStatus?: "Draft" | "Submitted") =>
    handleSubmit((values) => {
      if (isFormDisabled) return;
      governanceService.saveDeployment(
        projectId,
        activeDeployment.id,
        values,
        nextStatus
      );
      flashNotice(
        nextStatus === "Submitted"
          ? `${activeDeployment.id} submitted.`
          : `${activeDeployment.id} draft saved.`
      );
    });

  // Auto list of related parallel deployments under the same Business Story Case (BR)
  const relatedParallelDeployments = deployments.filter(
    (d) =>
      d.id !== activeDeployment.id &&
      d.data.businessStoryId === displayData.businessStoryId &&
      Boolean(displayData.businessStoryId)
  );

  return (
    <div className="space-y-6">
      {/* Selector bar for multiple Deployments */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 uppercase">
            Deployments:
          </span>
          {deployments.map((dep) => (
            <Button
              key={dep.id}
              type="button"
              size="sm"
              variant={dep.id === activeDeployment.id ? "default" : "outline"}
              onClick={() => setSelectedId(dep.id)}
            >
              {dep.id} ({dep.data.environment})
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
          New Deployment
        </Button>
      </div>

      {/* Artifact Metadata Header */}
      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold">Deployment</h2>
                <Badge variant="outline" className="font-mono">
                  {activeDeployment.id}
                </Badge>
                <Badge variant="secondary">
                  v
                  {activeSnapshot
                    ? activeSnapshot.version
                    : activeDeployment.version}
                  {isHistoricalView ? " (Read-only history)" : ""}
                </Badge>
                <Badge
                  variant={
                    (activeSnapshot?.status ?? activeDeployment.status) ===
                    "Approved"
                      ? "success"
                      : (activeSnapshot?.status ?? activeDeployment.status) ===
                          "Rejected"
                        ? "destructive"
                        : (activeSnapshot?.status ??
                              activeDeployment.status) === "Submitted"
                          ? "info"
                          : "warning"
                  }
                >
                  {activeSnapshot?.status ?? activeDeployment.status}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>
                  Upstream:{" "}
                  <strong className="font-mono text-slate-700">
                    {activeDeployment.upstreamLinks
                      .map(
                        (l) =>
                          `${l.artifactType} ${l.artifactId}${l.version ? ` v${l.version}` : ""}`
                      )
                      .join(", ") || "—"}
                  </strong>
                </span>
                <span>
                  Created: {activeDeployment.createdBy} (
                  {formatTimestamp(activeDeployment.createdAt)})
                </span>
                {activeDeployment.approvedBy && (
                  <span>
                    Approved: {activeDeployment.approvedBy} (
                    {formatTimestamp(activeDeployment.approvedAt)})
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
                    governanceService.createNewDeploymentVersion(
                      projectId,
                      activeDeployment.id
                    );
                    flashNotice(
                      `Created v${activeDeployment.version + 1} Draft.`
                    );
                  }}
                >
                  Edit (Create v{activeDeployment.version + 1})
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
                    disabled={activeDeployment.status === "Approved"}
                    onClick={() => {
                      governanceService.updateDeploymentStatus(
                        projectId,
                        activeDeployment.id,
                        "Approved"
                      );
                      flashNotice(`${activeDeployment.id} approved.`);
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={activeDeployment.status === "Rejected"}
                    onClick={() => {
                      governanceService.updateDeploymentStatus(
                        projectId,
                        activeDeployment.id,
                        "Rejected"
                      );
                      flashNotice(`${activeDeployment.id} rejected.`);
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

          {activeDeployment.history.length > 0 && (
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
                v{activeDeployment.version} ({activeDeployment.status})
              </Button>
              {activeDeployment.history.map((snap) => (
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

      {/* Auto-populated Traceability Fields */}
      <Card>
        <CardHeader>
          <CardTitle>Auto-Populated Artifact References</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Deployment ID</p>
            <p className="mt-0.5 font-mono font-semibold">
              {activeDeployment.id}
            </p>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Model Case</p>
            <p className="mt-0.5 font-mono font-semibold">
              {displayData.modelStoryId || "—"}
            </p>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Business Case</p>
            <p className="mt-0.5 font-mono font-semibold">
              {displayData.businessStoryId || "—"}
            </p>
          </div>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Data Version</p>
            <p className="mt-0.5 font-mono font-semibold">
              {displayData.dataVersion || "—"}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Deployment Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>Deployment Configuration</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="dep-role">Role</Label>
            <Select
              id="dep-role"
              disabled={isFormDisabled}
              {...register("role")}
            >
              {DEPLOYMENT_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dep-env">Environment</Label>
            <Select
              id="dep-env"
              disabled={isFormDisabled}
              {...register("environment")}
            >
              {DEPLOYMENT_ENVIRONMENTS.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dep-method">Method</Label>
            <Select
              id="dep-method"
              disabled={isFormDisabled}
              {...register("method")}
            >
              {DEPLOYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dep-by">Deployed By (Role)</Label>
            <Select
              id="dep-by"
              disabled={isFormDisabled}
              {...register("deployedBy")}
            >
              {SYSTEM_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dep-as">Models Deployed As</Label>
            <Select
              id="dep-as"
              disabled={isFormDisabled}
              {...register("modelsDeployedAs")}
            >
              {MODELS_DEPLOYED_AS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dep-int">Integration</Label>
            <Select
              id="dep-int"
              disabled={isFormDisabled}
              {...register("integration")}
            >
              {DEPLOYMENT_INTEGRATION_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Related Parallel Deployments (auto list under same BR) */}
      <Card>
        <CardHeader>
          <CardTitle>Related Parallel Deployments (Same BR)</CardTitle>
          <CardDescription>
            Automatically lists other deployments under Business Case{" "}
            <strong className="font-mono">
              {displayData.businessStoryId || "—"}
            </strong>
            .
          </CardDescription>
        </CardHeader>
        <CardContent>
          {relatedParallelDeployments.length === 0 ? (
            <p className="text-sm text-slate-500">
              No other parallel deployments under this Business Case.
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {relatedParallelDeployments.map((rel) => (
                <li
                  key={rel.id}
                  className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2"
                >
                  <span className="font-mono font-medium">{rel.id}</span>
                  <span className="text-slate-600">
                    {rel.data.role} · {rel.data.environment} ·{" "}
                    {rel.data.method}
                  </span>
                  <Badge variant="outline">{rel.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

