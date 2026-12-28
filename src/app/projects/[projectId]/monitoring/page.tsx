"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import {
  Activity,
  AlertTriangle,
  History,
  Lock,
  Plus,
  RefreshCw,
  Save,
} from "lucide-react";
import {
  DRIFT_SEVERITY_OPTIONS,
  DRIFT_STATUS_OPTIONS,
  MONITORING_PERIOD_OPTIONS,
} from "@/lib/constants";
import {
  computeProjectStageGates,
  countMonitoringIssues,
} from "@/lib/formulas";
import {
  createDefaultMonitoringData,
  useGovernanceStore,
} from "@/store/useGovernanceStore";
import { governanceService } from "@/services/governanceService";
import type { MonitoringData, MonitoringMetricRow } from "@/types/governance";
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

export default function MonitoringPage() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const projectId = params.projectId;

  const activeRole = useGovernanceStore((s) => s.activeRole);
  const rights = useGovernanceStore(
    (s) => s.accessRights[s.activeRole].monitoring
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
  const artifact = useGovernanceStore((s) => s.monitorings[projectId]);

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
  });

  const defaultDeployment = deployments[0];
  const linkedBr = businessStories.find(
    (b) => b.id === (defaultDeployment?.data.businessStoryId ?? "")
  );

  const form = useForm<MonitoringData>({
    defaultValues:
      artifact?.data ??
      createDefaultMonitoringData({
        deploymentId: defaultDeployment?.id ?? "",
        businessStory: linkedBr,
      }),
  });

  const { register, control, handleSubmit, reset } = form;

  useEffect(() => {
    if (artifact) {
      reset(artifact.data);
    } else {
      reset(
        createDefaultMonitoringData({
          deploymentId: defaultDeployment?.id ?? "",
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

  const displayData: MonitoringData =
    activeSnapshot?.data ??
    ({
      ...createDefaultMonitoringData(),
      ...watched,
      metrics: (watched.metrics as MonitoringMetricRow[] | undefined) ?? [],
      dataDrift: watched.dataDrift ?? {
        status: "Not detected",
        severity: "None",
      },
      conceptDrift: watched.conceptDrift ?? {
        status: "Not detected",
        severity: "None",
      },
    } as MonitoringData);

  const issuesFound = countMonitoringIssues(displayData);

  // Stage gate check
  if (!gates.monitoring.unlocked) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
          <Lock className="h-8 w-8 text-red-500" />
          <h2 className="text-base font-semibold text-slate-900">
            Monitoring Locked
          </h2>
          <p className="max-w-md text-sm text-slate-500">
            {gates.monitoring.reason}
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
            <strong>View</strong> rights for Monitoring.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!artifact) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Monitoring</CardTitle>
          <CardDescription>
            Track deployed model metrics against Business Story thresholds and
            detect data or concept drift.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {rights.create ? (
            <Button
              onClick={() =>
                governanceService.saveMonitoring(
                  projectId,
                  createDefaultMonitoringData({
                    deploymentId: defaultDeployment?.id ?? "",
                    businessStory: linkedBr,
                  }),
                  "Submitted"
                )
              }
            >
              <Plus className="h-4 w-4" />
              Initialize Monitoring
            </Button>
          ) : (
            <Button
              disabled
              title={`Role "${activeRole}" lacks Create right on Monitoring`}
            >
              <Lock className="h-4 w-4" />
              Initialize Monitoring (No Create Right)
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  const isHistoricalView = viewingHistoryVersion !== null;
  const isFormDisabled = isHistoricalView || !rights.edit;

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleSave = handleSubmit((values) => {
    if (isFormDisabled) return;
    const count = countMonitoringIssues(values);
    governanceService.saveMonitoring(
      projectId,
      { ...values, issuesFound: count },
      "Submitted"
    );
    flashNotice(`Monitoring saved (${count} issue${count === 1 ? "" : "s"} found).`);
  });

  const handleSendToRetraining = handleSubmit((values) => {
    const count = countMonitoringIssues(values);
    governanceService.saveMonitoring(
      projectId,
      { ...values, issuesFound: count },
      "Submitted"
    );

    const dep =
      deployments.find((d) => d.id === values.deploymentId) ?? deployments[0];
    const failedParts = values.metrics
      .filter((m) => m.status === "Fail")
      .map(
        (m) => `${m.parameter} (${m.current}) breached threshold ${m.threshold}`
      );
    if (values.dataDrift.status === "Detected") {
      failedParts.push(`Data drift detected (${values.dataDrift.severity})`);
    }
    if (values.conceptDrift.status === "Detected") {
      failedParts.push(
        `Concept drift detected (${values.conceptDrift.severity})`
      );
    }
    const detectedIssue =
      failedParts.length > 0
        ? failedParts.join("; ")
        : `Manual monitoring escalation from ${dep?.id ?? "deployment"} (${values.period})`;

    governanceService.sendMonitoringToRetraining(projectId, {
      modelStoryId: dep?.data.modelStoryId ?? modelStories[0]?.id ?? "",
      detectedIssue,
    });
    router.push(`/projects/${projectId}/retraining`);
  });

  return (
    <div className="space-y-6">
      {/* Artifact Metadata Header */}
      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold">Monitoring</h2>
                <Badge variant="outline" className="font-mono">
                  {artifact.id}
                </Badge>
                <Badge variant="secondary">
                  v{activeSnapshot ? activeSnapshot.version : artifact.version}
                  {isHistoricalView ? " (Read-only history)" : ""}
                </Badge>
                <Badge
                  variant={issuesFound > 0 ? "destructive" : "success"}
                  data-testid="monitoring-issues-count"
                >
                  Issues Found: {issuesFound}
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
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isHistoricalView && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!rights.edit}
                    onClick={() => {
                      governanceService.createNewMonitoringVersion(projectId);
                      flashNotice(`Snapshot archived; editing v${artifact.version + 1}.`);
                    }}
                  >
                    New Version
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!rights.edit}
                    onClick={handleSave}
                  >
                    <Save className="h-4 w-4" />
                    Save Snapshot
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={!rights.edit}
                    onClick={handleSendToRetraining}
                  >
                    <RefreshCw className="h-4 w-4" />
                    Send to Retraining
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
                v{artifact.version}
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
                  v{snap.version} (Read-only)
                </Button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Deployed Model & Period */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-slate-500" />
            Monitoring Scope
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="mon-dep">Deployed Model</Label>
            <Select
              id="mon-dep"
              disabled={isFormDisabled}
              {...register("deploymentId")}
            >
              {deployments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.id} ({d.data.modelStoryId} · {d.data.environment})
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mon-period">Period</Label>
            <Select
              id="mon-period"
              disabled={isFormDisabled}
              {...register("period")}
            >
              {MONITORING_PERIOD_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </div>

          {displayData.period === "Custom" && (
            <div className="space-y-1.5">
              <Label htmlFor="mon-custom">Custom Period</Label>
              <Input
                id="mon-custom"
                placeholder="e.g. 2026-12-01 to 2026-12-28"
                disabled={isFormDisabled}
                {...register("customPeriod")}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Metrics Table (Thresholds from Business Story) */}
      <Card>
        <CardHeader>
          <CardTitle>Performance &amp; Compliance Thresholds</CardTitle>
          <CardDescription>
            Thresholds inherited from Business Story{" "}
            <strong className="font-mono">{linkedBr?.id ?? "—"}</strong>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-2 pr-4">Parameter</th>
                  <th className="py-2 pr-4">Threshold (Business Story)</th>
                  <th className="py-2 pr-4">Current Value</th>
                  <th className="py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayData.metrics.map((row, idx) => (
                  <tr key={row.id}>
                    <td className="py-2.5 pr-4 font-medium text-slate-900">
                      {row.parameter}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-700">
                      {row.threshold}
                    </td>
                    <td className="py-2.5 pr-4">
                      <Input
                        disabled={isFormDisabled}
                        className="h-8 w-40"
                        {...register(`metrics.${idx}.current`)}
                      />
                    </td>
                    <td className="py-2.5 text-right">
                      <Select
                        aria-label={`${row.parameter} status`}
                        disabled={isFormDisabled}
                        className="ml-auto h-8 w-28"
                        {...register(`metrics.${idx}.status`)}
                      >
                        <option value="Pass">Pass</option>
                        <option value="Fail">Fail</option>
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Data Drift & Concept Drift */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Data Drift
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mon-dd-status">Detection</Label>
              <Select
                id="mon-dd-status"
                disabled={isFormDisabled}
                {...register("dataDrift.status")}
              >
                {DRIFT_STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mon-dd-sev">Severity</Label>
              <Select
                id="mon-dd-sev"
                disabled={isFormDisabled}
                {...register("dataDrift.severity")}
              >
                {DRIFT_SEVERITY_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Concept Drift
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mon-cd-status">Detection</Label>
              <Select
                id="mon-cd-status"
                disabled={isFormDisabled}
                {...register("conceptDrift.status")}
              >
                {DRIFT_STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mon-cd-sev">Severity</Label>
              <Select
                id="mon-cd-sev"
                disabled={isFormDisabled}
                {...register("conceptDrift.severity")}
              >
                {DRIFT_SEVERITY_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

