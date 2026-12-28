"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, FolderKanban, Lock, Plus } from "lucide-react";
import { useGovernanceStore } from "@/store/useGovernanceStore";
import { governanceService } from "@/services/governanceService";
import { isFeasibilityBlocked } from "@/lib/formulas";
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

const addProjectSchema = z.object({
  title: z.string().trim().min(2, "Project Title is required"),
  primaryClientOwner: z
    .string()
    .trim()
    .min(2, "Primary Client/Owner is required"),
  projectManager: z.string().trim().min(1, "Project Manager is required"),
});

type AddProjectFormValues = z.infer<typeof addProjectSchema>;

export default function ProjectsPage() {
  const activeRole = useGovernanceStore((s) => s.activeRole);
  const accessRights = useGovernanceStore((s) => s.accessRights);
  const projects = useGovernanceStore((s) => s.projects);
  const roleAccounts = useGovernanceStore((s) => s.roleAccounts);
  const feasibilities = useGovernanceStore((s) => s.feasibilities);

  const [showAddForm, setShowAddForm] = useState(false);

  const projectManagers = roleAccounts.filter(
    (acc) => acc.role === "Project Manager"
  );
  const feasibilityRights = accessRights[activeRole].feasibility;
  const canCreateProject =
    activeRole === "Admin" ||
    activeRole === "Project Manager" ||
    feasibilityRights.create;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddProjectFormValues>({
    resolver: zodResolver(addProjectSchema),
    defaultValues: {
      title: "",
      primaryClientOwner: "",
      projectManager: projectManagers[0]?.name ?? "",
    },
  });

  const onSubmit = (values: AddProjectFormValues) => {
    if (!canCreateProject) return;
    governanceService.addProject(values);
    reset({
      title: "",
      primaryClientOwner: "",
      projectManager: projectManagers[0]?.name ?? "",
    });
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">ML Projects</h1>
          <p className="text-sm text-slate-500">
            Select a project to manage its governance lifecycle or add a new ML
            project.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canCreateProject ? (
            <Button onClick={() => setShowAddForm((prev) => !prev)}>
              <Plus className="h-4 w-4" />
              {showAddForm ? "Close Form" : "Add ML Project"}
            </Button>
          ) : (
            <Button
              disabled
              title={`Role "${activeRole}" does not have permission to create ML Projects`}
            >
              <Lock className="h-4 w-4" />
              Add ML Project (No Create Right)
            </Button>
          )}
        </div>
      </div>

      <ReviewNote
        kind="note"
        question="Which roles should be allowed to create a new ML Project? Currently enabled for Admin, Project Manager, and roles with Feasibility Create rights."
      />

      {showAddForm && canCreateProject && (
        <Card>
          <CardHeader>
            <CardTitle>Add ML Project</CardTitle>
            <CardDescription>
              Register a new ML project to begin the governance workflow.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="grid gap-4 sm:grid-cols-3"
              noValidate
            >
              <div className="space-y-1.5">
                <Label htmlFor="project-title">Project Title</Label>
                <Input
                  id="project-title"
                  placeholder="e.g. Fraud Detection Engine"
                  {...register("title")}
                />
                {errors.title && (
                  <p className="text-xs text-red-600">{errors.title.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="project-client">Primary Client / Owner</Label>
                <Input
                  id="project-client"
                  placeholder="e.g. Payments Risk Team"
                  {...register("primaryClientOwner")}
                />
                {errors.primaryClientOwner && (
                  <p className="text-xs text-red-600">
                    {errors.primaryClientOwner.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="project-pm">Project Manager</Label>
                <Select id="project-pm" {...register("projectManager")}>
                  <option value="">Select Project Manager</option>
                  {projectManagers.map((pm) => (
                    <option key={pm.id} value={pm.name}>
                      {pm.name} ({pm.username})
                    </option>
                  ))}
                </Select>
                {errors.projectManager && (
                  <p className="text-xs text-red-600">
                    {errors.projectManager.message}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 sm:col-span-3">
                <Button type="submit">Create Project</Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    reset();
                    setShowAddForm(false);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FolderKanban className="h-4 w-4 text-slate-500" />
            Projects ({projects.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-2.5 pr-4">ID</th>
                  <th className="py-2.5 pr-4">Project Title</th>
                  <th className="py-2.5 pr-4">Primary Client / Owner</th>
                  <th className="py-2.5 pr-4">Project Manager</th>
                  <th className="py-2.5 pr-4">Feasibility</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {projects.map((project) => {
                  const feasibility = feasibilities[project.id];
                  const blocked = feasibility
                    ? isFeasibilityBlocked(feasibility.data)
                    : false;

                  return (
                    <tr key={project.id} className="hover:bg-slate-50">
                      <td className="py-3 pr-4 font-mono text-xs text-slate-500">
                        {project.id}
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        <Link
                          href={`/projects/${project.id}`}
                          className="hover:underline"
                        >
                          {project.title}
                        </Link>
                      </td>
                      <td className="py-3 pr-4 text-slate-600">
                        {project.primaryClientOwner}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">
                        {project.projectManager}
                      </td>
                      <td className="py-3 pr-4">
                        {feasibility ? (
                          <div className="flex items-center gap-1.5">
                            <Badge variant="outline">
                              v{feasibility.version}
                            </Badge>
                            <Badge
                              variant={
                                blocked
                                  ? "destructive"
                                  : feasibility.status === "Approved"
                                    ? "success"
                                    : feasibility.status === "Submitted"
                                      ? "info"
                                      : "warning"
                              }
                            >
                              {blocked
                                ? "Blocked (No)"
                                : feasibility.status}
                            </Badge>
                          </div>
                        ) : (
                          <Badge variant="secondary">Not started</Badge>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        {feasibilityRights.view ? (
                          <Link
                            href={`/projects/${project.id}/feasibility`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-900 hover:underline"
                          >
                            Feasibility
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 text-xs text-slate-400"
                            title={`Role "${activeRole}" lacks View right on Feasibility Assessment`}
                          >
                            <Lock className="h-3 w-3" />
                            No View Right
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

