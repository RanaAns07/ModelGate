import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function DashboardPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-slate-500">
          Portfolio overview and governance KPIs.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Overview</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-600">
          Summary widgets will be configured once project metrics are finalized.
          Open <strong>Projects</strong> or <strong>Roles</strong> from the
          navigation bar to manage active ML initiatives.
        </CardContent>
      </Card>
    </div>
  );
}
