import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ReportsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
        <p className="text-sm text-slate-500">
          Audit exports and compliance summaries across projects.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Governance Reports</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-600">
          No scheduled reports configured yet. Per-project lineage and approval
          records are available inside each project&apos;s{" "}
          <strong>Traceability &amp; Version History</strong> view.
        </CardContent>
      </Card>
    </div>
  );
}
