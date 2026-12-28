"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, GitBranch } from "lucide-react";
import { useGovernanceStore } from "@/store/useGovernanceStore";
import { ProjectStepper } from "@/components/ProjectStepper";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export default function ProjectDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;
  const project = useGovernanceStore((s) =>
    s.projects.find((p) => p.id === projectId)
  );

  if (!project) {
    return (
      <div className="space-y-4">
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
        <Card>
          <CardContent className="py-10 text-center text-sm text-slate-500">
            Project <strong>{projectId}</strong> was not found.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/projects"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Projects
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {project.title}
            </h1>
            <Badge variant="outline">{project.id}</Badge>
          </div>
          <p className="text-sm text-slate-500">
            Client/Owner:{" "}
            <span className="font-medium text-slate-700">
              {project.primaryClientOwner}
            </span>{" "}
            · Project Manager:{" "}
            <span className="font-medium text-slate-700">
              {project.projectManager}
            </span>
          </p>
        </div>

        <Link
          href={`/projects/${projectId}/traceability`}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
        >
          <GitBranch className="h-3.5 w-3.5" />
          Traceability &amp; Version History
        </Link>
      </div>

      <ProjectStepper projectId={projectId} />

      <div>{children}</div>
    </div>
  );
}

