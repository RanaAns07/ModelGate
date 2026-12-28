"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Lock, Plus, ShieldCheck, Users } from "lucide-react";
import {
  ACCESS_RIGHT_ACTIONS,
  ACCESS_RIGHT_MODULES,
  SYSTEM_ROLES,
  type SystemRole,
} from "@/lib/constants";
import { useGovernanceStore } from "@/store/useGovernanceStore";
import { governanceService } from "@/services/governanceService";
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

const addRoleSchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  role: z.enum(SYSTEM_ROLES),
  email: z.string().trim().email("Valid email is required"),
  username: z.string().trim().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type AddRoleFormValues = z.infer<typeof addRoleSchema>;

export default function RolesPage() {
  const activeRole = useGovernanceStore((s) => s.activeRole);
  const roleAccounts = useGovernanceStore((s) => s.roleAccounts);
  const accessRights = useGovernanceStore((s) => s.accessRights);

  const [selectedMatrixRole, setSelectedMatrixRole] =
    useState<SystemRole>(activeRole);
  const [showAddForm, setShowAddForm] = useState(false);

  const canManageRoles = activeRole === "Admin";

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddRoleFormValues>({
    resolver: zodResolver(addRoleSchema),
    defaultValues: {
      name: "",
      role: "Data Scientist",
      email: "",
      username: "",
      password: "",
    },
  });

  const onSubmit = (values: AddRoleFormValues) => {
    if (!canManageRoles) return;
    governanceService.addRoleAccount(values);
    reset();
    setShowAddForm(false);
  };

  const matrixForRole = accessRights[selectedMatrixRole];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Roles &amp; Access Rights
          </h1>
          <p className="text-sm text-slate-500">
            Manage role accounts and configure Create / View / Edit / Approve
            permissions per governance module.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManageRoles ? (
            <Button onClick={() => setShowAddForm((prev) => !prev)}>
              <Plus className="h-4 w-4" />
              {showAddForm ? "Close Form" : "Add Role"}
            </Button>
          ) : (
            <Button
              disabled
              title="Only Admin can add roles or modify access rights"
            >
              <Lock className="h-4 w-4" />
              Add Role (Admin only)
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <ReviewNote
          kind="note"
          question="Currently only Admin can add role accounts and edit the access-rights matrix — should Project Managers also have access?"
        />
        {!canManageRoles && (
          <div className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600">
            <span>
              Viewing as <strong>{activeRole}</strong> (read-only).
            </span>
            <button
              type="button"
              onClick={() => governanceService.setActiveRole("Admin")}
              className="font-semibold text-slate-900 underline hover:text-slate-700 cursor-pointer"
            >
              Switch to Admin
            </button>
          </div>
        )}
      </div>

      {showAddForm && canManageRoles && (
        <Card>
          <CardHeader>
            <CardTitle>Add Role</CardTitle>
            <CardDescription>
              Create a new user account assigned to one of the 8 platform roles.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              noValidate
            >
              <div className="space-y-1.5">
                <Label htmlFor="role-name">Name</Label>
                <Input
                  id="role-name"
                  placeholder="e.g. Ayesha Khan"
                  {...register("name")}
                />
                {errors.name && (
                  <p className="text-xs text-red-600">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="role-type">Role</Label>
                <Select id="role-type" {...register("role")}>
                  {SYSTEM_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </Select>
                {errors.role && (
                  <p className="text-xs text-red-600">{errors.role.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="role-email">Email</Label>
                <Input
                  id="role-email"
                  type="email"
                  placeholder="name@org.example"
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-xs text-red-600">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="role-username">Username</Label>
                <Input
                  id="role-username"
                  placeholder="ayesha.ds"
                  {...register("username")}
                />
                {errors.username && (
                  <p className="text-xs text-red-600">
                    {errors.username.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="role-password">Password</Label>
                <Input
                  id="role-password"
                  type="password"
                  placeholder="Minimum 6 characters"
                  {...register("password")}
                />
                {errors.password && (
                  <p className="text-xs text-red-600">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div className="flex items-end gap-2">
                <Button type="submit">Save Role</Button>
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

      {/* Role Accounts List */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-slate-500" />
              Role Accounts ({roleAccounts.length})
            </CardTitle>
            <CardDescription>
              Registered users and their assigned governance roles.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-2.5 pr-4">ID</th>
                  <th className="py-2.5 pr-4">Name</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 pr-4">Email</th>
                  <th className="py-2.5 pr-4">Username</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {roleAccounts.map((acc) => (
                  <tr key={acc.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-500">
                      {acc.id}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-slate-900">
                      {acc.name}
                    </td>
                    <td className="py-2.5 pr-4">
                      <Badge
                        variant={
                          acc.role === activeRole ? "default" : "secondary"
                        }
                      >
                        {acc.role}
                      </Badge>
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600">{acc.email}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">
                      {acc.username}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Access Rights Matrix */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-slate-500" />
                Access-Rights Matrix
              </CardTitle>
              <CardDescription>
                Configure Create / View / Edit / Approve rights per module.
                Changes take effect immediately when switching roles in the top
                bar.
              </CardDescription>
            </div>

            <div className="flex items-center gap-2">
              <Label
                htmlFor="matrix-role-select"
                className="text-xs text-slate-500"
              >
                Editing Role:
              </Label>
              <Select
                id="matrix-role-select"
                value={selectedMatrixRole}
                onChange={(e) =>
                  setSelectedMatrixRole(e.target.value as SystemRole)
                }
                className="w-56"
              >
                {SYSTEM_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                    {role === activeRole ? " (Active)" : ""}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-2.5 pr-4">Module</th>
                  {ACCESS_RIGHT_ACTIONS.map((action) => (
                    <th key={action} className="px-4 py-2.5 text-center">
                      {action}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ACCESS_RIGHT_MODULES.map((mod) => (
                  <tr key={mod.key} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-4 font-medium text-slate-900">
                      {mod.label}
                    </td>
                    {ACCESS_RIGHT_ACTIONS.map((action) => {
                      const checked = matrixForRole[mod.key][action];
                      return (
                        <td key={action} className="px-4 py-2.5 text-center">
                          <input
                            type="checkbox"
                            aria-label={`${selectedMatrixRole} ${mod.label} ${action}`}
                            checked={checked}
                            disabled={!canManageRoles}
                            onChange={(e) =>
                              governanceService.toggleAccessRight(
                                selectedMatrixRole,
                                mod.key,
                                action,
                                e.target.checked
                              )
                            }
                            className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                          />
                        </td>
                      );
                    })}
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

