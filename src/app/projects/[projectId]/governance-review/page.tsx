"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { History, Lock, Plus, Save, ShieldCheck } from "lucide-react";
import {
  AUDIT_TRAIL_OPTIONS,
  GOVERNANCE_CATEGORIES,
  GOVERNANCE_REVIEW_STATUSES,
} from "@/lib/constants";
import { computeProjectStageGates } from "@/lib/formulas";
import {
  DEFAULT_GOVERNANCE_REVIEW_DATA,
  useGovernanceStore,
} from "@/store/useGovernanceStore";
import { governanceService } from "@/services/governanceService";
import type { GovernanceReviewData } from "@/types/governance";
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

export default function GovernanceReviewPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  const activeRole = useGovernanceStore((s) => s.activeRole);
  const rights = useGovernanceStore(
    (s) => s.accessRights[s.activeRole].governance_review
  );
  const roleAccounts = useGovernanceStore((s) => s.roleAccounts);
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
  const artifact = useGovernanceStore((s) => s.governanceReviews[projectId]);

  const [viewingHistoryVersion, setViewingHistoryVersion] = useState<
    number | null
  >(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const complianceOfficers = roleAccounts.filter(
    (a) => a.role === "Quality Compliance Officer"
  );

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
  });

  const form = useForm<GovernanceReviewData>({
    defaultValues: artifact?.data ?? {
      ...DEFAULT_GOVERNANCE_REVIEW_DATA,
      reviewedBy: complianceOfficers[0]?.name ?? "",
    },
  });

  const { register, handleSubmit, reset } = form;

  useEffect(() => {
    if (artifact) {
      reset(artifact.data);
    } else {
      reset({
        ...DEFAULT_GOVERNANCE_REVIEW_DATA,
        reviewedBy: complianceOfficers[0]?.name ?? "",
      });
    }
    setViewingHistoryVersion(null);
  }, [projectId, artifact?.id, artifact?.version, reset]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeSnapshot =
    viewingHistoryVersion !== null
      ? artifact?.history.find((h) => h.version === viewingHistoryVersion)
      : null;

  // Stage gate check
  if (!gates.governance_review.unlocked) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
          <Lock className="h-8 w-8 text-red-500" />
          <h2 className="text-base font-semibold text-slate-900">
            Governance Review Locked
          </h2>
          <p className="max-w-md text-sm text-slate-500">
            {gates.governance_review.reason}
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
            <strong>View</strong> rights for Governance Review.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!artifact) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Governance Review</CardTitle>
          <CardDescription>
            Review compliance against the Governance Setup baseline. Must be
            Approved (alongside Test = Pass) to unlock Deployment.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {rights.create ? (
            <Button
              onClick={() =>
                governanceService.saveGovernanceReview(projectId, {
                  ...DEFAULT_GOVERNANCE_REVIEW_DATA,
                  reviewedBy: complianceOfficers[0]?.name ?? "",
                })
              }
            >
              <Plus className="h-4 w-4" />
              Start Governance Review
            </Button>
          ) : (
            <Button
              disabled
              title={`Role "${activeRole}" lacks Create right on Governance Review`}
            >
              <Lock className="h-4 w-4" />
              Start Governance Review (No Create Right)
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  const isHistoricalView = viewingHistoryVersion !== null;
  const isApprovedReadOnly = artifact.data.reviewStatus === "Approved";
  const canEditOrApprove = rights.edit || rights.approve;
  const isFormDisabled =
    isHistoricalView || isApprovedReadOnly || !canEditOrApprove;

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const onSave = handleSubmit((values) => {
    if (isFormDisabled) return;
    if (values.reviewStatus === "Approved" && !rights.approve) {
      flashNotice(`Role "${activeRole}" lacks Approve right on Governance Review.`);
      return;
    }
    governanceService.saveGovernanceReview(projectId, values);
    flashNotice(`Governance Review saved (${values.reviewStatus}).`);
  });

  const setupData = governanceSetup?.data;

  return (
    <div className="space-y-6">
      {/* Artifact Metadata Header */}
      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold">Governance Review</h2>
                <Badge variant="outline" className="font-mono">
                  {artifact.id}
                </Badge>
                <Badge variant="secondary">
                  v{activeSnapshot ? activeSnapshot.version : artifact.version}
                  {isHistoricalView ? " (Read-only history)" : ""}
                </Badge>
                <Badge
                  variant={
                    (activeSnapshot?.data.reviewStatus ??
                      artifact.data.reviewStatus) === "Approved"
                      ? "success"
                      : (activeSnapshot?.data.reviewStatus ??
                            artifact.data.reviewStatus) === "Rejected" ||
                          (activeSnapshot?.data.reviewStatus ??
                            artifact.data.reviewStatus) === "Flagged"
                        ? "destructive"
                        : "warning"
                  }
                >
                  {activeSnapshot?.data.reviewStatus ??
                    artifact.data.reviewStatus}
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
                  disabled={!canEditOrApprove}
                  onClick={() => {
                    governanceService.createNewGovernanceReviewVersion(
                      projectId
                    );
                    flashNotice(
                      `Created v${artifact.version + 1} (Under re-review).`
                    );
                  }}
                >
                  Re-review (Create v{artifact.version + 1})
                </Button>
              )}

              {!isHistoricalView && !isApprovedReadOnly && (
                <Button
                  type="button"
                  disabled={!canEditOrApprove}
                  onClick={onSave}
                >
                  <Save className="h-4 w-4" />
                  Save Review
                </Button>
              )}
            </div>
          </div>

          {savedNotice && (
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info">{savedNotice}</Badge>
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
                v{artifact.version} ({artifact.data.reviewStatus})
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
                  v{snap.version} ({snap.data.reviewStatus})
                </Button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Inherited Baseline from Governance Setup (Read-only) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-slate-500" />
            Inherited Baseline from Governance Setup (Read-Only)
          </CardTitle>
          <CardDescription>
            {governanceSetup
              ? `Source: ${governanceSetup.id} v${governanceSetup.version} (${governanceSetup.status})`
              : "No Governance Setup found."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!setupData || setupData.selectedCategories.length === 0 ? (
            <p className="text-sm text-slate-500">
              No governance categories were selected in Governance Setup.
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {GOVERNANCE_CATEGORIES.filter((c) =>
                setupData.selectedCategories.includes(c.key)
              ).map((cat) => (
                <div
                  key={cat.key}
                  className="rounded-md border border-slate-200 bg-slate-50 p-3 text-xs space-y-1"
                >
                  <p className="font-semibold text-slate-900">{cat.label}</p>
                  {cat.key === "data_ethics" && (
                    <>
                      <p>Consent: {setupData.dataEthics.consentBasis}</p>
                      <p>
                        Sourced legally/ethically:{" "}
                        {setupData.dataEthics.sourcedLegallyEthically}
                      </p>
                      <p>
                        Vulnerable population:{" "}
                        {setupData.dataEthics.vulnerablePopulation}
                      </p>
                    </>
                  )}
                  {cat.key === "transparency" && (
                    <>
                      <p>Disclosure: {setupData.transparency.disclosureMethod}</p>
                      <p>Awareness: {setupData.transparency.userAwarenessLevel}</p>
                      <p>Explanation: {setupData.transparency.explanation}</p>
                    </>
                  )}
                  {cat.key === "human_oversight" && (
                    <>
                      <p>Level: {setupData.humanOversight.level}</p>
                      <p>Override: {setupData.humanOversight.override}</p>
                      <p>Escalation: {setupData.humanOversight.escalation}</p>
                    </>
                  )}
                  {cat.key === "accountability" && (
                    <>
                      <p>Sign-off: {setupData.accountability.signOff}</p>
                      <p>Ownership: {setupData.accountability.ownershipRecord}</p>
                    </>
                  )}
                  {cat.key === "responsible_ai_policy" && (
                    <>
                      <p>
                        Policy: {setupData.responsibleAiPolicy.policyReference}
                      </p>
                      <p>
                        Prohibited use:{" "}
                        {setupData.responsibleAiPolicy.prohibitedUseCheck}
                      </p>
                      <p>
                        Cadence: {setupData.responsibleAiPolicy.reviewCadence}
                      </p>
                    </>
                  )}
                  {cat.key === "regulatory_compliance" && (
                    <p>
                      Frameworks:{" "}
                      {setupData.regulatoryCompliance.frameworks.join(", ") ||
                        "None"}
                      {setupData.regulatoryCompliance.otherLaw
                        ? ` (${setupData.regulatoryCompliance.otherLaw})`
                        : ""}
                    </p>
                  )}
                  {cat.key === "third_party_sharing" && (
                    <>
                      <p>Sharing: {setupData.thirdPartySharing.sharingBasis}</p>
                      <p>Type: {setupData.thirdPartySharing.thirdPartyType}</p>
                      <p>
                        Cross-border:{" "}
                        {setupData.thirdPartySharing.crossBorderTransfer}
                      </p>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Review Decision Form */}
      <Card>
        <CardHeader>
          <CardTitle>Compliance Review Decision</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="gr-status">Status</Label>
            <Select
              id="gr-status"
              disabled={isFormDisabled}
              {...register("reviewStatus")}
            >
              {GOVERNANCE_REVIEW_STATUSES.map((st) => (
                <option
                  key={st}
                  value={st}
                  disabled={st === "Approved" && !rights.approve}
                >
                  {st}
                  {st === "Approved" && !rights.approve
                    ? " (Requires Approve right)"
                    : ""}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="gr-audit">Audit Trail</Label>
            <Select
              id="gr-audit"
              disabled={isFormDisabled}
              {...register("auditTrail")}
            >
              {AUDIT_TRAIL_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="gr-reviewer">
              Reviewed By (Compliance Officer)
            </Label>
            <Select
              id="gr-reviewer"
              disabled={isFormDisabled}
              {...register("reviewedBy")}
            >
              <option value="">Select Compliance Officer</option>
              {complianceOfficers.map((co) => (
                <option key={co.id} value={co.name}>
                  {co.name} ({co.username})
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

