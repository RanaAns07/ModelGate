"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Eye,
  EyeOff,
  LayoutDashboard,
  FolderKanban,
  ShieldCheck,
  FileBarChart2,
  RotateCcw,
  UserCog,
} from "lucide-react";
import { SYSTEM_ROLES, type SystemRole } from "@/lib/constants";
import { useGovernanceStore } from "@/store/useGovernanceStore";
import { governanceService } from "@/services/governanceService";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/roles", label: "Roles", icon: ShieldCheck },
  { href: "/reports", label: "Reports", icon: FileBarChart2 },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const activeRole = useGovernanceStore((s) => s.activeRole);
  const showReviewNotes = useGovernanceStore((s) => s.showReviewNotes);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/projects"
              className="flex items-center gap-2 font-semibold tracking-tight text-slate-900"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-xs font-bold text-white">
                MG
              </span>
              <span className="hidden sm:inline">ModelGate</span>
            </Link>

            <nav className="flex items-center gap-1" aria-label="Main navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/dashboard" &&
                    pathname.startsWith(`${item.href}/`));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <UserCog className="h-4 w-4 text-slate-500" />
              <label
                htmlFor="demo-role-switcher"
                className="hidden text-xs font-medium text-slate-500 md:inline"
              >
                Role:
              </label>
              <Select
                id="demo-role-switcher"
                aria-label="Switch active role"
                value={activeRole}
                onChange={(e) =>
                  governanceService.setActiveRole(e.target.value as SystemRole)
                }
                className="h-8 w-48 text-xs font-medium"
              >
                {SYSTEM_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </Select>
            </div>

            <Button
              type="button"
              variant={showReviewNotes ? "outline" : "secondary"}
              size="sm"
              title="Toggle review notes for screenshots"
              onClick={() =>
                governanceService.setShowReviewNotes(!showReviewNotes)
              }
              className="h-8 text-xs"
            >
              {showReviewNotes ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              <span className="hidden md:inline">
                {showReviewNotes ? "Hide Notes" : "Show Notes"}
              </span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              title="Reset workspace data"
              onClick={() => governanceService.resetDemoData()}
              className="text-slate-500 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Reset</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>
    </div>
  );
}

