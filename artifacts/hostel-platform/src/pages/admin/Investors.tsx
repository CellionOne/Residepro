import { useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import { useListInvestors, useCreateInvestor, useUpdateInvestor, getListInvestorsQueryKey, type Investor } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Plus, ShieldCheck } from "lucide-react";

const EMPTY_FORM = {
  fullName: "",
  email: "",
  phone: "",
  address: "",
  investorType: "individual",
  organisationName: "",
  isTrinityMember: false,
  notes: "",
};

export default function Investors() {
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });

  const qc = useQueryClient();
  const { data: investors, isLoading } = useListInvestors();
  const createInvestor = useCreateInvestor();
  const updateInvestor = useUpdateInvestor();

  const openCreate = () => { setEditingId(null); setForm({ ...EMPTY_FORM }); setOpen(true); };
  const openEdit = (inv: Investor) => {
    setEditingId(inv.id);
    setForm({
      fullName: inv.fullName,
      email: inv.email,
      phone: inv.phone || "",
      address: inv.address || "",
      investorType: inv.investorType,
      organisationName: inv.organisationName || "",
      isTrinityMember: inv.isTrinityMember ?? false,
      notes: inv.notes || "",
    });
    setOpen(true);
  };

  const handleSave = async () => {
    if (editingId) {
      await updateInvestor.mutateAsync({ id: editingId, data: form });
    } else {
      await createInvestor.mutateAsync({ data: form });
    }
    qc.invalidateQueries({ queryKey: getListInvestorsQueryKey() });
    setOpen(false);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-6 h-6" />
            <h1 className="text-2xl font-bold tracking-tight">Investors</h1>
          </div>
          <Button onClick={openCreate} data-testid="add-investor"><Plus className="w-4 h-4 mr-2" />Add Investor</Button>
        </div>

        {isLoading ? <Skeleton className="w-full h-64" /> : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Organisation</TableHead>
                <TableHead>Trinity Group</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {investors?.map((inv) => (
                <TableRow key={inv.id} data-testid={`investor-row-${inv.id}`}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <button className="font-medium text-primary hover:underline" onClick={() => navigate(`/investors/${inv.id}`)} data-testid={`investor-link-${inv.id}`}>{inv.fullName}</button>
                    </div>
                  </TableCell>
                  <TableCell>{inv.email}</TableCell>
                  <TableCell>{inv.phone || "-"}</TableCell>
                  <TableCell><Badge variant="outline">{inv.investorType}</Badge></TableCell>
                  <TableCell>{inv.organisationName || "-"}</TableCell>
                  <TableCell>
                    {inv.isTrinityMember ? (
                      <Badge variant="default" className="gap-1 bg-purple-600 hover:bg-purple-700">
                        <ShieldCheck className="w-3 h-3" /> Trinity Group
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Button size="sm" variant="outline" onClick={() => openEdit(inv)} data-testid={`edit-investor-${inv.id}`}>Edit</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editingId ? "Edit Investor" : "Add Investor"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2"><Label>Full Name</Label><Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} data-testid="input-fullname" /></div>
            <div><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} data-testid="input-email" /></div>
            <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="col-span-2"><Label>Address</Label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
            <div>
              <Label>Investor Type</Label>
              <Select value={form.investorType} onValueChange={(v) => setForm({ ...form, investorType: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="individual">Individual</SelectItem>
                  <SelectItem value="organisation">Organisation</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Organisation Name</Label><Input value={form.organisationName} onChange={(e) => setForm({ ...form, organisationName: e.target.value })} /></div>
            <div className="col-span-2">
              <div className="flex items-center gap-3 rounded-md border px-3 py-2.5">
                <Checkbox
                  id="trinity-member"
                  checked={form.isTrinityMember}
                  onCheckedChange={(checked) => setForm({ ...form, isTrinityMember: !!checked })}
                />
                <div>
                  <Label htmlFor="trinity-member" className="cursor-pointer font-medium flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-purple-600" />
                    Trinity Group Member
                  </Label>
                  <p className="text-xs text-muted-foreground mt-0.5">Trinity Group members are exempt from installment surcharges on all payment plans.</p>
                </div>
              </div>
            </div>
            <div className="col-span-2"><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createInvestor.isPending || updateInvestor.isPending} data-testid="save-investor">Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
