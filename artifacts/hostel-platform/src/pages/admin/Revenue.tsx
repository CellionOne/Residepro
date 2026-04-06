import { useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import { useListRevenueRecords, useCreateRevenueRecord, useDeleteRevenueRecord, useListResidences, useListFinancialPeriods, useImportRevenueCsv, getListRevenueRecordsQueryKey } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { CreditCard, Plus, Trash2 } from "lucide-react";

function currency(n: number | string | null | undefined) {
  return parseFloat(String(n || 0)).toLocaleString("en-GH", { style: "currency", currency: "GHS", minimumFractionDigits: 2 });
}

type RevenueFormState = { residenceId: string; periodId: string | null; category: string; amount: string; status: string; recordDate: string; description: string; notes: string; sourceType: string };
const EMPTY: RevenueFormState = { residenceId: "", periodId: null, category: "rental", amount: "", status: "confirmed", recordDate: "", description: "", notes: "", sourceType: "manual" };

export default function Revenue() {
  const [residenceFilter, setResidenceFilter] = useState("all");
  const [periodFilter, setPeriodFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<RevenueFormState>({ ...EMPTY });
  const [csvData, setCsvData] = useState("");
  const [csvResidenceId, setCsvResidenceId] = useState("");
  const [csvPeriodId, setCsvPeriodId] = useState("");

  const qc = useQueryClient();
  const { data: residences } = useListResidences();
  const { data: periods } = useListFinancialPeriods();
  const { data: records, isLoading } = useListRevenueRecords({
    residenceId: residenceFilter !== "all" ? parseInt(residenceFilter) : undefined,
    periodId: periodFilter !== "all" ? parseInt(periodFilter) : undefined,
    status: statusFilter !== "all" ? statusFilter : undefined,
  });
  const createRecord = useCreateRevenueRecord();
  const deleteRecord = useDeleteRevenueRecord();
  const importCsv = useImportRevenueCsv();

  const handleSave = async () => {
    const payload = { ...form, residenceId: parseInt(form.residenceId), periodId: form.periodId ? parseInt(form.periodId) : null, amount: parseFloat(form.amount) };
    await createRecord.mutateAsync({ data: payload });
    qc.invalidateQueries({ queryKey: getListRevenueRecordsQueryKey() });
    setOpen(false);
  };

  const handleDelete = async (id: number) => {
    await deleteRecord.mutateAsync({ id });
    qc.invalidateQueries({ queryKey: getListRevenueRecordsQueryKey() });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-2"><CreditCard className="w-6 h-6" /><h1 className="text-2xl font-bold tracking-tight">Revenue</h1></div>

        <Tabs defaultValue="records">
          <TabsList><TabsTrigger value="records">Records</TabsTrigger><TabsTrigger value="import">CSV Import</TabsTrigger></TabsList>

          <TabsContent value="records" className="space-y-4">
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
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-36"><SelectValue placeholder="All Statuses" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">All</SelectItem><SelectItem value="confirmed">Confirmed</SelectItem><SelectItem value="pending">Pending</SelectItem></SelectContent>
                </Select>
              </div>
              <Button onClick={() => { setForm({ ...EMPTY }); setOpen(true); }} data-testid="add-revenue"><Plus className="w-4 h-4 mr-2" />Add Record</Button>
            </div>

            {isLoading ? <Skeleton className="w-full h-64" /> : (
              <Table>
                <TableHeader>
                  <TableRow><TableHead>Residence</TableHead><TableHead>Category</TableHead><TableHead>Amount</TableHead><TableHead>Status</TableHead><TableHead>Date</TableHead><TableHead>Actions</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {records?.map((r) => (
                    <TableRow key={r.id} data-testid={`revenue-row-${r.id}`}>
                      <TableCell className="font-medium">{r.residenceName || "-"}</TableCell>
                      <TableCell>{r.category}</TableCell>
                      <TableCell className="font-mono">{currency(r.amount)}</TableCell>
                      <TableCell><Badge variant={r.status === "confirmed" ? "default" : "outline"}>{r.status}</Badge></TableCell>
                      <TableCell>{r.recordDate}</TableCell>
                      <TableCell>
                        <Button size="sm" variant="ghost" onClick={() => handleDelete(r.id)} data-testid={`delete-revenue-${r.id}`}><Trash2 className="w-3 h-3" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </TabsContent>

          <TabsContent value="import" className="space-y-4">
            <div className="grid grid-cols-2 gap-4 max-w-lg">
              <div>
                <Label>Residence</Label>
                <Select value={csvResidenceId} onValueChange={setCsvResidenceId}>
                  <SelectTrigger><SelectValue placeholder="Select residence" /></SelectTrigger>
                  <SelectContent>{residences?.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Period</Label>
                <Select value={csvPeriodId} onValueChange={setCsvPeriodId}>
                  <SelectTrigger><SelectValue placeholder="Select period" /></SelectTrigger>
                  <SelectContent>{periods?.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.periodLabel}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="col-span-2"><Label>CSV Data (columns: category,amount,date)</Label><Textarea rows={6} value={csvData} onChange={(e) => setCsvData(e.target.value)} placeholder="category,amount,date&#10;rental,50000,2024-10-01" /></div>
              <Button onClick={() => importCsv.mutateAsync({ data: { residenceId: parseInt(csvResidenceId), periodId: csvPeriodId ? parseInt(csvPeriodId) : null, csvData } })} disabled={importCsv.isPending || !csvResidenceId || !csvData}>Import</Button>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Revenue Record</DialogTitle></DialogHeader>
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
            <div><Label>Amount (GHS)</Label><Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} data-testid="input-amount" /></div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="confirmed">Confirmed</SelectItem><SelectItem value="pending">Pending</SelectItem></SelectContent>
              </Select>
            </div>
            <div><Label>Record Date</Label><Input type="date" value={form.recordDate} onChange={(e) => setForm({ ...form, recordDate: e.target.value })} /></div>
            <div className="col-span-2"><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createRecord.isPending} data-testid="save-revenue">Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
