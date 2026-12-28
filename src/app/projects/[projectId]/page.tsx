"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useGovernanceStore } from "@/store/useGovernanceStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { isFeasibilityBlocked } from "@/lib/formulas";

export default function ProjectOverviewPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;
  const project = useGovernanceStore((s) =>
    s.projects.find((p) => p.id === projectId)
  );
  const feasibility = useGovernanceStore((s) => s.feasibilities[projectId]);

  if (!project) return null;

  const blocked = feasibility ? isFeasibilityBlocked(feasibility.data) : false;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Project Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Project ID</span>
            <span className="font-mono font-medium">{project.id}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Project Title</span>
            <span className="font-medium">{project.title}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Primary Client / Owner</span>
            <span className="font-medium">{project.primaryClientOwner}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Project Manager</span>
            <span className="font-medium">{project.projectManager}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Created By</span>
            <span>{project.createdBy}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Next Stage: Feasibility Assessment</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Current Status</span>
            {feasibility ? (
              <div className="flex items-center gap-2">
                <Badge variant="outline">v{feasibility.version}</Badge>
                <Badge
                  variant={
                    blocked
                      ? "destructive"
                      : feasibility.status === "Approved"
                        ? "success"
                        : "warning"
                  }
                >
                  {blocked ? "Blocked (No)" : feasibility.status}
                </Badge>
              </div>
            ) : (
              <Badge variant="secondary">Not started</Badge>
            )}
          </div>
          <p className="text-slate-600">
            Complete the Feasibility Assessment to evaluate Data, Timeline,
            Compute, Team, and Budget before unlocking Business Story Case and
            Governance Setup.
          </p>
          <Link href={`/projects/${projectId}/feasibility`}>
            <Button>
              Open Feasibility Assessment
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

