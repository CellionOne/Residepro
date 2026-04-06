import { useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import { useListOccupancySnapshots, useCreateOccupancySnapshot, useListResidences, useListOccupancyImportBatches, useImportOccupancyCsv, getListOccupancySnapshotsQueryKey, getListOccupancyImportBatchesQueryKey } from "@workspace/api-client-react";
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
import { Activity, Plus } from "lucide-react";

export default function Occupancy() {
  const [residenceFilter, setResidenceFilter] = useState<string>("all");
  const [period, setPeriod] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ residenceId: "", reportingPeriod: "", occupiedCount: "0", vacantCount: "0", sourceType: "manual" });
  const [csvData, setCsvData] = useState("");
  const [csvResidenceId, setCsvResidenceId] = useState("");
  const [csvPeriod, setCsvPeriod] = useState("");
  const [importResult, setImportResult] = useState<any>(null);

  const qc = useQueryClient();
  const { data: residences } = useListResidences();
  const { data: snapshots, isLoading } = useListOccupancySnapshots({
    residenceId: residenceFilter !== "all" ? parseInt(residenceFilter) : undefined,
    period: period || undefined,
  });
  const { data: batches } = useListOccupancyImportBatches();
  const createSnapshot = useCreateOccupancySnapshot();
  const importCsv = useImportOccupancyCsv();

  const handleSave = async () => {
    await createSnapshot.mutateAsync({ data: { ...form, residenceId: parseInt(form.residenceId), occupiedCount: parseInt(form.occupiedCount), vacantCount: parseInt(form.vacantCount), occupiedFlag: parseInt(form.occupiedCount) > 0 } });
    qc.invalidateQueries({ queryKey: getListOccupancySnapshotsQueryKey() });
    setOpen(false);
  };

  const handleImport = async () => {
    const result = await importCsv.mutateAsync({ data: { residenceId: parseInt(csvResidenceId), reportingPeriod: csvPeriod, csvData } });
    setImportResult(result);
    qc.invalidateQueries({ queryKey: getListOccupancyImportBatchesQueryKey() });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-2"><Activity className="w-6 h-6" /><h1 className="text-2xl font-bold tracking-tight">Occupancy</h1></div>

        <Tabs defaultValue="snapshots">
          <TabsList>
            <TabsTrigger value="snapshots">Snapshots</TabsTrigger>
            <TabsTrigger value="import">CSV Import</TabsTrigger>
          </TabsList>

          <TabsContent value="snapshots" className="space-y-4">
            <div className="flex gap-3 flex-wrap items-center justify-between">
              <div className="flex gap-3">
                <Select value={residenceFilter} onValueChange={setResidenceFilter}>
                  <SelectTrigger className="w-48"><SelectValue placeholder="All Residences" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Residences</SelectItem>
                    {residences?.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input placeholder="Period (e.g. 2024-Q1)" value={period} onChange={(e) => setPeriod(e.target.value)} className="w-44" />
              </div>
              <Button onClick={() => setOpen(true)} data-testid="add-snapshot"><Plus className="w-4 h-4 mr-2" />Add Snapshot</Button>
            </div>

            {isLoading ? <Skeleton className="w-full h-64" /> : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Residence</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead>Occupied</TableHead>
                    <TableHead>Vacant</TableHead>
                    <TableHead>Occupancy Rate</TableHead>
                    <TableHead>Source</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {snapshots?.map((s) => {
                    const total = s.occupiedCount + s.vacantCount;
                    const rate = total > 0 ? (s.occupiedCount / total * 100).toFixed(1) : "0.0";
                    return (
                      <TableRow key={s.id} data-testid={`snapshot-row-${s.id}`}>
                        <TableCell className="font-medium">{s.residenceName || "-"}</TableCell>
                        <TableCell>{s.reportingPeriod}</TableCell>
                        <TableCell>{s.occupiedCount}</TableCell>
                        <TableCell>{s.vacantCount}</TableCell>
                        <TableCell>{rate}%</TableCell>
                        <TableCell><Badge variant="outline">{s.sourceType}</Badge></TableCell>
                      </TableRow>
                    );
                  })}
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
              <div><Label>Reporting Period</Label><Input value={csvPeriod} onChange={(e) => setCsvPeriod(e.target.value)} placeholder="e.g. 2024-Q3" /></div>
              <div className="col-span-2"><Label>CSV Data (columns: period,occupied,vacant)</Label><Textarea rows={6} value={csvData} onChange={(e) => setCsvData(e.target.value)} placeholder="period,occupied,vacant&#10;2024-Q1,144,36" data-testid="csv-input" /></div>
              <Button onClick={handleImport} disabled={importCsv.isPending || !csvResidenceId || !csvData} data-testid="import-csv">Import</Button>
            </div>
            {importResult && (
              <div className="text-sm p-3 bg-muted rounded-md">
                <p>Imported: {importResult.successRows} rows, {importResult.errorRows} errors</p>
              </div>
            )}
            {batches && batches.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2 text-sm">Import History</h3>
                <Table>
                  <TableHeader><TableRow><TableHead>File</TableHead><TableHead>Type</TableHead><TableHead>Total</TableHead><TableHead>Success</TableHead><TableHead>Errors</TableHead><TableHead>Status</TableHead><TableHead>Date</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {batches.map((b) => (
                      <TableRow key={b.id}>
                        <TableCell>{b.fileName || "-"}</TableCell>
                        <TableCell>{b.importType}</TableCell>
                        <TableCell>{b.totalRows}</TableCell>
                        <TableCell>{b.successRows}</TableCell>
                        <TableCell>{b.errorRows}</TableCell>
                        <TableCell><Badge variant={b.status === "completed" ? "default" : "outline"}>{b.status}</Badge></TableCell>
                        <TableCell>{new Date(b.createdAt).toLocaleDateString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Occupancy Snapshot</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2">
              <Label>Residence</Label>
              <Select value={form.residenceId} onValueChange={(v) => setForm({ ...form, residenceId: v })}>
                <SelectTrigger><SelectValue placeholder="Select residence" /></SelectTrigger>
                <SelectContent>{residences?.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="col-span-2"><Label>Reporting Period</Label><Input value={form.reportingPeriod} onChange={(e) => setForm({ ...form, reportingPeriod: e.target.value })} placeholder="e.g. 2024-Q1" /></div>
            <div><Label>Occupied Count</Label><Input type="number" value={form.occupiedCount} onChange={(e) => setForm({ ...form, occupiedCount: e.target.value })} /></div>
            <div><Label>Vacant Count</Label><Input type="number" value={form.vacantCount} onChange={(e) => setForm({ ...form, vacantCount: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createSnapshot.isPending} data-testid="save-snapshot">Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
