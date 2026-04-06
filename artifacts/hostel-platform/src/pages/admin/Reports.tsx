import { useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import {
  useGetResidenceSummaryReport,
  useGetBedSpaceInventoryReport,
  useGetOccupancyReport,
  useGetInvestorOwnershipReport,
  useGetRevenueReport,
  useGetExpenseReport,
  useGetNetPerformanceReport,
  useListResidences,
  useListFinancialPeriods,
} from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Building2, Bed, Activity, Users, CreditCard, Receipt, TrendingUp, Download } from "lucide-react";

function currency(n: any) {
  return parseFloat(String(n || 0)).toLocaleString("en-GH", { style: "currency", currency: "GHS", minimumFractionDigits: 2 });
}

function exportCsv(data: any[], name: string) {
  if (!data.length) return;
  const headers = Object.keys(data[0]).join(",");
  const rows = data.map((row) => Object.values(row).map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([headers + "\n" + rows], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

const REPORTS = [
  { id: "residence-summary", label: "Residence Summary", icon: Building2, hasResidence: true, hasPeriod: false },
  { id: "bed-space-inventory", label: "Bed Space Inventory", icon: Bed, hasResidence: true, hasPeriod: false },
  { id: "occupancy", label: "Occupancy Report", icon: Activity, hasResidence: true, hasPeriod: false },
  { id: "investor-ownership", label: "Investor Ownership", icon: Users, hasResidence: true, hasPeriod: false },
  { id: "revenue", label: "Revenue Report", icon: CreditCard, hasResidence: true, hasPeriod: true },
  { id: "expense", label: "Expense Report", icon: Receipt, hasResidence: true, hasPeriod: true },
  { id: "net-performance", label: "Net Performance", icon: TrendingUp, hasResidence: true, hasPeriod: true },
];

function ReportTable({ reportId, residenceId, periodId }: { reportId: string; residenceId?: number; periodId?: number }) {
  const params = { residenceId, periodId };
  const r1 = useGetResidenceSummaryReport(reportId === "residence-summary" ? { residenceId } : undefined!);
  const r2 = useGetBedSpaceInventoryReport(reportId === "bed-space-inventory" ? { residenceId } : undefined!);
  const r3 = useGetOccupancyReport(reportId === "occupancy" ? { residenceId } : undefined!);
  const r4 = useGetInvestorOwnershipReport(reportId === "investor-ownership" ? { residenceId } : undefined!);
  const r5 = useGetRevenueReport(reportId === "revenue" ? params : undefined!);
  const r6 = useGetExpenseReport(reportId === "expense" ? params : undefined!);
  const r7 = useGetNetPerformanceReport(reportId === "net-performance" ? params : undefined!);

  const queryMap: Record<string, { data: any[] | undefined; isLoading: boolean }> = {
    "residence-summary": r1,
    "bed-space-inventory": r2,
    "occupancy": r3,
    "investor-ownership": r4,
    "revenue": r5,
    "expense": r6,
    "net-performance": r7,
  };

  const { data, isLoading } = queryMap[reportId] || { data: undefined, isLoading: false };

  if (isLoading) return <Skeleton className="w-full h-32" />;
  if (!data || data.length === 0) return <p className="text-sm text-muted-foreground py-4">No data available.</p>;

  const headers = Object.keys(data[0]);
  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <Button size="sm" variant="outline" onClick={() => exportCsv(data, reportId)} data-testid={`export-${reportId}`}><Download className="w-3 h-3 mr-2" />Export CSV</Button>
      </div>
      <div className="overflow-auto max-h-80">
        <Table>
          <TableHeader>
            <TableRow>{headers.map((h) => <TableHead key={h} className="capitalize text-xs">{h.replace(/([A-Z])/g, " $1").trim()}</TableHead>)}</TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row, i) => (
              <TableRow key={i}>
                {headers.map((h) => (
                  <TableCell key={h} className="text-xs">
                    {typeof row[h] === "number" && (h.includes("Revenue") || h.includes("Expense") || h.includes("Amount") || h.includes("performance") || h.includes("amount") || h.includes("revenue")) ? currency(row[h]) :
                      typeof row[h] === "boolean" ? (row[h] ? "Yes" : "No") :
                        (h.includes("Rate") || h.includes("Percent")) ? `${(parseFloat(row[h]) * 100).toFixed(1)}%` :
                          String(row[h] ?? "-")}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

export default function Reports() {
  const [selectedReport, setSelectedReport] = useState<string | null>(null);
  const [residenceFilter, setResidenceFilter] = useState("all");
  const [periodFilter, setPeriodFilter] = useState("all");
  const { data: residences } = useListResidences();
  const { data: periods } = useListFinancialPeriods();

  const activeReport = REPORTS.find((r) => r.id === selectedReport);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-2"><TrendingUp className="w-6 h-6" /><h1 className="text-2xl font-bold tracking-tight">Reports</h1></div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {REPORTS.map((report) => {
            const Icon = report.icon;
            return (
              <Card
                key={report.id}
                className={`cursor-pointer transition-colors hover:bg-accent ${selectedReport === report.id ? "ring-2 ring-primary" : ""}`}
                onClick={() => setSelectedReport(report.id === selectedReport ? null : report.id)}
                data-testid={`report-card-${report.id}`}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-muted-foreground" />
                    <CardTitle className="text-sm">{report.label}</CardTitle>
                  </div>
                </CardHeader>
              </Card>
            );
          })}
        </div>

        {selectedReport && activeReport && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-3">
                <CardTitle>{activeReport.label}</CardTitle>
                <div className="flex gap-3">
                  {activeReport.hasResidence && (
                    <Select value={residenceFilter} onValueChange={setResidenceFilter}>
                      <SelectTrigger className="w-44"><SelectValue placeholder="All Residences" /></SelectTrigger>
                      <SelectContent><SelectItem value="all">All Residences</SelectItem>{residences?.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}</SelectContent>
                    </Select>
                  )}
                  {activeReport.hasPeriod && (
                    <Select value={periodFilter} onValueChange={setPeriodFilter}>
                      <SelectTrigger className="w-48"><SelectValue placeholder="All Periods" /></SelectTrigger>
                      <SelectContent><SelectItem value="all">All Periods</SelectItem>{periods?.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.periodLabel}</SelectItem>)}</SelectContent>
                    </Select>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ReportTable
                reportId={selectedReport}
                residenceId={residenceFilter !== "all" ? parseInt(residenceFilter) : undefined}
                periodId={periodFilter !== "all" ? parseInt(periodFilter) : undefined}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
