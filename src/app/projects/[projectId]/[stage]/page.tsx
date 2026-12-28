"use client";

import { useParams } from "next/navigation";
import { Lock } from "lucide-react";
import { PROJECT_STAGES } from "@/lib/constants";
import { computeProjectStageGates } from "@/lib/formulas";
import { useGovernanceStore } from "@/store/useGovernanceStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function ProjectStagePlaceholderPage() {
  const params = useParams<{ projectId: string; stage: string }>();
  const stageMeta = PROJECT_STAGES.find((s) => s.slug === params.stage);
  const project = useGovernanceStore((s) =>
    s.projects.find((p) => p.id === params.projectId)
  );
  const feasibility = useGovernanceStore(
    (s) => s.feasibilities[params.projectId]
  );
  const businessStories = useGovernanceStore(
    (s) => s.businessStories[params.projectId]
  );
  const governanceSetup = useGovernanceStore(
    (s) => s.governanceSetups[params.projectId]
  );
  const problemAnalysis = useGovernanceStore(
    (s) => s.problemAnalyses[params.projectId]
  );
  const dataStories = useGovernanceStore(
    (s) => s.dataStories[params.projectId]
  );
  const modelStories = useGovernanceStore(
    (s) => s.modelStories[params.projectId]
  );
  const testStory = useGovernanceStore((s) => s.testStories[params.projectId]);
  const governanceReview = useGovernanceStore(
    (s) => s.governanceReviews[params.projectId]
  );
  const deployments = useGovernanceStore(
    (s) => s.deployments[params.projectId]
  );

  const businessStoryComplete = (businessStories ?? []).some(
    (br) => br.status === "Submitted" || br.status === "Approved"
  );
  const governanceSetupComplete =
    governanceSetup?.status === "Submitted" ||
    governanceSetup?.status === "Approved";
  const problemAnalysisComplete =
    problemAnalysis?.status === "Submitted" ||
    problemAnalysis?.status === "Approved";
  const dataStoryComplete = (dataStories ?? []).some(
    (dc) => dc.status === "Submitted" || dc.status === "Approved"
  );
  const modelStoryComplete = (modelStories ?? []).some(
    (mc) => mc.status === "Submitted" || mc.status === "Approved"
  );
  const testResultPass = testStory?.data.overallResult === "Pass";
  const governanceReviewApproved =
    governanceReview?.data.reviewStatus === "Approved";
  const deploymentComplete = (deployments ?? []).some(
    (d) => d.status === "Submitted" || d.status === "Approved"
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
    modelStoryComplete,
    testResultPass,
    governanceReviewApproved,
    deploymentComplete,
  });

  const gate = stageMeta ? gates[stageMeta.key] : undefined;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{stageMeta?.label ?? "Stage"}</CardTitle>
        <Badge variant={gate?.unlocked ? "secondary" : "destructive"}>
          {gate?.unlocked ? "Not Configured" : "Locked"}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-slate-600">
        {gate && !gate.unlocked ? (
          <div className="flex items-center gap-2 text-red-700">
            <Lock className="h-4 w-4" />
            <span>{gate.reason ?? "This stage is currently locked."}</span>
          </div>
        ) : (
          <p>This stage has not been configured for this project yet.</p>
        )}
      </CardContent>
    </Card>
  );
}

