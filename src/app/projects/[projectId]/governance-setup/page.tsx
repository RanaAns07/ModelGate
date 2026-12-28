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
  CONSENT_BASIS_OPTIONS,
  CROSS_BORDER_TRANSFER_OPTIONS,
  DATA_SOURCED_ETHICALLY_OPTIONS,
  DISCLOSURE_METHOD_OPTIONS,
  ESCALATION_OPTIONS,
  EXPLANATION_OPTIONS,
  GOVERNANCE_CATEGORIES,
  HUMAN_OVERSIGHT_LEVEL_OPTIONS,
  HUMAN_OVERRIDE_OPTIONS,
  OWNERSHIP_RECORD_OPTIONS,
  POLICY_REFERENCE_OPTIONS,
  PROHIBITED_USE_CHECK_OPTIONS,
  REGULATORY_COMPLIANCE_OPTIONS,
  REVIEW_CADENCE_OPTIONS,
  SHARING_BASIS_OPTIONS,
  SIGN_OFF_OPTIONS,
  THIRD_PARTY_TYPE_OPTIONS,
  USER_AWARENESS_LEVEL_OPTIONS,
  VULNERABLE_POPULATION_OPTIONS,
  type GovernanceCategoryKey,
} from "@/lib/constants";
import { computeProjectStageGates } from "@/lib/formulas";
import {
  DEFAULT_GOVERNANCE_SETUP_DATA,
  useGovernanceStore,
} from "@/store/useGovernanceStore";
import { governanceService } from "@/services/governanceService";
import type { GovernanceSetupData } from "@/types/governance";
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

export default function GovernanceSetupPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  const activeRole = useGovernanceStore((s) => s.activeRole);
  const rights = useGovernanceStore(
    (s) => s.accessRights[s.activeRole].governance_setup
  );
  const project = useGovernanceStore((s) =>
    s.projects.find((p) => p.id === projectId)
  );
  const feasibility = useGovernanceStore((s) => s.feasibilities[projectId]);
  const artifact = useGovernanceStore((s) => s.governanceSetups[projectId]);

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

  const form = useForm<GovernanceSetupData>({
    defaultValues: artifact?.data ?? DEFAULT_GOVERNANCE_SETUP_DATA,
  });

  const { register, control, handleSubmit, reset, setValue, getValues } = form;

  useEffect(() => {
    if (artifact) {
      reset(artifact.data);
    } else {
      reset(DEFAULT_GOVERNANCE_SETUP_DATA);
    }
    setViewingHistoryVersion(null);
  }, [projectId, artifact?.id, artifact?.version, reset]); // eslint-disable-line react-hooks/exhaustive-deps

  const watched = useWatch({ control });
  const activeSnapshot =
    viewingHistoryVersion !== null
      ? artifact?.history.find((h) => h.version === viewingHistoryVersion)
      : null;

  const displayData: GovernanceSetupData =
    activeSnapshot?.data ??
    ({
      ...DEFAULT_GOVERNANCE_SETUP_DATA,
      ...watched,
      selectedCategories:
        (watched.selectedCategories as GovernanceCategoryKey[] | undefined) ??
        DEFAULT_GOVERNANCE_SETUP_DATA.selectedCategories,
      regulatoryCompliance: {
        frameworks:
          (watched.regulatoryCompliance?.frameworks as string[] | undefined) ??
          DEFAULT_GOVERNANCE_SETUP_DATA.regulatoryCompliance.frameworks,
        otherLaw: watched.regulatoryCompliance?.otherLaw ?? "",
      },
    } as GovernanceSetupData);

  if (!gates.governance_setup.unlocked) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
          <Lock className="h-8 w-8 text-red-500" />
          <h2 className="text-base font-semibold text-slate-900">
            Governance &amp; Compliance Setup Locked
          </h2>
          <p className="max-w-md text-sm text-slate-500">
            {gates.governance_setup.reason}
          </p>
        </CardContent>
      </Card>
    );
  }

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
            <strong>View</strong> rights for Governance &amp; Compliance Setup.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!artifact) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Governance &amp; Compliance Setup</CardTitle>
          <CardDescription>
            Establish the governance baseline for this project.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {rights.create ? (
            <Button
              onClick={() =>
                governanceService.saveGovernanceSetup(
                  projectId,
                  DEFAULT_GOVERNANCE_SETUP_DATA,
                  "Draft"
                )
              }
            >
              <Plus className="h-4 w-4" />
              Create Governance Setup
            </Button>
          ) : (
            <Button
              disabled
              title={`Role "${activeRole}" lacks Create right on Governance & Compliance Setup`}
            >
              <Lock className="h-4 w-4" />
              Create Governance Setup (No Create Right)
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
      governanceService.saveGovernanceSetup(projectId, values, nextStatus);
      flashNotice(
        nextStatus === "Submitted"
          ? "Governance Setup submitted."
          : "Governance Setup draft saved."
      );
    });

  const toggleCategory = (cat: GovernanceCategoryKey) => {
    if (isFormDisabled) return;
    const current = getValues("selectedCategories");
    const next = current.includes(cat)
      ? current.filter((c) => c !== cat)
      : [...current, cat];
    setValue("selectedCategories", next, { shouldDirty: true });
  };

  const toggleRegulation = (fw: string) => {
    if (isFormDisabled) return;
    const current = getValues("regulatoryCompliance.frameworks");
    const next = current.includes(fw)
      ? current.filter((item) => item !== fw)
      : [...current, fw];
    setValue("regulatoryCompliance.frameworks", next, { shouldDirty: true });
  };

  const isTicked = (cat: GovernanceCategoryKey) =>
    displayData.selectedCategories.includes(cat);

  return (
    <div className="space-y-6">
      {/* Artifact Metadata Header */}
      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold">
                  Governance &amp; Compliance Setup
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
                      .join(", ")}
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
                    governanceService.createNewGovernanceSetupVersion(projectId);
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
                      governanceService.updateGovernanceSetupStatus(
                        projectId,
                        "Approved"
                      );
                      flashNotice("Governance Setup approved.");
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
                      governanceService.updateGovernanceSetupStatus(
                        projectId,
                        "Rejected"
                      );
                      flashNotice("Governance Setup rejected.");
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

      {/* Category Checkboxes */}
      <Card>
        <CardHeader>
          <CardTitle>Governance Categories</CardTitle>
          <CardDescription>
            Tick the applicable categories. Only ticked category sections are
            shown below.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {GOVERNANCE_CATEGORIES.map((cat) => (
              <label
                key={cat.key}
                className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm font-medium cursor-pointer hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  checked={isTicked(cat.key)}
                  disabled={isFormDisabled}
                  onChange={() => toggleCategory(cat.key)}
                  className="h-4 w-4 rounded border-slate-300"
                />
                <span>{cat.label}</span>
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Conditional Sections — shown ONLY when ticked */}
      {isTicked("data_ethics") && (
        <Card>
          <CardHeader>
            <CardTitle>Data Ethics</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="gov-consent">Consent Basis</Label>
              <Select
                id="gov-consent"
                disabled={isFormDisabled}
                {...register("dataEthics.consentBasis")}
              >
                {CONSENT_BASIS_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gov-sourced">Data Sourced Legally/Ethically</Label>
              <Select
                id="gov-sourced"
                disabled={isFormDisabled}
                {...register("dataEthics.sourcedLegallyEthically")}
              >
                {DATA_SOURCED_ETHICALLY_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gov-vulnerable">
                Vulnerable Population Involvement
              </Label>
              <Select
                id="gov-vulnerable"
                disabled={isFormDisabled}
                {...register("dataEthics.vulnerablePopulation")}
              >
                {VULNERABLE_POPULATION_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </Select>
            </div>
          </CardContent>
        </Card>
      )}

      {isTicked("transparency") && (
        <Card>
          <CardHeader>
            <CardTitle>Transparency</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="gov-disclosure">Disclosure Method</Label>
              <Select
                id="gov-disclosure"
                disabled={isFormDisabled}
                {...register("transparency.disclosureMethod")}
              >
                {DISCLOSURE_METHOD_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gov-awareness">User Awareness Level</Label>
              <Select
                id="gov-awareness"
                disabled={isFormDisabled}
                {...register("transparency.userAwarenessLevel")}
              >
                {USER_AWARENESS_LEVEL_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gov-explanation">Explanation</Label>
              <Select
                id="gov-explanation"
                disabled={isFormDisabled}
                {...register("transparency.explanation")}
              >
                {EXPLANATION_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </Select>
            </div>
          </CardContent>
        </Card>
      )}

      {isTicked("human_oversight") && (
        <Card>
          <CardHeader>
            <CardTitle>Human Oversight</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="gov-oversight-level">Level</Label>
              <Select
                id="gov-oversight-level"
                disabled={isFormDisabled}
                {...register("humanOversight.level")}
              >
                {HUMAN_OVERSIGHT_LEVEL_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gov-override">Override</Label>
              <Select
                id="gov-override"
                disabled={isFormDisabled}
                {...register("humanOversight.override")}
              >
                {HUMAN_OVERRIDE_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gov-escalation">Escalation</Label>
              <Select
                id="gov-escalation"
                disabled={isFormDisabled}
                {...register("humanOversight.escalation")}
              >
                {ESCALATION_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </Select>
            </div>
          </CardContent>
        </Card>
      )}

      {isTicked("accountability") && (
        <Card>
          <CardHeader>
            <CardTitle>Accountability</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="gov-signoff">Sign-Off</Label>
                <Select
                  id="gov-signoff"
                  disabled={isFormDisabled}
                  {...register("accountability.signOff")}
                >
                  {SIGN_OFF_OPTIONS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="gov-ownership">Ownership Record</Label>
                <Select
                  id="gov-ownership"
                  disabled={isFormDisabled}
                  {...register("accountability.ownershipRecord")}
                >
                  {OWNERSHIP_RECORD_OPTIONS.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <ReviewNote
              kind="question"
              question="Confirm Ownership Record options ('Yes, named owner per deployment' / 'No, team lead')."
            />
          </CardContent>
        </Card>
      )}

      {isTicked("responsible_ai_policy") && (
        <Card>
          <CardHeader>
            <CardTitle>Responsible AI Policy</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="gov-policy-ref">Policy Reference</Label>
              <Select
                id="gov-policy-ref"
                disabled={isFormDisabled}
                {...register("responsibleAiPolicy.policyReference")}
              >
                {POLICY_REFERENCE_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gov-prohibited">
                Prohibited Use Check (surveillance, discrimination)
              </Label>
              <Select
                id="gov-prohibited"
                disabled={isFormDisabled}
                {...register("responsibleAiPolicy.prohibitedUseCheck")}
              >
                {PROHIBITED_USE_CHECK_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gov-cadence">Review Cadence</Label>
              <Select
                id="gov-cadence"
                disabled={isFormDisabled}
                {...register("responsibleAiPolicy.reviewCadence")}
              >
                {REVIEW_CADENCE_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </Select>
            </div>
          </CardContent>
        </Card>
      )}

      {isTicked("regulatory_compliance") && (
        <Card>
          <CardHeader>
            <CardTitle>Regulatory Compliance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {REGULATORY_COMPLIANCE_OPTIONS.map((fw) => (
                <label
                  key={fw}
                  className="inline-flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm cursor-pointer hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={displayData.regulatoryCompliance.frameworks.includes(
                      fw
                    )}
                    disabled={isFormDisabled}
                    onChange={() => toggleRegulation(fw)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  <span>{fw}</span>
                </label>
              ))}
            </div>

            {displayData.regulatoryCompliance.frameworks.includes(
              "Other data protection law"
            ) && (
              <div className="space-y-1.5">
                <Label htmlFor="gov-other-law">Other Data Protection Law</Label>
                <Input
                  id="gov-other-law"
                  placeholder="Specify applicable data protection law"
                  disabled={isFormDisabled}
                  {...register("regulatoryCompliance.otherLaw")}
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {isTicked("third_party_sharing") && (
        <Card>
          <CardHeader>
            <CardTitle>Third-Party Data Sharing</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="gov-sharing-basis">Sharing Basis</Label>
              <Select
                id="gov-sharing-basis"
                disabled={isFormDisabled}
                {...register("thirdPartySharing.sharingBasis")}
              >
                {SHARING_BASIS_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gov-third-party-type">Third-Party Type</Label>
              <Select
                id="gov-third-party-type"
                disabled={isFormDisabled}
                {...register("thirdPartySharing.thirdPartyType")}
              >
                {THIRD_PARTY_TYPE_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gov-cross-border">Cross-Border Transfer</Label>
              <Select
                id="gov-cross-border"
                disabled={isFormDisabled}
                {...register("thirdPartySharing.crossBorderTransfer")}
              >
                {CROSS_BORDER_TRANSFER_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </Select>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

