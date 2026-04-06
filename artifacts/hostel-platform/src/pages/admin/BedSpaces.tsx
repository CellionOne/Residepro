import { useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import { useListBedSpaces, useUpdateBedSpace, useListResidences, useListRooms } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useQueryClient } from "@tanstack/react-query";
import { getListBedSpacesQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Bed } from "lucide-react";

function statusVariant(status: string) {
  if (["occupied"].includes(status)) return "default";
  if (["vacant"].includes(status)) return "secondary";
  return "outline";
}

export default function BedSpaces() {
  const [residenceId, setResidenceId] = useState<string>("all");
  const [roomId, setRoomId] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [editingBed, setEditingBed] = useState<{ id: number; status: string; isSaleable: boolean; isReserved: boolean; isUnderMaintenance: boolean } | null>(null);
  const [editForm, setEditForm] = useState({ status: "", isSaleable: true, isReserved: false, isUnderMaintenance: false });

  const qc = useQueryClient();
  const { data: residences } = useListResidences();
  const { data: rooms } = useListRooms({ residenceId: residenceId !== "all" ? parseInt(residenceId) : undefined });
  const { data: bedSpaces, isLoading } = useListBedSpaces({
    residenceId: residenceId !== "all" ? parseInt(residenceId) : undefined,
    roomId: roomId !== "all" ? parseInt(roomId) : undefined,
    status: statusFilter !== "all" ? statusFilter : undefined,
  });
  const updateBedSpace = useUpdateBedSpace();

  const openEdit = (bed: { id: number; status: string; isSaleable: boolean; isReserved: boolean; isUnderMaintenance: boolean }) => {
    setEditingBed(bed);
    setEditForm({ status: bed.status, isSaleable: bed.isSaleable, isReserved: bed.isReserved, isUnderMaintenance: bed.isUnderMaintenance });
  };

  const handleSave = async () => {
    if (!editingBed) return;
    await updateBedSpace.mutateAsync({ id: editingBed.id, data: editForm });
    qc.invalidateQueries({ queryKey: getListBedSpacesQueryKey() });
    setEditingBed(null);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Bed className="w-6 h-6" />
          <h1 className="text-2xl font-bold tracking-tight">Bed Spaces</h1>
        </div>

        <div className="flex gap-3 flex-wrap">
          <Select value={residenceId} onValueChange={(v) => { setResidenceId(v); setRoomId("all"); }}>
            <SelectTrigger className="w-48" data-testid="filter-residence">
              <SelectValue placeholder="All Residences" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Residences</SelectItem>
              {residences?.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={roomId} onValueChange={setRoomId}>
            <SelectTrigger className="w-48" data-testid="filter-room">
              <SelectValue placeholder="All Rooms" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Rooms</SelectItem>
              {rooms?.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.roomNumber}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36" data-testid="filter-status">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="vacant">Vacant</SelectItem>
              <SelectItem value="occupied">Occupied</SelectItem>
              <SelectItem value="maintenance">Maintenance</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? <Skeleton className="w-full h-64" /> : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Label</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Saleable</TableHead>
                <TableHead>Reserved</TableHead>
                <TableHead>Maintenance</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bedSpaces?.map((bed) => (
                <TableRow key={bed.id} data-testid={`bed-row-${bed.id}`}>
                  <TableCell className="font-medium">{bed.displayLabel}</TableCell>
                  <TableCell><Badge variant={statusVariant(bed.status)}>{bed.status}</Badge></TableCell>
                  <TableCell>{bed.isSaleable ? "Yes" : "No"}</TableCell>
                  <TableCell>{bed.isReserved ? "Yes" : "No"}</TableCell>
                  <TableCell>{bed.isUnderMaintenance ? "Yes" : "No"}</TableCell>
                  <TableCell>
                    <Button size="sm" variant="outline" onClick={() => openEdit(bed)} data-testid={`edit-bed-${bed.id}`}>Edit</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={!!editingBed} onOpenChange={() => setEditingBed(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Bed Space</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label>Status</Label>
              <Select value={editForm.status} onValueChange={(v) => setEditForm({ ...editForm, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="vacant">Vacant</SelectItem>
                  <SelectItem value="occupied">Occupied</SelectItem>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between">
              <Label>Saleable</Label>
              <Switch checked={editForm.isSaleable} onCheckedChange={(v) => setEditForm({ ...editForm, isSaleable: v })} />
            </div>
            <div className="flex items-center justify-between">
              <Label>Reserved</Label>
              <Switch checked={editForm.isReserved} onCheckedChange={(v) => setEditForm({ ...editForm, isReserved: v })} />
            </div>
            <div className="flex items-center justify-between">
              <Label>Under Maintenance</Label>
              <Switch checked={editForm.isUnderMaintenance} onCheckedChange={(v) => setEditForm({ ...editForm, isUnderMaintenance: v })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingBed(null)}>Cancel</Button>
            <Button onClick={handleSave} disabled={updateBedSpace.isPending} data-testid="save-bed">Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
