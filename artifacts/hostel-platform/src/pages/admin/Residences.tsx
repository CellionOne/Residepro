import { useState } from "react";
import {
  useListResidences, useCreateResidence, useUpdateResidence, useDeleteResidence, useGenerateResidenceInventory,
} from "@workspace/api-client-react";
import type { CreateResidenceBody, UpdateResidenceBody } from "@workspace/api-client-react";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Edit, Trash2, Settings } from "lucide-react";

export function Residences() {
  const { data: residences, isLoading, refetch } = useListResidences();
  const createResidence = useCreateResidence();
  const updateResidence = useUpdateResidence();
  const deleteResidence = useDeleteResidence();
  const generateInventory = useGenerateResidenceInventory();
  const { toast } = useToast();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<CreateResidenceBody & { status?: string }>({
    name: "", code: "", campus: "", address: "", numberOfFloors: 1, totalRooms: 0, bedsPerRoom: 1, status: "active", enableRoomEquivalentView: true
  });

  const handleOpenDialog = (residence?: { id: number; name: string; code: string; campus?: string | null; address?: string | null; numberOfFloors: number; totalRooms: number; bedsPerRoom: number; status: string; enableRoomEquivalentView?: boolean | null }) => {
    if (residence) {
      setEditingId(residence.id);
      setFormData({
        name: residence.name, code: residence.code, campus: residence.campus || "", address: residence.address || "", 
        numberOfFloors: residence.numberOfFloors, totalRooms: residence.totalRooms, bedsPerRoom: residence.bedsPerRoom, 
        status: residence.status, enableRoomEquivalentView: residence.enableRoomEquivalentView ?? true
      });
    } else {
      setEditingId(null);
      setFormData({ name: "", code: "", campus: "", address: "", numberOfFloors: 1, totalRooms: 0, bedsPerRoom: 1, status: "active", enableRoomEquivalentView: true });
    }
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      if (editingId) {
        const updateData: UpdateResidenceBody = {
          name: formData.name, code: formData.code, campus: formData.campus, address: formData.address,
          numberOfFloors: formData.numberOfFloors, totalRooms: formData.totalRooms, bedsPerRoom: formData.bedsPerRoom,
        };
        await updateResidence.mutateAsync({ id: editingId, data: updateData });
        toast({ title: "Residence updated" });
      } else {
        await createResidence.mutateAsync({ data: formData as CreateResidenceBody });
        toast({ title: "Residence created" });
      }
      setIsDialogOpen(false);
      refetch();
    } catch (error) {
      toast({ title: "Error", description: "Failed to save residence", variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this residence?")) {
      try {
        await deleteResidence.mutateAsync({ id });
        toast({ title: "Residence deleted" });
        refetch();
      } catch (error) {
        toast({ title: "Error", description: "Failed to delete residence", variant: "destructive" });
      }
    }
  };

  const handleGenerateInventory = async (id: number) => {
    try {
      await generateInventory.mutateAsync({ id });
      toast({ title: "Inventory generated successfully" });
      refetch();
    } catch (error) {
      toast({ title: "Error", description: "Failed to generate inventory", variant: "destructive" });
    }
  };

  if (isLoading) return <Skeleton className="w-full h-[400px]" />;

  return (
    <AdminLayout>
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Residences</h1>
        <Button onClick={() => handleOpenDialog()}>Add Residence</Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Code</TableHead>
            <TableHead>Campus</TableHead>
            <TableHead>Floors</TableHead>
            <TableHead>Rooms</TableHead>
            <TableHead>Beds/Room</TableHead>
            <TableHead>Total Beds</TableHead>
            <TableHead>Saleable</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {residences?.map(res => (
            <TableRow key={res.id}>
              <TableCell>
                <Link href={`/residences/${res.id}`} className="font-medium text-blue-600 hover:underline">
                  {res.name}
                </Link>
              </TableCell>
              <TableCell>{res.code}</TableCell>
              <TableCell>{res.campus}</TableCell>
              <TableCell>{res.numberOfFloors}</TableCell>
              <TableCell>{res.totalRooms}</TableCell>
              <TableCell>{res.bedsPerRoom}</TableCell>
              <TableCell>{res.totalBedSpaces}</TableCell>
              <TableCell>{res.saleableBedSpaces}</TableCell>
              <TableCell>
                <Badge variant={res.status === "active" ? "default" : res.status === "maintenance" ? "secondary" : "destructive"}>
                  {res.status}
                </Badge>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(res)}><Edit className="w-4 h-4" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(res.id)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
                  <Button variant="outline" size="sm" onClick={() => handleGenerateInventory(res.id)}>Generate</Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Residence" : "Add Residence"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2"><Label>Name</Label><Input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} /></div>
            <div className="grid gap-2"><Label>Code</Label><Input value={formData.code} onChange={e => setFormData({ ...formData, code: e.target.value })} /></div>
            <div className="grid gap-2"><Label>Campus</Label><Input value={formData.campus ?? ""} onChange={e => setFormData({ ...formData, campus: e.target.value })} /></div>
            <div className="grid gap-2"><Label>Address</Label><Input value={formData.address ?? ""} onChange={e => setFormData({ ...formData, address: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2"><Label>Floors</Label><Input type="number" value={formData.numberOfFloors} onChange={e => setFormData({ ...formData, numberOfFloors: Number(e.target.value) })} /></div>
              <div className="grid gap-2"><Label>Rooms</Label><Input type="number" value={formData.totalRooms} onChange={e => setFormData({ ...formData, totalRooms: Number(e.target.value) })} /></div>
              <div className="grid gap-2"><Label>Beds per Room</Label><Input type="number" value={formData.bedsPerRoom} onChange={e => setFormData({ ...formData, bedsPerRoom: Number(e.target.value) })} /></div>
              <div className="grid gap-2">
                <Label>Status</Label>
                <Select value={formData.status} onValueChange={v => setFormData({ ...formData, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox id="roomEquivalent" checked={formData.enableRoomEquivalentView} onCheckedChange={c => setFormData({ ...formData, enableRoomEquivalentView: !!c })} />
              <Label htmlFor="roomEquivalent">Enable Room Equivalent View</Label>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleSave}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </AdminLayout>
  );
}
export default Residences;
