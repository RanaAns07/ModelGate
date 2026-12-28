"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, CheckCircle2, GitBranch, History } from "lucide-react";
import { useGovernanceStore } from "@/store/useGovernanceStore";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

function formatTimestamp(iso?: string): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

interface LedgerRow {
  stage: string;
  slug: string;
  id: string;
  version: number;
  archivedCount: number;
  status: string;
  editedBy: string;
  editedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  upstream: string;
}

export default function ProjectTraceabilityPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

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
  const retraining = useGovernanceStore((s) => s.retrainings[projectId]);

  const ledger: LedgerRow[] = [];

  if (feasibility) {
    ledger.push({
      stage: "Feasibility Assessment",
      slug: "feasibility",
      id: feasibility.id,
      version: feasibility.version,
      archivedCount: feasibility.history.length,
      status: feasibility.status,
      editedBy: feasibility.editedBy,
      editedAt: feasibility.editedAt,
      approvedBy: feasibility.approvedBy,
      approvedAt: feasibility.approvedAt,
      upstream: feasibility.upstreamLinks
        .map((l) => l.artifactId)
        .join(", "),
    });
  }

  for (const br of businessStories) {
    ledger.push({
      stage: "Business Story Case",
      slug: "business-story",
      id: br.id,
      version: br.version,
      archivedCount: br.history.length,
      status: br.status,
      editedBy: br.editedBy,
      editedAt: br.editedAt,
      approvedBy: br.approvedBy,
      approvedAt: br.approvedAt,
      upstream: br.upstreamLinks.map((l) => l.artifactId).join(", "),
    });
  }

  if (governanceSetup) {
    ledger.push({
      stage: "Governance Setup",
      slug: "governance-setup",
      id: governanceSetup.id,
      version: governanceSetup.version,
      archivedCount: governanceSetup.history.length,
      status: governanceSetup.status,
      editedBy: governanceSetup.editedBy,
      editedAt: governanceSetup.editedAt,
      approvedBy: governanceSetup.approvedBy,
      approvedAt: governanceSetup.approvedAt,
      upstream: governanceSetup.upstreamLinks
        .map((l) => l.artifactId)
        .join(", "),
    });
  }

  if (problemAnalysis) {
    ledger.push({
      stage: "Problem Analysis",
      slug: "problem-analysis",
      id: problemAnalysis.id,
      version: problemAnalysis.version,
      archivedCount: problemAnalysis.history.length,
      status: problemAnalysis.status,
      editedBy: problemAnalysis.editedBy,
      editedAt: problemAnalysis.editedAt,
      approvedBy: problemAnalysis.approvedBy,
      approvedAt: problemAnalysis.approvedAt,
      upstream: problemAnalysis.upstreamLinks
        .map((l) => l.artifactId)
        .join(", "),
    });
  }

  for (const dc of dataStories) {
    ledger.push({
      stage: "Data Story Case",
      slug: "data-story",
      id: dc.id,
      version: dc.version,
      archivedCount: dc.history.length,
      status: dc.status,
      editedBy: dc.editedBy,
      editedAt: dc.editedAt,
      approvedBy: dc.approvedBy,
      approvedAt: dc.approvedAt,
      upstream: dc.upstreamLinks.map((l) => l.artifactId).join(", "),
    });
  }

  for (const mc of modelStories) {
    ledger.push({
      stage: "Model Story Case",
      slug: "model-story",
      id: mc.id,
      version: mc.version,
      archivedCount: mc.history.length,
      status: mc.status,
      editedBy: mc.editedBy,
      editedAt: mc.editedAt,
      approvedBy: mc.approvedBy,
      approvedAt: mc.approvedAt,
      upstream: mc.upstreamLinks.map((l) => l.artifactId).join(", "),
    });
  }

  if (testStory) {
    ledger.push({
      stage: "Test Story Case",
      slug: "test-story",
      id: testStory.id,
      version: testStory.version,
      archivedCount: testStory.history.length,
      status: `${testStory.status} (${testStory.data.overallResult})`,
      editedBy: testStory.editedBy,
      editedAt: testStory.editedAt,
      approvedBy: testStory.approvedBy,
      approvedAt: testStory.approvedAt,
      upstream: testStory.upstreamLinks.map((l) => l.artifactId).join(", "),
    });
  }

  if (governanceReview) {
    ledger.push({
      stage: "Governance Review",
      slug: "governance-review",
      id: governanceReview.id,
      version: governanceReview.version,
      archivedCount: governanceReview.history.length,
      status: governanceReview.data.reviewStatus,
      editedBy: governanceReview.editedBy,
      editedAt: governanceReview.editedAt,
      approvedBy: governanceReview.approvedBy,
      approvedAt: governanceReview.approvedAt,
      upstream: governanceReview.upstreamLinks
        .map((l) => l.artifactId)
        .join(", "),
    });
  }

  for (const dep of deployments) {
    ledger.push({
      stage: "Deployment",
      slug: "deployment",
      id: dep.id,
      version: dep.version,
      archivedCount: dep.history.length,
      status: `${dep.status} (${dep.data.environment})`,
      editedBy: dep.editedBy,
      editedAt: dep.editedAt,
      approvedBy: dep.approvedBy,
      approvedAt: dep.approvedAt,
      upstream: dep.upstreamLinks.map((l) => l.artifactId).join(", "),
    });
  }

  if (monitoring) {
    ledger.push({
      stage: "Monitoring",
      slug: "monitoring",
      id: monitoring.id,
      version: monitoring.version,
      archivedCount: monitoring.history.length,
      status: `${monitoring.data.issuesFound} issue(s)`,
      editedBy: monitoring.editedBy,
      editedAt: monitoring.editedAt,
      upstream: monitoring.upstreamLinks.map((l) => l.artifactId).join(", "),
    });
  }

  if (retraining) {
    ledger.push({
      stage: "Retraining",
      slug: "retraining",
      id: retraining.id,
      version: retraining.version,
      archivedCount: retraining.history.length,
      status: `${retraining.data.decision} → ${retraining.data.returnsTo}`,
      editedBy: retraining.editedBy,
      editedAt: retraining.editedAt,
      approvedBy: retraining.approvedBy,
      approvedAt: retraining.approvedAt,
      upstream: retraining.upstreamLinks.map((l) => l.artifactId).join(", "),
    });
  }

  return (
    <div className="space-y-6">
      {/* Deployment -> Model -> Data -> Business Story -> Approvals Chain */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-slate-600" />
            End-to-End Traceability Chain
          </CardTitle>
          <CardDescription>
            Deployment → Model Story → Data Story → Business Story → Approvals
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {deployments.length === 0 ? (
            <p className="text-sm text-slate-500">
              No deployments created yet. Complete Testing (Pass) and Governance
              Review (Approved) to create a deployment and populate the full
              lineage chain.
            </p>
          ) : (
            deployments.map((dep) => {
              const mc = modelStories.find(
                (m) => m.id === dep.data.modelStoryId
              );
              const dcs = (mc?.data.dataStoryIds ?? [])
                .map((id) => dataStories.find((d) => d.id === id))
                .filter(Boolean);
              const br = businessStories.find(
                (b) => b.id === dep.data.businessStoryId
              );

              return (
                <div
                  key={dep.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Link
                      href={`/projects/${projectId}/deployment`}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-medium hover:bg-slate-100"
                    >
                      <span className="font-mono font-bold">{dep.id}</span> v
                      {dep.version} ({dep.data.environment})
                    </Link>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    <Link
                      href={`/projects/${projectId}/model-story`}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-medium hover:bg-slate-100"
                    >
                      <span className="font-mono font-bold">
                        {mc?.id ?? dep.data.modelStoryId}
                      </span>{" "}
                      {mc ? `v${mc.version}` : ""}
                    </Link>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    <Link
                      href={`/projects/${projectId}/data-story`}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-medium hover:bg-slate-100"
                    >
                      <span className="font-mono font-bold">
                        {dcs.length > 0
                          ? dcs.map((d) => `${d!.id} v${d!.version}`).join(", ")
                          : dep.data.dataVersion}
                      </span>
                    </Link>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    <Link
                      href={`/projects/${projectId}/business-story`}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-medium hover:bg-slate-100"
                    >
                      <span className="font-mono font-bold">
                        {br?.id ?? dep.data.businessStoryId}
                      </span>{" "}
                      {br ? `v${br.version}` : ""}
                    </Link>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    <div className="inline-flex flex-wrap items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-emerald-900">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        Test: {testStory?.data.overallResult ?? "—"} · Gov
                        Review: {governanceReview?.data.reviewStatus ?? "—"}
                        {dep.approvedBy ? ` · Deployed: ${dep.approvedBy}` : ""}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {/* Complete Artifact Version History & Approvals Ledger */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-4 w-4 text-slate-600" />
            Artifact Version History &amp; Approvals ({ledger.length})
          </CardTitle>
          <CardDescription>
            Every artifact in this project, its current version, archived
            read-only versions, upstream links, and approval audit trail.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-2 pr-3">Stage</th>
                  <th className="py-2 pr-3">ID</th>
                  <th className="py-2 pr-3">Version</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Upstream</th>
                  <th className="py-2 pr-3">Last Edited</th>
                  <th className="py-2">Approved By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ledger.map((row) => (
                  <tr key={`${row.stage}-${row.id}`} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3 font-medium">
                      <Link
                        href={`/projects/${projectId}/${row.slug}`}
                        className="hover:underline"
                      >
                        {row.stage}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs text-slate-600">
                      {row.id}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge variant="outline">v{row.version}</Badge>
                      {row.archivedCount > 0 && (
                        <span className="ml-1.5 text-xs text-slate-500">
                          (+{row.archivedCount} read-only)
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge variant="secondary">{row.status}</Badge>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs text-slate-500">
                      {row.upstream || "—"}
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-slate-600">
                      {row.editedBy}
                      <div className="text-slate-400">
                        {formatTimestamp(row.editedAt)}
                      </div>
                    </td>
                    <td className="py-2.5 text-xs text-slate-600">
                      {row.approvedBy ? (
                        <>
                          {row.approvedBy}
                          <div className="text-slate-400">
                            {formatTimestamp(row.approvedAt)}
                          </div>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

