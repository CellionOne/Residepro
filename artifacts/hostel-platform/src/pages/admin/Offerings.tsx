import { useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import {
  useListOfferings,
  useCreateOffering,
  useUpdateOffering,
  useListResidences,
  useGetPaymentPlanSettings,
  getListOfferingsQueryKey,
  type Offering,
} from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Briefcase, Plus, Info, BarChart2 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import OfferingSimulator from "@/components/OfferingSimulator";

const currency = formatCurrency;

function statusVariant(s: string) {
  if (s === "open") return "default";
  if (s === "closed") return "secondary";
  return "outline";
}

function offeringTypeLabel(t: string) {
  if (t === "lease") return "Lease";
  if (t === "outright") return "Outright Sale";
  return t;
}

type OfferingFormState = {
  name: string;
  residenceId: string;
  totalBedSpacesAvailable: number;
  trinityQuota: number;
  publicQuota: number;
  bedsPerRoomRef: number;
  offeringType: string;
  unitPricePlaceholder: number | null;
  status: string;
  openingDate: string;
  closingDate: string;
  notes: string;
};

const EMPTY: OfferingFormState = {
  name: "",
  residenceId: "",
  totalBedSpacesAvailable: 0,
  trinityQuota: 0,
  publicQuota: 0,
  bedsPerRoomRef: 6,
  offeringType: "outright",
  unitPricePlaceholder: null,
  status: "open",
  openingDate: "",
  closingDate: "",
  notes: "",
};

export default function Offerings() {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<OfferingFormState>({ ...EMPTY });
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [simulatorOffering, setSimulatorOffering] = useState<Offering | null>(null);

  const qc = useQueryClient();
  const { data: offerings, isLoading } = useListOfferings();
  const { data: residences } = useListResidences();
  const { data: paymentPlans } = useGetPaymentPlanSettings();
  const createOffering = useCreateOffering();
  const updateOffering = useUpdateOffering();

  const openCreate = () => { setEditingId(null); setForm({ ...EMPTY }); setOpen(true); };
  const openEdit = (o: Offering) => {
    setEditingId(o.id);
    setForm({
      name: o.name,
      residenceId: String(o.residenceId),
      totalBedSpacesAvailable: o.totalBedSpacesAvailable,
      trinityQuota: o.trinityQuota,
      publicQuota: o.publicQuota,
      bedsPerRoomRef: o.bedsPerRoomRef,
      offeringType: o.offeringType,
      unitPricePlaceholder: o.unitPricePlaceholder ?? null,
      status: o.status,
      openingDate: o.openingDate ?? "",
      closingDate: o.closingDate ?? "",
      notes: o.notes ?? "",
    });
    setOpen(true);
  };

  const handleSave = async () => {
    const payload = { ...form, residenceId: parseInt(form.residenceId) };
    if (editingId) {
      await updateOffering.mutateAsync({ id: editingId, data: payload });
    } else {
      await createOffering.mutateAsync({ data: payload });
    }
    qc.invalidateQueries({ queryKey: getListOfferingsQueryKey() });
    setOpen(false);
  };

  const surcharge4x = paymentPlans?.surcharge4x ?? 10;
  const surcharge12x = paymentPlans?.surcharge12x ?? 15;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2"><Briefcase className="w-6 h-6" /><h1 className="text-2xl font-bold tracking-tight">Offerings</h1></div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => { setSimulatorOffering(null); setSimulatorOpen(true); }}
              data-testid="open-simulator-blank"
            >
              <BarChart2 className="w-4 h-4 mr-2" />Simulate
            </Button>
            <Button onClick={openCreate} data-testid="add-offering"><Plus className="w-4 h-4 mr-2" />New Offering</Button>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-700" data-testid="payment-plans-info">
          <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>
            Payment plan surcharges: full payment — no surcharge · 4 installments — +{surcharge4x}% · 12 installments — +{surcharge12x}%. Trinity Group members pay base price on all plans.
          </span>
        </div>

        {isLoading ? <Skeleton className="w-full h-64" /> : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Residence</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Total Beds</TableHead>
                <TableHead>Trinity Group Quota</TableHead>
                <TableHead>Public Quota</TableHead>
                <TableHead>Unit Price</TableHead>
                <TableHead>Opening</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {offerings?.map((o) => (
                <TableRow key={o.id} data-testid={`offering-row-${o.id}`}>
                  <TableCell className="font-medium">{o.name}</TableCell>
                  <TableCell>{o.residenceName || "-"}</TableCell>
                  <TableCell>
                    <Badge variant={o.offeringType === "lease" ? "outline" : "secondary"}>{offeringTypeLabel(o.offeringType)}</Badge>
                  </TableCell>
                  <TableCell><Badge variant={statusVariant(o.status)}>{o.status}</Badge></TableCell>
                  <TableCell>{o.totalBedSpacesAvailable}</TableCell>
                  <TableCell>{o.trinityQuota}</TableCell>
                  <TableCell>{o.publicQuota}</TableCell>
                  <TableCell>{o.unitPricePlaceholder ? currency(o.unitPricePlaceholder) : "-"}</TableCell>
                  <TableCell>{o.openingDate || "-"}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => { setSimulatorOffering(o); setSimulatorOpen(true); }}
                        title="Open financial simulator"
                        data-testid={`simulate-offering-${o.id}`}
                      >
                        <BarChart2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => openEdit(o)} data-testid={`edit-offering-${o.id}`}>Edit</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editingId ? "Edit Offering" : "New Offering"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2"><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="col-span-2">
              <Label>Residence</Label>
              <Select value={form.residenceId} onValueChange={(v) => setForm({ ...form, residenceId: v })}>
                <SelectTrigger><SelectValue placeholder="Select residence" /></SelectTrigger>
                <SelectContent>{residences?.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Offering Type</Label>
              <Select value={form.offeringType} onValueChange={(v) => setForm({ ...form, offeringType: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="outright">Outright Sale</SelectItem>
                  <SelectItem value="lease">Lease</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Total Bed Spaces</Label><Input type="number" value={form.totalBedSpacesAvailable} onChange={(e) => setForm({ ...form, totalBedSpacesAvailable: parseInt(e.target.value) || 0 })} /></div>
            <div><Label>Trinity Group Quota</Label><Input type="number" value={form.trinityQuota} onChange={(e) => setForm({ ...form, trinityQuota: parseInt(e.target.value) || 0 })} /></div>
            <div><Label>Public Quota</Label><Input type="number" value={form.publicQuota} onChange={(e) => setForm({ ...form, publicQuota: parseInt(e.target.value) || 0 })} /></div>
            <div><Label>Beds Per Room Ref</Label><Input type="number" value={form.bedsPerRoomRef} onChange={(e) => setForm({ ...form, bedsPerRoomRef: parseInt(e.target.value) || 6 })} /></div>
            <div><Label>Unit Price (₦)</Label><Input type="number" value={form.unitPricePlaceholder ?? ""} onChange={(e) => setForm({ ...form, unitPricePlaceholder: e.target.value ? parseFloat(e.target.value) : null })} /></div>
            <div><Label>Opening Date</Label><Input type="date" value={form.openingDate} onChange={(e) => setForm({ ...form, openingDate: e.target.value })} /></div>
            <div><Label>Closing Date</Label><Input type="date" value={form.closingDate} onChange={(e) => setForm({ ...form, closingDate: e.target.value })} /></div>
            <div className="col-span-2">
              <div className="flex items-start gap-2 rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-700">
                <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <span>
                  Payment plans: Full payment (no surcharge) · 4 installments (+{surcharge4x}%) · 12 installments (+{surcharge12x}%). Trinity Group members pay base price on all plans. Configure rates in Settings → Payment Plans.
                </span>
              </div>
            </div>
            <div className="col-span-2"><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createOffering.isPending || updateOffering.isPending} data-testid="save-offering">Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <OfferingSimulator
        open={simulatorOpen}
        onClose={() => setSimulatorOpen(false)}
        offering={simulatorOffering}
      />
    </AdminLayout>
  );
}
