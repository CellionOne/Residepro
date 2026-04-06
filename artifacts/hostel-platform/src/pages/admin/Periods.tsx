import { useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import { useListFinancialPeriods, useCreateFinancialPeriod, useGetFinancialPeriodSummary, useListResidences, getListFinancialPeriodsQueryKey } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, Plus } from "lucide-react";

function currency(n: number | string | null | undefined) {
  return parseFloat(String(n || 0)).toLocaleString("en-GH", { style: "currency", currency: "GHS", minimumFractionDigits: 2 });
}

function PeriodSummarySheet({ periodId, onClose }: { periodId: number; onClose: () => void }) {
  const { data: summary, isLoading } = useGetFinancialPeriodSummary(periodId);
  return (
    <Sheet open onOpenChange={onClose}>
      <SheetContent className="w-96">
        <SheetHeader><SheetTitle>Period Summary</SheetTitle></SheetHeader>
        {isLoading ? <Skeleton className="w-full h-64 mt-4" /> : summary ? (
          <div className="space-y-4 mt-6">
            <p className="text-sm text-muted-foreground">{summary.periodLabel} — {summary.residenceName}</p>
            <div className="grid grid-cols-1 gap-3">
              <Card><CardHeader className="pb-1"><CardTitle className="text-xs">Gross Revenue</CardTitle></CardHeader><CardContent><p className="text-xl font-bold text-green-600" data-testid="gross-revenue">{currency(summary.grossRevenue)}</p></CardContent></Card>
              <Card><CardHeader className="pb-1"><CardTitle className="text-xs">Approved Expenses</CardTitle></CardHeader><CardContent><p className="text-xl font-bold text-red-500">{currency(summary.totalApprovedExpenses)}</p></CardContent></Card>
              <Card><CardHeader className="pb-1"><CardTitle className="text-xs">Net Revenue</CardTitle></CardHeader><CardContent><p className="text-xl font-bold" data-testid="net-revenue">{currency(summary.netRevenue)}</p></CardContent></Card>
              <Card><CardHeader className="pb-1"><CardTitle className="text-xs">Occupancy Rate</CardTitle></CardHeader><CardContent><p className="text-xl font-bold">{(summary.occupancyRate * 100).toFixed(1)}%</p></CardContent></Card>
              <Card><CardHeader className="pb-1"><CardTitle className="text-xs">Revenue / Bed Space</CardTitle></CardHeader><CardContent><p className="text-xl font-bold">{currency(summary.revenuePerBedSpace)}</p></CardContent></Card>
              <Card><CardHeader className="pb-1"><CardTitle className="text-xs">Revenue / Room Equivalent</CardTitle></CardHeader><CardContent><p className="text-xl font-bold">{currency(summary.revenuePerRoomEquivalent)}</p></CardContent></Card>
            </div>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

type PeriodFormState = { residenceId: string; periodLabel: string; startDate: string; endDate: string; status: string };
const EMPTY: PeriodFormState = { residenceId: "", periodLabel: "", startDate: "", endDate: "", status: "active" };

export default function Periods() {
  const [open, setOpen] = useState(false);
  const [selectedPeriodId, setSelectedPeriodId] = useState<number | null>(null);
  const [form, setForm] = useState<PeriodFormState>({ ...EMPTY });

  const qc = useQueryClient();
  const { data: periods, isLoading } = useListFinancialPeriods();
  const { data: residences } = useListResidences();
  const createPeriod = useCreateFinancialPeriod();

  const handleSave = async () => {
    const payload = { ...form, residenceId: parseInt(form.residenceId) };
    await createPeriod.mutateAsync({ data: payload });
    qc.invalidateQueries({ queryKey: getListFinancialPeriodsQueryKey() });
    setOpen(false);
    setForm({ ...EMPTY });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2"><Calendar className="w-6 h-6" /><h1 className="text-2xl font-bold tracking-tight">Financial Periods</h1></div>
          <Button onClick={() => { setForm({ ...EMPTY }); setOpen(true); }} data-testid="add-period"><Plus className="w-4 h-4 mr-2" />New Period</Button>
        </div>

        {isLoading ? <Skeleton className="w-full h-64" /> : (
          <Table>
            <TableHeader>
              <TableRow><TableHead>Label</TableHead><TableHead>Residence</TableHead><TableHead>Start</TableHead><TableHead>End</TableHead><TableHead>Status</TableHead><TableHead>Actions</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {periods?.map((p) => (
                <TableRow key={p.id} data-testid={`period-row-${p.id}`}>
                  <TableCell className="font-medium">{p.periodLabel}</TableCell>
                  <TableCell>{p.residenceName || "-"}</TableCell>
                  <TableCell>{p.startDate}</TableCell>
                  <TableCell>{p.endDate}</TableCell>
                  <TableCell><Badge variant={p.status === "active" ? "default" : p.status === "closed" ? "secondary" : "outline"}>{p.status}</Badge></TableCell>
                  <TableCell>
                    <Button size="sm" variant="outline" onClick={() => setSelectedPeriodId(p.id)} data-testid={`view-period-${p.id}`}>View Summary</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {selectedPeriodId && <PeriodSummarySheet periodId={selectedPeriodId} onClose={() => setSelectedPeriodId(null)} />}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Financial Period</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2">
              <Label>Residence</Label>
              <Select value={form.residenceId} onValueChange={(v) => setForm({ ...form, residenceId: v })}>
                <SelectTrigger><SelectValue placeholder="Select residence" /></SelectTrigger>
                <SelectContent>{residences?.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="col-span-2"><Label>Period Label</Label><Input value={form.periodLabel} onChange={(e) => setForm({ ...form, periodLabel: e.target.value })} placeholder="e.g. 2024/2025 Academic Year" data-testid="input-period-label" /></div>
            <div><Label>Start Date</Label><Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></div>
            <div><Label>End Date</Label><Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="active">Active</SelectItem><SelectItem value="closed">Closed</SelectItem><SelectItem value="draft">Draft</SelectItem></SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createPeriod.isPending} data-testid="save-period">Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
