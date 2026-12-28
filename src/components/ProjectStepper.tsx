"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ban, CheckCircle2, Circle, Lock } from "lucide-react";
import { PROJECT_STAGES } from "@/lib/constants";
import { computeProjectStageGates } from "@/lib/formulas";
import { useGovernanceStore } from "@/store/useGovernanceStore";
import { cn } from "@/lib/utils";

interface ProjectStepperProps {
  projectId: string;
}

export function ProjectStepper({ projectId }: ProjectStepperProps) {
  const pathname = usePathname();
  const project = useGovernanceStore((s) =>
    s.projects.find((p) => p.id === projectId)
  );
  const feasibility = useGovernanceStore((s) => s.feasibilities[projectId]);
  const businessStories = useGovernanceStore(
    (s) => s.businessStories[projectId]
  );
  const governanceSetup = useGovernanceStore(
    (s) => s.governanceSetups[projectId]
  );
  const problemAnalysis = useGovernanceStore(
    (s) => s.problemAnalyses[projectId]
  );
  const dataStories = useGovernanceStore((s) => s.dataStories[projectId]);
  const modelStories = useGovernanceStore((s) => s.modelStories[projectId]);
  const testStory = useGovernanceStore((s) => s.testStories[projectId]);
  const governanceReview = useGovernanceStore(
    (s) => s.governanceReviews[projectId]
  );
  const deployments = useGovernanceStore((s) => s.deployments[projectId]);
  const monitoring = useGovernanceStore((s) => s.monitorings[projectId]);
  const retraining = useGovernanceStore((s) => s.retrainings[projectId]);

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
  const monitoringComplete = Boolean(monitoring) || Boolean(retraining);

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
    monitoringComplete,
  });

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
          ML Governance Lifecycle
        </span>
        {gates.feasibility.blockedByFeasibility && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700">
            <Ban className="h-3.5 w-3.5" />
            Feasibility &ldquo;No&rdquo; — all later stages locked
          </span>
        )}
      </div>

      <ol className="flex flex-wrap items-center gap-2">
        {PROJECT_STAGES.map((stage, idx) => {
          const gate = gates[stage.key];
          const href =
            stage.key === "project"
              ? `/projects/${projectId}`
              : `/projects/${projectId}/${stage.slug}`;
          const isCurrent =
            stage.key === "project"
              ? pathname === `/projects/${projectId}`
              : pathname === href;

          const baseClasses = cn(
            "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors",
            isCurrent
              ? "border-slate-900 bg-slate-900 text-white"
              : gate.blockedByFeasibility
                ? "cursor-not-allowed border-red-200 bg-red-50/70 text-red-700 opacity-85"
                : !gate.unlocked
                  ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400"
                  : gate.completed
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          );

          const icon = gate.blockedByFeasibility ? (
            <Ban className="h-3.5 w-3.5 shrink-0" />
          ) : !gate.unlocked ? (
            <Lock className="h-3.5 w-3.5 shrink-0" />
          ) : gate.completed ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Circle className="h-3.5 w-3.5 shrink-0" />
          );

          const content = (
            <>
              {icon}
              <span>
                {idx + 1}. {stage.label}
              </span>
            </>
          );

          return (
            <li key={stage.key} className="flex items-center gap-2">
              {gate.unlocked ? (
                <Link href={href} className={baseClasses} title={gate.reason}>
                  {content}
                </Link>
              ) : (
                <span
                  className={baseClasses}
                  title={gate.reason ?? "Stage locked"}
                  aria-disabled="true"
                >
                  {content}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

