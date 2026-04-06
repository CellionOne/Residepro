import { useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import { useListExpenseRecords, useCreateExpenseRecord, useApproveExpenseRecord, useDeleteExpenseRecord, useListResidences, useListFinancialPeriods, getListExpenseRecordsQueryKey } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Receipt, Plus, CheckCircle, Trash2 } from "lucide-react";

function currency(n: number | string | null | undefined) {
  return parseFloat(String(n || 0)).toLocaleString("en-GH", { style: "currency", currency: "GHS", minimumFractionDigits: 2 });
}

function statusVariant(s: string) {
  if (s === "approved") return "default";
  if (s === "pending") return "outline";
  return "secondary";
}

type ExpenseFormState = { residenceId: string; periodId: string | null; category: string; amount: string; recordDate: string; description: string };
const EMPTY: ExpenseFormState = { residenceId: "", periodId: null, category: "maintenance", amount: "", recordDate: "", description: "" };

export default function Expenses() {
  const [residenceFilter, setResidenceFilter] = useState("all");
  const [periodFilter, setPeriodFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [approveDialog, setApproveDialog] = useState<{ id: number; category?: string; amount?: number | string | null } | null>(null);
  const [approvedBy, setApprovedBy] = useState("");
  const [form, setForm] = useState<ExpenseFormState>({ ...EMPTY });

  const qc = useQueryClient();
  const { data: residences } = useListResidences();
  const { data: periods } = useListFinancialPeriods();
  const { data: allExpenses, isLoading } = useListExpenseRecords({
    residenceId: residenceFilter !== "all" ? parseInt(residenceFilter) : undefined,
    periodId: periodFilter !== "all" ? parseInt(periodFilter) : undefined,
  });
  const { data: pendingExpenses } = useListExpenseRecords({ approvalStatus: "pending" });
  const createRecord = useCreateExpenseRecord();
  const approveRecord = useApproveExpenseRecord();
  const deleteRecord = useDeleteExpenseRecord();

  const handleSave = async () => {
    const payload = { ...form, residenceId: parseInt(form.residenceId), periodId: form.periodId ? parseInt(form.periodId) : null, amount: parseFloat(form.amount) };
    await createRecord.mutateAsync({ data: payload });
    qc.invalidateQueries({ queryKey: getListExpenseRecordsQueryKey() });
    setOpen(false);
  };

  const handleApprove = async () => {
    if (!approveDialog) return;
    await approveRecord.mutateAsync({ id: approveDialog.id, data: { approvedBy } });
    qc.invalidateQueries({ queryKey: getListExpenseRecordsQueryKey() });
    setApproveDialog(null);
    setApprovedBy("");
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-2"><Receipt className="w-6 h-6" /><h1 className="text-2xl font-bold tracking-tight">Expenses</h1></div>

        <Tabs defaultValue="all">
          <TabsList>
            <TabsTrigger value="all">All Expenses</TabsTrigger>
            <TabsTrigger value="pending">Pending Approvals {pendingExpenses && pendingExpenses.length > 0 ? `(${pendingExpenses.length})` : ""}</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-4">
            <div className="flex gap-3 flex-wrap items-center justify-between">
              <div className="flex gap-3">
                <Select value={residenceFilter} onValueChange={setResidenceFilter}>
                  <SelectTrigger className="w-44"><SelectValue placeholder="All Residences" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">All Residences</SelectItem>{residences?.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={periodFilter} onValueChange={setPeriodFilter}>
                  <SelectTrigger className="w-48"><SelectValue placeholder="All Periods" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">All Periods</SelectItem>{periods?.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.periodLabel}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <Button onClick={() => { setForm({ ...EMPTY }); setOpen(true); }} data-testid="add-expense"><Plus className="w-4 h-4 mr-2" />Add Expense</Button>
            </div>

            {isLoading ? <Skeleton className="w-full h-64" /> : (
              <Table>
                <TableHeader>
                  <TableRow><TableHead>Residence</TableHead><TableHead>Category</TableHead><TableHead>Amount</TableHead><TableHead>Status</TableHead><TableHead>Date</TableHead><TableHead>Approved By</TableHead><TableHead>Actions</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {allExpenses?.map((e) => (
                    <TableRow key={e.id} data-testid={`expense-row-${e.id}`}>
                      <TableCell className="font-medium">{e.residenceName || "-"}</TableCell>
                      <TableCell>{e.category}</TableCell>
                      <TableCell className="font-mono">{currency(e.amount)}</TableCell>
                      <TableCell><Badge variant={statusVariant(e.approvalStatus)}>{e.approvalStatus}</Badge></TableCell>
                      <TableCell>{e.recordDate}</TableCell>
                      <TableCell>{e.approvedBy || "-"}</TableCell>
                      <TableCell>
                        <Button size="sm" variant="ghost" onClick={() => deleteRecord.mutateAsync({ id: e.id }).then(() => qc.invalidateQueries({ queryKey: getListExpenseRecordsQueryKey() }))}><Trash2 className="w-3 h-3" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </TabsContent>

          <TabsContent value="pending" className="space-y-4">
            <Table>
              <TableHeader>
                <TableRow><TableHead>Residence</TableHead><TableHead>Category</TableHead><TableHead>Amount</TableHead><TableHead>Date</TableHead><TableHead>Actions</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {pendingExpenses?.map((e) => (
                  <TableRow key={e.id} data-testid={`pending-expense-${e.id}`}>
                    <TableCell>{e.residenceName || "-"}</TableCell>
                    <TableCell>{e.category}</TableCell>
                    <TableCell className="font-mono">{currency(e.amount)}</TableCell>
                    <TableCell>{e.recordDate}</TableCell>
                    <TableCell>
                      <Button size="sm" onClick={() => { setApproveDialog(e); setApprovedBy(""); }} data-testid={`approve-expense-${e.id}`}><CheckCircle className="w-3 h-3 mr-1" />Approve</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Expense</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div>
              <Label>Residence</Label>
              <Select value={form.residenceId} onValueChange={(v) => setForm({ ...form, residenceId: v })}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{residences?.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Period</Label>
              <Select value={form.periodId || ""} onValueChange={(v) => setForm({ ...form, periodId: v })}>
                <SelectTrigger><SelectValue placeholder="Select period" /></SelectTrigger>
                <SelectContent>{periods?.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.periodLabel}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Category</Label><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
            <div><Label>Amount (GHS)</Label><Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} data-testid="input-expense-amount" /></div>
            <div><Label>Record Date</Label><Input type="date" value={form.recordDate} onChange={(e) => setForm({ ...form, recordDate: e.target.value })} /></div>
            <div><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createRecord.isPending} data-testid="save-expense">Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!approveDialog} onOpenChange={() => setApproveDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Approve Expense</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Category: {approveDialog?.category} | Amount: {currency(approveDialog?.amount)}</p>
          <div>
            <Label>Approved By</Label>
            <Input value={approvedBy} onChange={(e) => setApprovedBy(e.target.value)} placeholder="Full name of approver" data-testid="input-approver" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveDialog(null)}>Cancel</Button>
            <Button onClick={handleApprove} disabled={!approvedBy || approveRecord.isPending} data-testid="confirm-approve">Confirm Approve</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
