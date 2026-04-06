import InvestorLayout from "@/components/layout/InvestorLayout";
import { useGetMyStatements } from "@workspace/api-client-react";
import type { InvestorStatement } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { FileText } from "lucide-react";

function fmtGhs(n: number | string | null | undefined): string {
  return `GHS ${parseFloat(String(n || 0)).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function statusVariant(s: string): "default" | "outline" | "secondary" {
  if (s === "paid") return "default";
  if (s === "pending") return "outline";
  return "secondary";
}

export default function InvestorStatements() {
  const { data: statements, isLoading } = useGetMyStatements();

  if (isLoading) return <InvestorLayout><Skeleton className="w-full h-64" /></InvestorLayout>;

  const rows: InvestorStatement[] = Array.isArray(statements) ? statements : [];

  return (
    <InvestorLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <FileText className="w-6 h-6" />
          <div>
            <h1 className="text-2xl font-semibold">My Statements</h1>
            <p className="text-sm text-muted-foreground mt-1">Revenue distribution history</p>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">No statements available yet.</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Period</TableHead>
                <TableHead>Residence</TableHead>
                <TableHead>Gross Revenue</TableHead>
                <TableHead>Your Amount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>{s.periodLabel ?? "-"}</TableCell>
                  <TableCell>{s.residenceName ?? "-"}</TableCell>
                  <TableCell className="font-mono">{fmtGhs(s.grossRevenue)}</TableCell>
                  <TableCell className="font-mono">{fmtGhs(s.investorAmount)}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(s.status ?? "")}>
                      {s.status ?? "-"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </InvestorLayout>
  );
}
