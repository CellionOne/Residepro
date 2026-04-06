import { useState } from "react";
import { useListRooms, useUpdateRoom, useListResidences } from "@workspace/api-client-react";
import type { UpdateRoomBody, Room } from "@workspace/api-client-react";
import AdminLayout from "@/components/layout/AdminLayout";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Edit } from "lucide-react";

export function Rooms() {
  const [residenceIdFilter, setResidenceIdFilter] = useState<string>("all");
  const { data: rooms, isLoading, refetch } = useListRooms({ residenceId: residenceIdFilter === "all" ? undefined : Number(residenceIdFilter) });
  const { data: residences } = useListResidences();
  const updateRoom = useUpdateRoom();
  const { toast } = useToast();

  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [formData, setFormData] = useState<Pick<UpdateRoomBody, "status" | "maintenanceStatus" | "occupancyCount">>({ status: "active", maintenanceStatus: "", occupancyCount: 0 });

  const handleEdit = (room: Room) => {
    setEditingRoom(room);
    setFormData({
      status: room.status,
      maintenanceStatus: room.maintenanceStatus || "none",
      occupancyCount: room.occupancyCount || 0
    });
  };

  const handleSave = async () => {
    if (!editingRoom) return;
    try {
      const data: UpdateRoomBody = { status: formData.status, maintenanceStatus: formData.maintenanceStatus, occupancyCount: formData.occupancyCount };
      await updateRoom.mutateAsync({ id: editingRoom.id, data });
      toast({ title: "Room updated" });
      setEditingRoom(null);
      refetch();
    } catch (e) {
      toast({ title: "Error", variant: "destructive" });
    }
  };

  return (
    <AdminLayout>
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Rooms</h1>
        <div className="flex items-center gap-4">
          <Select value={residenceIdFilter} onValueChange={setResidenceIdFilter}>
            <SelectTrigger className="w-[200px]"><SelectValue placeholder="All Residences" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Residences</SelectItem>
              {residences?.map(r => <SelectItem key={r.id} value={r.id.toString()}>{r.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? <Skeleton className="w-full h-[400px]" /> : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Residence</TableHead>
              <TableHead>Room</TableHead>
              <TableHead>Beds</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Occupancy</TableHead>
              <TableHead>Maintenance</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rooms?.map(room => (
              <TableRow key={room.id}>
                <TableCell>{residences?.find(r => r.id === room.residenceId)?.name}</TableCell>
                <TableCell>{room.roomNumber}</TableCell>
                <TableCell>{room.bedCount}</TableCell>
                <TableCell><Badge variant={room.status === "active" ? "default" : "secondary"}>{room.status}</Badge></TableCell>
                <TableCell>{room.occupancyCount} / {room.bedCount}</TableCell>
                <TableCell>{room.maintenanceStatus}</TableCell>
                <TableCell>
                  <Button variant="ghost" size="icon" onClick={() => handleEdit(room)}><Edit className="w-4 h-4" /></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog open={!!editingRoom} onOpenChange={(o) => !o && setEditingRoom(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Room {editingRoom?.roomNumber}</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Status</Label>
              <Select value={formData.status ?? ""} onValueChange={v => setFormData({...formData, status: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Maintenance Status</Label>
              <Select value={formData.maintenanceStatus ?? ""} onValueChange={v => setFormData({...formData, maintenanceStatus: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Occupancy Count</Label>
              <Input type="number" value={formData.occupancyCount ?? 0} onChange={e => setFormData({...formData, occupancyCount: Number(e.target.value)})} />
            </div>
          </div>
          <DialogFooter><Button onClick={handleSave}>Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </AdminLayout>
  );
}
export default Rooms;
