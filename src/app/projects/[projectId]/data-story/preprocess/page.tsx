"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function PreprocessDatasetPage() {
  const params = useParams<{ projectId: string }>();

  return (
    <div className="space-y-4">
      <Link
        href={`/projects/${params.projectId}/data-story`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Data Story Case
      </Link>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Preprocess Dataset</CardTitle>
            <CardDescription>
              External data preprocessing workspace.
            </CardDescription>
          </div>
          <Badge variant="secondary">External</Badge>
        </CardHeader>
        <CardContent className="text-sm text-slate-600">
          Dataset preprocessing is handled in a separate pipeline tool and will
          connect here once linked.
        </CardContent>
      </Card>
    </div>
  );
}
