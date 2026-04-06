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
  useGetVacancyReport,
  useGetRoomEquivalentReport,
  useGetInvestorStatementReport,
  useGetImportHistoryReport,
  useGetAuditActivityReport,
  useListPaymentsReport,
  useListResidences,
  useListFinancialPeriods,
} from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Building2, Bed, Activity, Users, CreditCard, Receipt, TrendingUp,
  Download, MapPin, BarChart2, FileText, Upload, ClipboardList,
} from "lucide-react";

import { formatCurrency } from "@/lib/utils";
const currency = formatCurrency;

type ReportRow = Record<string, string | number | boolean | null | undefined>;

function exportCsv(data: ReportRow[], name: string): void {
  if (!data.length) return;
  const headers = Object.keys(data[0]).join(",");
  const rows = data.map((row) =>
    Object.values(row).map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")
  ).join("\n");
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
  { id: "vacancy", label: "Vacancy Report", icon: MapPin, hasResidence: true, hasPeriod: false },
  { id: "occupancy", label: "Occupancy Report", icon: Activity, hasResidence: true, hasPeriod: false },
  { id: "investor-ownership", label: "Investor Ownership", icon: Users, hasResidence: true, hasPeriod: false },
  { id: "room-equivalent", label: "Room Equivalent", icon: BarChart2, hasResidence: true, hasPeriod: false },
  { id: "revenue", label: "Revenue Report", icon: CreditCard, hasResidence: true, hasPeriod: true },
  { id: "expense", label: "Expense Report", icon: Receipt, hasResidence: true, hasPeriod: true },
  { id: "net-performance", label: "Net Performance", icon: TrendingUp, hasResidence: true, hasPeriod: true },
  { id: "investor-statement", label: "Investor Statements", icon: FileText, hasResidence: true, hasPeriod: true },
  { id: "import-history", label: "Import History", icon: Upload, hasResidence: false, hasPeriod: false },
  { id: "audit-activity", label: "Audit Activity", icon: ClipboardList, hasResidence: false, hasPeriod: false },
  { id: "payments", label: "Payments Report", icon: CreditCard, hasResidence: false, hasPeriod: false },
];

function ReportTable({ reportId, residenceId, periodId }: { reportId: string; residenceId?: number; periodId?: number }) {
  const params = { residenceId, periodId };
  const enabled = (id: string) => reportId === id;

  const r1 = useGetResidenceSummaryReport(enabled("residence-summary") ? { residenceId } : undefined!);
  const r2 = useGetBedSpaceInventoryReport(enabled("bed-space-inventory") ? { residenceId } : undefined!);
  const r3 = useGetOccupancyReport(enabled("occupancy") ? { residenceId } : undefined!);
  const r4 = useGetInvestorOwnershipReport(enabled("investor-ownership") ? { residenceId } : undefined!);
  const r5 = useGetRevenueReport(enabled("revenue") ? params : undefined!);
  const r6 = useGetExpenseReport(enabled("expense") ? params : undefined!);
  const r7 = useGetNetPerformanceReport(enabled("net-performance") ? params : undefined!);
  const r8 = useGetVacancyReport(enabled("vacancy") ? { residenceId } : undefined!);
  const r9 = useGetRoomEquivalentReport(enabled("room-equivalent") ? { residenceId } : undefined!);
  const r10 = useGetInvestorStatementReport(enabled("investor-statement") ? params : undefined!);
  const r11 = useGetImportHistoryReport(enabled("import-history") ? {} : undefined!);
  const r12 = useGetAuditActivityReport(enabled("audit-activity") ? {} : undefined!);
  const r13 = useListPaymentsReport({ query: { enabled: enabled("payments") } });

  const queryMap: Record<string, { data: ReportRow[] | undefined; isLoading: boolean }> = {
    "residence-summary": r1 as { data: ReportRow[] | undefined; isLoading: boolean },
    "bed-space-inventory": r2 as { data: ReportRow[] | undefined; isLoading: boolean },
    "occupancy": r3 as { data: ReportRow[] | undefined; isLoading: boolean },
    "investor-ownership": r4 as { data: ReportRow[] | undefined; isLoading: boolean },
    "revenue": r5 as { data: ReportRow[] | undefined; isLoading: boolean },
    "expense": r6 as { data: ReportRow[] | undefined; isLoading: boolean },
    "net-performance": r7 as { data: ReportRow[] | undefined; isLoading: boolean },
    "vacancy": r8 as { data: ReportRow[] | undefined; isLoading: boolean },
    "room-equivalent": r9 as { data: ReportRow[] | undefined; isLoading: boolean },
    "investor-statement": r10 as { data: ReportRow[] | undefined; isLoading: boolean },
    "import-history": r11 as { data: ReportRow[] | undefined; isLoading: boolean },
    "audit-activity": r12 as { data: ReportRow[] | undefined; isLoading: boolean },
    "payments": r13 as { data: ReportRow[] | undefined; isLoading: boolean },
  };

  const { data, isLoading } = queryMap[reportId] ?? { data: undefined, isLoading: false };

  if (isLoading) return <Skeleton className="w-full h-32" />;
  if (!data || data.length === 0) return <p className="text-sm text-muted-foreground py-4">No data available.</p>;

  const headers = Object.keys(data[0]);
  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <Button
          size="sm"
          variant="outline"
          onClick={() => exportCsv(data, reportId)}
          data-testid={`export-${reportId}`}
        >
          <Download className="w-3 h-3 mr-2" />Export CSV
        </Button>
      </div>
      <div className="overflow-auto max-h-80">
        <Table>
          <TableHeader>
            <TableRow>
              {headers.map((h) => (
                <TableHead key={h} className="capitalize text-xs">
                  {h.replace(/([A-Z])/g, " $1").trim()}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row, i) => (
              <TableRow key={i}>
                {headers.map((h) => (
                  <TableCell key={h} className="text-xs">
                    {typeof row[h] === "number" && (h.includes("Revenue") || h.includes("Expense") || h.includes("Amount") || h.includes("amount") || h.includes("revenue") || h.includes("Distributable") || h.includes("Deduction"))
                      ? currency(row[h] as number)
                      : typeof row[h] === "boolean"
                      ? (row[h] ? "Yes" : "No")
                      : (h.includes("Rate") || h.includes("Percent"))
                      ? `${(parseFloat(String(row[h] ?? 0)) * 100).toFixed(1)}%`
                      : String(row[h] ?? "-")}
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
        <div className="flex items-center gap-2">
          <TrendingUp className="w-6 h-6" />
          <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
        </div>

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
                      <SelectTrigger className="w-44">
                        <SelectValue placeholder="All Residences" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Residences</SelectItem>
                        {residences?.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  )}
                  {activeReport.hasPeriod && (
                    <Select value={periodFilter} onValueChange={setPeriodFilter}>
                      <SelectTrigger className="w-48">
                        <SelectValue placeholder="All Periods" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Periods</SelectItem>
                        {periods?.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.periodLabel}</SelectItem>)}
                      </SelectContent>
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
