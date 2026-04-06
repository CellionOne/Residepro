import { useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import { useListOwnershipRecords, useCreateOwnershipRecord, useListInvestors, useListResidences, getListOwnershipRecordsQueryKey } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, Plus } from "lucide-react";

function currency(n: number | string | null | undefined) {
  return parseFloat(String(n || 0)).toLocaleString("en-GH", { style: "currency", currency: "GHS", minimumFractionDigits: 2 });
}

function statusVariant(s: string) {
  if (s === "active") return "default";
  if (s === "inactive") return "secondary";
  return "outline";
}

type OwnershipFormState = { investorId: string; residenceId: string; bedSpacesOwned: number; purchaseDate: string; sourceType: string; amount: string; status: string; notes: string };
const EMPTY: OwnershipFormState = { investorId: "", residenceId: "", bedSpacesOwned: 1, purchaseDate: "", sourceType: "offering", amount: "", status: "active", notes: "" };

export default function Ownership() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<OwnershipFormState>({ ...EMPTY });

  const qc = useQueryClient();
  const { data: records, isLoading } = useListOwnershipRecords();
  const { data: investors } = useListInvestors();
  const { data: residences } = useListResidences();
  const createOwnership = useCreateOwnershipRecord();

  const handleSave = async () => {
    const payload = { ...form, investorId: parseInt(form.investorId), residenceId: parseInt(form.residenceId), amount: form.amount ? parseFloat(form.amount) : null };
    await createOwnership.mutateAsync({ data: payload });
    qc.invalidateQueries({ queryKey: getListOwnershipRecordsQueryKey() });
    setOpen(false);
    setForm({ ...EMPTY });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2"><FileText className="w-6 h-6" /><h1 className="text-2xl font-bold tracking-tight">Ownership Ledger</h1></div>
          <Button onClick={() => setOpen(true)} data-testid="record-purchase"><Plus className="w-4 h-4 mr-2" />Record Purchase</Button>
        </div>

        {isLoading ? <Skeleton className="w-full h-64" /> : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Investor</TableHead>
                <TableHead>Residence</TableHead>
                <TableHead>Bed Spaces</TableHead>
                <TableHead>Room Equiv.</TableHead>
                <TableHead>Purchase Date</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records?.map((r) => (
                <TableRow key={r.id} data-testid={`ownership-row-${r.id}`}>
                  <TableCell className="font-medium">{r.investorName || "-"}</TableCell>
                  <TableCell>{r.residenceName || "-"}</TableCell>
                  <TableCell>{r.bedSpacesOwned}</TableCell>
                  <TableCell>{(r.bedSpacesOwned / 6).toFixed(2)}</TableCell>
                  <TableCell>{r.purchaseDate}</TableCell>
                  <TableCell><Badge variant="outline">{r.sourceType}</Badge></TableCell>
                  <TableCell>{r.amount ? currency(r.amount) : "-"}</TableCell>
                  <TableCell><Badge variant={statusVariant(r.status)}>{r.status}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Record Ownership Purchase</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div>
              <Label>Investor</Label>
              <Select value={form.investorId} onValueChange={(v) => setForm({ ...form, investorId: v })}>
                <SelectTrigger><SelectValue placeholder="Select investor" /></SelectTrigger>
                <SelectContent>{investors?.map((i) => <SelectItem key={i.id} value={String(i.id)}>{i.fullName}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Residence</Label>
              <Select value={form.residenceId} onValueChange={(v) => setForm({ ...form, residenceId: v })}>
                <SelectTrigger><SelectValue placeholder="Select residence" /></SelectTrigger>
                <SelectContent>{residences?.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Bed Spaces Owned</Label><Input type="number" min={1} value={form.bedSpacesOwned} onChange={(e) => setForm({ ...form, bedSpacesOwned: parseInt(e.target.value) || 1 })} data-testid="input-beds" /></div>
            <div><Label>Purchase Date</Label><Input type="date" value={form.purchaseDate} onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })} /></div>
            <div>
              <Label>Source Type</Label>
              <Select value={form.sourceType} onValueChange={(v) => setForm({ ...form, sourceType: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="offering">Offering</SelectItem>
                  <SelectItem value="secondary">Secondary</SelectItem>
                  <SelectItem value="transfer">Transfer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Amount (GHS)</Label><Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="transferred">Transferred</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createOwnership.isPending} data-testid="save-ownership">Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
