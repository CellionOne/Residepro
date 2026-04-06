import { useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import { useListStatements, useGenerateStatement, useListResidences, useListFinancialPeriods, useListInvestors, getListStatementsQueryKey } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, Play } from "lucide-react";

function currency(n: number | string | null | undefined) {
  return parseFloat(String(n || 0)).toLocaleString("en-GH", { style: "currency", currency: "GHS", minimumFractionDigits: 2 });
}

function statusVariant(s: string) {
  if (s === "published") return "default";
  if (s === "draft") return "outline";
  return "secondary";
}

export default function Statements() {
  const [investorFilter, setInvestorFilter] = useState("all");
  const [periodFilter, setPeriodFilter] = useState("all");
  const [residenceFilter, setResidenceFilter] = useState("all");
  const [generateOpen, setGenerateOpen] = useState(false);
  const [genForm, setGenForm] = useState({ periodId: "", residenceId: "" });
  const [selectedStatement, setSelectedStatement] = useState<import("@workspace/api-client-react").InvestorStatement | null>(null);

  const qc = useQueryClient();
  const { data: statements, isLoading } = useListStatements({
    investorId: investorFilter !== "all" ? parseInt(investorFilter) : undefined,
    periodId: periodFilter !== "all" ? parseInt(periodFilter) : undefined,
    residenceId: residenceFilter !== "all" ? parseInt(residenceFilter) : undefined,
  });
  const { data: residences } = useListResidences();
  const { data: periods } = useListFinancialPeriods();
  const { data: investors } = useListInvestors();
  const generateStatement = useGenerateStatement();

  const handleGenerate = async () => {
    await generateStatement.mutateAsync({ data: { periodId: parseInt(genForm.periodId), residenceId: parseInt(genForm.residenceId) } });
    qc.invalidateQueries({ queryKey: getListStatementsQueryKey() });
    setGenerateOpen(false);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2"><FileText className="w-6 h-6" /><h1 className="text-2xl font-bold tracking-tight">Investor Statements</h1></div>
          <Button onClick={() => setGenerateOpen(true)} data-testid="generate-statements"><Play className="w-4 h-4 mr-2" />Generate Statements</Button>
        </div>

        <div className="flex gap-3 flex-wrap">
          <Select value={investorFilter} onValueChange={setInvestorFilter}>
            <SelectTrigger className="w-44"><SelectValue placeholder="All Investors" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All Investors</SelectItem>{investors?.map((i) => <SelectItem key={i.id} value={String(i.id)}>{i.fullName}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={periodFilter} onValueChange={setPeriodFilter}>
            <SelectTrigger className="w-48"><SelectValue placeholder="All Periods" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All Periods</SelectItem>{periods?.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.periodLabel}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={residenceFilter} onValueChange={setResidenceFilter}>
            <SelectTrigger className="w-44"><SelectValue placeholder="All Residences" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All Residences</SelectItem>{residences?.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>

        {isLoading ? <Skeleton className="w-full h-64" /> : (
          <Table>
            <TableHeader>
              <TableRow><TableHead>Investor</TableHead><TableHead>Residence</TableHead><TableHead>Period</TableHead><TableHead>Bed Spaces</TableHead><TableHead>Room Equiv.</TableHead><TableHead>Share %</TableHead><TableHead>Investor Amount</TableHead><TableHead>Status</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {statements?.map((s) => (
                <TableRow key={s.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedStatement(s)} data-testid={`statement-row-${s.id}`}>
                  <TableCell className="font-medium">{s.investorName || "-"}</TableCell>
                  <TableCell>{s.residenceName || "-"}</TableCell>
                  <TableCell>{s.periodLabel || "-"}</TableCell>
                  <TableCell>{s.bedSpacesOwned}</TableCell>
                  <TableCell>{parseFloat(String(s.roomEquivalentOwned)).toFixed(2)}</TableCell>
                  <TableCell>{(parseFloat(String(s.ownershipSharePercent)) * 100).toFixed(2)}%</TableCell>
                  <TableCell className="font-mono font-semibold" data-testid={`statement-amount-${s.id}`}>{currency(s.investorAmount)}</TableCell>
                  <TableCell><Badge variant={statusVariant(s.status)}>{s.status}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {selectedStatement && (
        <Sheet open onOpenChange={() => setSelectedStatement(null)}>
          <SheetContent className="w-96">
            <SheetHeader><SheetTitle>Statement Detail</SheetTitle></SheetHeader>
            <div className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <span className="text-muted-foreground">Investor</span><span className="font-medium">{selectedStatement.investorName}</span>
                <span className="text-muted-foreground">Residence</span><span>{selectedStatement.residenceName}</span>
                <span className="text-muted-foreground">Period</span><span>{selectedStatement.periodLabel}</span>
                <span className="text-muted-foreground">Bed Spaces</span><span>{selectedStatement.bedSpacesOwned}</span>
                <span className="text-muted-foreground">Room Equiv.</span><span>{parseFloat(String(selectedStatement.roomEquivalentOwned)).toFixed(2)}</span>
                <span className="text-muted-foreground">Ownership Share</span><span>{(parseFloat(String(selectedStatement.ownershipSharePercent)) * 100).toFixed(2)}%</span>
                <span className="text-muted-foreground">Gross Revenue</span><span className="font-mono">{currency(selectedStatement.grossRevenue)}</span>
                <span className="text-muted-foreground">Deductions</span><span className="font-mono text-red-500">{currency(selectedStatement.totalDeductions)}</span>
                <span className="text-muted-foreground">Net Distributable</span><span className="font-mono">{currency(selectedStatement.netDistributable)}</span>
                <span className="text-muted-foreground">Investor Amount</span><span className="font-mono font-bold text-green-600">{currency(selectedStatement.investorAmount)}</span>
                <span className="text-muted-foreground">Status</span><Badge variant={statusVariant(selectedStatement.status)}>{selectedStatement.status}</Badge>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      )}

      <Dialog open={generateOpen} onOpenChange={setGenerateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Generate Investor Statements</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">This will generate statements for all investors with ownership records in the selected residence and period.</p>
          <div className="space-y-4 py-2">
            <div>
              <Label>Residence</Label>
              <Select value={genForm.residenceId} onValueChange={(v) => setGenForm({ ...genForm, residenceId: v })}>
                <SelectTrigger><SelectValue placeholder="Select residence" /></SelectTrigger>
                <SelectContent>{residences?.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Period</Label>
              <Select value={genForm.periodId} onValueChange={(v) => setGenForm({ ...genForm, periodId: v })}>
                <SelectTrigger><SelectValue placeholder="Select period" /></SelectTrigger>
                <SelectContent>{periods?.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.periodLabel}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGenerateOpen(false)}>Cancel</Button>
            <Button onClick={handleGenerate} disabled={!genForm.periodId || !genForm.residenceId || generateStatement.isPending} data-testid="confirm-generate">Generate</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
