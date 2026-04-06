import { useState } from "react";
import InvestorLayout from "@/components/layout/InvestorLayout";
import {
  useListInvestorOfferings,
  useListMyApplications,
  useApplyForOffering,
  getListMyApplicationsQueryKey,
  type InvestorOffering,
  type OfferingApplication,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MapPin, BedDouble, Calendar, Briefcase, Clock, CheckCircle2, XCircle } from "lucide-react";

type PaymentPlan = "full" | "installment_4" | "installment_12";

const PLAN_LABELS: Record<PaymentPlan, string> = {
  full: "Full Payment (no surcharge)",
  installment_4: "4 Installments",
  installment_12: "12 Installments",
};

function statusColors(status: string) {
  const map: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    approved: "bg-green-100 text-green-800",
    paid: "bg-blue-100 text-blue-800",
    rejected: "bg-red-100 text-red-800",
  };
  return map[status] ?? "bg-gray-100 text-gray-700";
}

function StatusIcon({ status }: { status: string }) {
  if (status === "pending") return <Clock className="w-3.5 h-3.5" />;
  if (status === "approved" || status === "paid") return <CheckCircle2 className="w-3.5 h-3.5" />;
  if (status === "rejected") return <XCircle className="w-3.5 h-3.5" />;
  return null;
}

function ApplicationsTable({ apps }: { apps: OfferingApplication[] }) {
  if (!apps.length) return <p className="text-sm text-gray-400">No applications yet.</p>;
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-gray-100">
          <th className="text-left py-2 pr-4 font-medium text-gray-600">Offering</th>
          <th className="text-left py-2 pr-4 font-medium text-gray-600">Plan</th>
          <th className="text-right py-2 pr-4 font-medium text-gray-600">Beds</th>
          <th className="text-right py-2 pr-4 font-medium text-gray-600">Total Amount</th>
          <th className="text-left py-2 font-medium text-gray-600">Status</th>
        </tr>
      </thead>
      <tbody>
        {apps.map((app) => (
          <tr key={app.id} className="border-b border-gray-50 hover:bg-gray-50">
            <td className="py-2 pr-4 text-gray-900">{app.offeringName ?? `Offering #${app.offeringId}`}</td>
            <td className="py-2 pr-4 text-gray-600">{PLAN_LABELS[app.paymentPlan as PaymentPlan] ?? app.paymentPlan}</td>
            <td className="py-2 pr-4 text-right text-gray-700">{app.bedsRequested}</td>
            <td className="py-2 pr-4 text-right text-gray-900 font-medium">{formatCurrency(app.totalAmount)}</td>
            <td className="py-2">
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full font-medium ${statusColors(app.status)}`}>
                <StatusIcon status={app.status} />
                {app.status}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

type EoiForm = {
  paymentPlan: PaymentPlan;
  bedsRequested: number;
  notes: string;
};

function EoiModal({
  offering,
  open,
  onClose,
}: {
  offering: InvestorOffering;
  open: boolean;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const apply = useApplyForOffering();

  const [form, setForm] = useState<EoiForm>({
    paymentPlan: "full",
    bedsRequested: 1,
    notes: "",
  });

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const selectedPlan = offering.pricing[form.paymentPlan];
  const totalAmount = selectedPlan.totalPerBed * form.bedsRequested;
  const surchargeLabel =
    offering.isTrinityMember
      ? "Trinity Group member — no surcharge applied"
      : selectedPlan.surchargeRate > 0
        ? `+${(selectedPlan.surchargeRate * 100).toFixed(0)}% surcharge applied`
        : "No surcharge";

  const handleSubmit = async () => {
    setError(null);
    try {
      await apply.mutateAsync({
        id: offering.id,
        data: {
          paymentPlan: form.paymentPlan,
          bedsRequested: form.bedsRequested,
          notes: form.notes || undefined,
        },
      });
      qc.invalidateQueries({ queryKey: getListMyApplicationsQueryKey() });
      setSuccess(true);
    } catch (e: unknown) {
      setError((e as Error).message ?? "Failed to submit application");
    }
  };

  const handleClose = () => {
    setForm({ paymentPlan: "full", bedsRequested: 1, notes: "" });
    setError(null);
    setSuccess(false);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{success ? "Application Submitted" : `Apply — ${offering.name}`}</DialogTitle>
        </DialogHeader>

        {success ? (
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-lg p-4">
              <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
              <div>
                <p className="font-medium text-green-900">Expression of Interest Received</p>
                <p className="text-sm text-green-700 mt-0.5">
                  Your EOI for <strong>{offering.name}</strong> has been submitted successfully. The investment team will review and contact you.
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleClose}>Close</Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-4 py-2">
            <div>
              <Label>Payment Plan</Label>
              <Select
                value={form.paymentPlan}
                onValueChange={(v) => setForm({ ...form, paymentPlan: v as PaymentPlan })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(["full", "installment_4", "installment_12"] as PaymentPlan[]).map((plan) => (
                    <SelectItem key={plan} value={plan}>
                      {PLAN_LABELS[plan]} — {formatCurrency(offering.pricing[plan].totalPerBed)}/bed
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {surchargeLabel && (
                <p className="text-xs text-muted-foreground mt-1">{surchargeLabel}</p>
              )}
            </div>

            <div>
              <Label>Number of Bed Spaces</Label>
              <Input
                type="number"
                min={1}
                max={offering.totalBedSpacesAvailable}
                value={form.bedsRequested}
                onChange={(e) => setForm({ ...form, bedsRequested: parseInt(e.target.value) || 1 })}
              />
            </div>

            <div className="bg-muted/50 rounded-lg p-3 text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Unit price</span>
                <span>{formatCurrency(offering.unitPricePlaceholder ?? 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Bed spaces</span>
                <span>{form.bedsRequested}</span>
              </div>
              <div className="flex justify-between font-semibold border-t pt-1 mt-1">
                <span>Estimated Total</span>
                <span>{formatCurrency(totalAmount)}</span>
              </div>
            </div>

            <div>
              <Label>Notes (optional)</Label>
              <Textarea
                rows={2}
                placeholder="Any questions or notes for the investment team..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-2">{error}</p>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={handleClose}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={apply.isPending}>
                {apply.isPending ? "Submitting..." : "Submit EOI"}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function OfferingCard({
  offering,
  onApply,
}: {
  offering: InvestorOffering;
  onApply: (o: InvestorOffering) => void;
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-gray-900 leading-snug">{offering.name}</h3>
          {offering.residenceName && (
            <div className="flex items-center gap-1.5 text-sm text-gray-500 mt-1">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>{offering.residenceName}{offering.residenceCampus ? ` — ${offering.residenceCampus}` : ""}</span>
            </div>
          )}
        </div>
        <Badge variant="outline" className="shrink-0">
          {offering.offeringType === "lease" ? "Lease" : "Outright Sale"}
        </Badge>
      </div>

      {offering.residenceDescription && (
        <p className="text-sm text-gray-600 line-clamp-2">{offering.residenceDescription}</p>
      )}

      <div className="flex flex-wrap gap-3 text-sm text-gray-600">
        <div className="flex items-center gap-1.5">
          <BedDouble className="w-3.5 h-3.5 shrink-0" />
          <span>{offering.totalBedSpacesAvailable} bed spaces</span>
        </div>
        {offering.closingDate && (
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>Closes {offering.closingDate}</span>
          </div>
        )}
      </div>

      {offering.unitPricePlaceholder != null && offering.unitPricePlaceholder > 0 && (
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-3 space-y-1.5 text-sm">
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Price per bed space</p>
          {(["full", "installment_4", "installment_12"] as PaymentPlan[]).map((plan) => (
            <div key={plan} className="flex justify-between">
              <span className="text-gray-600">{PLAN_LABELS[plan]}</span>
              <span className="font-medium text-gray-900">{formatCurrency(offering.pricing[plan].totalPerBed)}</span>
            </div>
          ))}
          {offering.isTrinityMember && (
            <p className="text-xs text-emerald-700 bg-emerald-50 rounded px-2 py-1">Trinity Group member — base price on all plans</p>
          )}
        </div>
      )}

      <Button
        className="mt-auto"
        onClick={() => onApply(offering)}
        data-testid={`apply-offering-${offering.id}`}
      >
        Express Interest
      </Button>
    </div>
  );
}

export default function InvestorOfferings() {
  const { data: offerings, isLoading } = useListInvestorOfferings();
  const { data: myApps, isLoading: appsLoading } = useListMyApplications();
  const [selectedOffering, setSelectedOffering] = useState<InvestorOffering | null>(null);

  return (
    <InvestorLayout>
      <div className="space-y-8">
        <div>
          <div className="flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-gray-700" />
            <h1 className="text-2xl font-semibold text-gray-900">Investment Marketplace</h1>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Browse available investment opportunities and submit your Expression of Interest.
          </p>
        </div>

        {isLoading ? (
          <div className="text-sm text-gray-500">Loading offerings...</div>
        ) : !offerings?.length ? (
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-10 text-center">
            <Briefcase className="w-8 h-8 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600 font-medium">No open offerings at this time</p>
            <p className="text-sm text-gray-400 mt-1">Check back later for new investment opportunities.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {offerings.map((o) => (
              <OfferingCard key={o.id} offering={o} onApply={setSelectedOffering} />
            ))}
          </div>
        )}

        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h2 className="text-sm font-medium text-gray-700 mb-4">My Applications</h2>
          {appsLoading ? (
            <p className="text-sm text-gray-400">Loading...</p>
          ) : (
            <ApplicationsTable apps={myApps ?? []} />
          )}
        </div>
      </div>

      {selectedOffering && (
        <EoiModal
          offering={selectedOffering}
          open={true}
          onClose={() => setSelectedOffering(null)}
        />
      )}
    </InvestorLayout>
  );
}
