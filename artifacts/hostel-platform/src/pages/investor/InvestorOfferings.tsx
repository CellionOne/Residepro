import { useState } from "react";
import InvestorLayout from "@/components/layout/InvestorLayout";
import {
  useListInvestorOfferings,
  useListMyApplications,
  useApplyForOffering,
  useInitiatePayment,
  useListMyPayments,
  getListMyApplicationsQueryKey,
  getListMyPaymentsQueryKey,
  type InvestorOffering,
  type OfferingApplication,
  type InvestorPayment,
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
import {
  MapPin,
  BedDouble,
  Calendar,
  Briefcase,
  Clock,
  CheckCircle2,
  XCircle,
  CreditCard,
  Receipt,
} from "lucide-react";

type PaymentPlan = "full" | "installment_4" | "installment_12";

const PLAN_LABELS: Record<PaymentPlan, string> = {
  full: "Full Payment (no surcharge)",
  installment_4: "4 Installments",
  installment_12: "12 Installments",
};

function totalInstallments(plan: string): number {
  if (plan === "installment_4") return 4;
  if (plan === "installment_12") return 12;
  return 1;
}

function statusColors(status: string) {
  const map: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    approved: "bg-green-100 text-green-800",
    paid: "bg-blue-100 text-blue-800",
    rejected: "bg-red-100 text-red-800",
    success: "bg-blue-100 text-blue-800",
    failed: "bg-red-100 text-red-800",
  };
  return map[status] ?? "bg-gray-100 text-gray-700";
}

function StatusIcon({ status }: { status: string }) {
  if (status === "pending") return <Clock className="w-3.5 h-3.5" />;
  if (status === "approved" || status === "paid" || status === "success")
    return <CheckCircle2 className="w-3.5 h-3.5" />;
  if (status === "rejected" || status === "failed")
    return <XCircle className="w-3.5 h-3.5" />;
  return null;
}

// ─── Pay Now Button ────────────────────────────────────────────────────────────

function PayNowButton({ app }: { app: OfferingApplication }) {
  const qc = useQueryClient();
  const initiate = useInitiatePayment();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (app.status !== "approved") return null;

  const handlePay = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await initiate.mutateAsync({
        data: { offeringApplicationId: app.id },
      });
      qc.invalidateQueries({ queryKey: getListMyPaymentsQueryKey() });
      // Redirect to Paystack authorization URL
      window.location.href = result.authorizationUrl;
    } catch (e: unknown) {
      setError((e as Error)?.message ?? "Payment initiation failed");
      setLoading(false);
    }
  };

  const numInstallments = totalInstallments(app.paymentPlan);

  return (
    <div className="flex flex-col gap-1">
      <Button
        size="sm"
        className="gap-1.5"
        onClick={handlePay}
        disabled={loading}
        data-testid={`pay-now-${app.id}`}
      >
        <CreditCard className="w-3.5 h-3.5" />
        {loading
          ? "Redirecting..."
          : numInstallments > 1
            ? `Pay Installment`
            : "Pay Now"}
      </Button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

// ─── My Applications Table ────────────────────────────────────────────────────

function ApplicationsTable({ apps }: { apps: OfferingApplication[] }) {
  if (!apps.length)
    return <p className="text-sm text-gray-400">No applications yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100">
            <th className="text-left py-2 pr-4 font-medium text-gray-600">
              Offering
            </th>
            <th className="text-left py-2 pr-4 font-medium text-gray-600">
              Plan
            </th>
            <th className="text-right py-2 pr-4 font-medium text-gray-600">
              Beds
            </th>
            <th className="text-right py-2 pr-4 font-medium text-gray-600">
              Total Amount
            </th>
            <th className="text-left py-2 pr-4 font-medium text-gray-600">
              Status
            </th>
            <th className="text-right py-2 font-medium text-gray-600">
              Action
            </th>
          </tr>
        </thead>
        <tbody>
          {apps.map((app) => (
            <tr
              key={app.id}
              className="border-b border-gray-50 hover:bg-gray-50"
            >
              <td className="py-2 pr-4 text-gray-900">
                {app.offeringName ?? `Offering #${app.offeringId}`}
              </td>
              <td className="py-2 pr-4 text-gray-600">
                {PLAN_LABELS[app.paymentPlan as PaymentPlan] ?? app.paymentPlan}
              </td>
              <td className="py-2 pr-4 text-right text-gray-700">
                {app.bedsRequested}
              </td>
              <td className="py-2 pr-4 text-right text-gray-900 font-medium">
                {formatCurrency(app.totalAmount)}
              </td>
              <td className="py-2 pr-4">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full font-medium ${statusColors(app.status)}`}
                >
                  <StatusIcon status={app.status} />
                  {app.status}
                </span>
              </td>
              <td className="py-2 text-right">
                <PayNowButton app={app} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── My Payments Table ────────────────────────────────────────────────────────

function PaymentsTable({ payments }: { payments: InvestorPayment[] }) {
  if (!payments.length)
    return (
      <p className="text-sm text-gray-400">No payment records yet.</p>
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100">
            <th className="text-left py-2 pr-4 font-medium text-gray-600">
              Offering
            </th>
            <th className="text-left py-2 pr-4 font-medium text-gray-600">
              Reference
            </th>
            <th className="text-left py-2 pr-4 font-medium text-gray-600">
              Installment
            </th>
            <th className="text-right py-2 pr-4 font-medium text-gray-600">
              Amount
            </th>
            <th className="text-left py-2 pr-4 font-medium text-gray-600">
              Status
            </th>
            <th className="text-left py-2 font-medium text-gray-600">
              Paid At
            </th>
          </tr>
        </thead>
        <tbody>
          {payments.map((p) => {
            const numInstallments = totalInstallments(p.paymentPlan ?? "full");
            return (
              <tr
                key={p.id}
                className="border-b border-gray-50 hover:bg-gray-50"
              >
                <td className="py-2 pr-4 text-gray-900">
                  {p.offeringName ?? `Application #${p.offeringApplicationId}`}
                </td>
                <td className="py-2 pr-4 text-gray-500 font-mono text-xs">
                  {p.paystackReference}
                </td>
                <td className="py-2 pr-4 text-gray-600">
                  {p.installmentNumber} / {numInstallments}
                </td>
                <td className="py-2 pr-4 text-right text-gray-900 font-medium">
                  {formatCurrency(p.amount)}
                </td>
                <td className="py-2 pr-4">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full font-medium ${statusColors(p.status)}`}
                  >
                    <StatusIcon status={p.status} />
                    {p.status}
                  </span>
                </td>
                <td className="py-2 text-gray-500 text-xs">
                  {p.paidAt
                    ? new Date(p.paidAt).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ─── EOI Modal ────────────────────────────────────────────────────────────────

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
  const surchargeLabel = offering.isTrinityMember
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
          <DialogTitle>
            {success ? "Application Submitted" : `Apply — ${offering.name}`}
          </DialogTitle>
        </DialogHeader>

        {success ? (
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-lg p-4">
              <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
              <div>
                <p className="font-medium text-green-900">
                  Expression of Interest Received
                </p>
                <p className="text-sm text-green-700 mt-0.5">
                  Your EOI for <strong>{offering.name}</strong> has been
                  submitted successfully. The investment team will review and
                  contact you.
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
                onValueChange={(v) =>
                  setForm({ ...form, paymentPlan: v as PaymentPlan })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(
                    ["full", "installment_4", "installment_12"] as PaymentPlan[]
                  ).map((plan) => (
                    <SelectItem key={plan} value={plan}>
                      {PLAN_LABELS[plan]} —{" "}
                      {formatCurrency(offering.pricing[plan].totalPerBed)}/bed
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {surchargeLabel && (
                <p className="text-xs text-muted-foreground mt-1">
                  {surchargeLabel}
                </p>
              )}
            </div>

            <div>
              <Label>Number of Bed Spaces</Label>
              <Input
                type="number"
                min={1}
                max={offering.totalBedSpacesAvailable}
                value={form.bedsRequested}
                onChange={(e) =>
                  setForm({
                    ...form,
                    bedsRequested: parseInt(e.target.value) || 1,
                  })
                }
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
                onChange={(e) =>
                  setForm({ ...form, notes: e.target.value })
                }
              />
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded p-2">
                {error}
              </p>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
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

// ─── Offering Card ────────────────────────────────────────────────────────────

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
          <h3 className="font-semibold text-gray-900 leading-snug">
            {offering.name}
          </h3>
          {offering.residenceName && (
            <div className="flex items-center gap-1.5 text-sm text-gray-500 mt-1">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>
                {offering.residenceName}
                {offering.residenceCampus
                  ? ` — ${offering.residenceCampus}`
                  : ""}
              </span>
            </div>
          )}
        </div>
        <Badge variant="outline" className="shrink-0">
          {offering.offeringType === "lease" ? "Lease" : "Outright Sale"}
        </Badge>
      </div>

      {offering.residenceDescription && (
        <p className="text-sm text-gray-600 line-clamp-2">
          {offering.residenceDescription}
        </p>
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

      {offering.unitPricePlaceholder != null &&
        offering.unitPricePlaceholder > 0 && (
          <div className="bg-gray-50 border border-gray-100 rounded-lg p-3 space-y-1.5 text-sm">
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">
              Price per bed space
            </p>
            {(["full", "installment_4", "installment_12"] as PaymentPlan[]).map(
              (plan) => (
                <div key={plan} className="flex justify-between">
                  <span className="text-gray-600">{PLAN_LABELS[plan]}</span>
                  <span className="font-medium text-gray-900">
                    {formatCurrency(offering.pricing[plan].totalPerBed)}
                  </span>
                </div>
              )
            )}
            {offering.isTrinityMember && (
              <p className="text-xs text-emerald-700 bg-emerald-50 rounded px-2 py-1">
                Trinity Group member — base price on all plans
              </p>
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

// ─── Main Page ────────────────────────────────────────────────────────────────

type Tab = "marketplace" | "applications" | "payments";

export default function InvestorOfferings() {
  const { data: offerings, isLoading } = useListInvestorOfferings();
  const { data: myApps, isLoading: appsLoading } = useListMyApplications();
  const { data: myPayments, isLoading: paymentsLoading } = useListMyPayments();
  const [selectedOffering, setSelectedOffering] =
    useState<InvestorOffering | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("marketplace");

  const pendingPayments = (myApps ?? []).filter((a) => a.status === "approved").length;

  return (
    <InvestorLayout>
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Briefcase className="w-6 h-6 text-gray-700" />
              <h1 className="text-2xl font-semibold text-gray-900">
                Investment Marketplace
              </h1>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              Browse available investment opportunities and manage your payments.
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-gray-200">
          {(
            [
              { id: "marketplace", label: "Marketplace", icon: Briefcase },
              {
                id: "applications",
                label: "My Applications",
                icon: Receipt,
                badge: pendingPayments || undefined,
              },
              { id: "payments", label: "My Payments", icon: CreditCard },
            ] as const
          ).map(({ id, label, icon: Icon, badge }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as Tab)}
              className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === id
                  ? "border-gray-900 text-gray-900"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
              {badge != null && badge > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-xs bg-amber-100 text-amber-800 rounded-full font-semibold">
                  {badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Marketplace Tab */}
        {activeTab === "marketplace" && (
          <>
            {isLoading ? (
              <div className="text-sm text-gray-500">Loading offerings...</div>
            ) : !offerings?.length ? (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-10 text-center">
                <Briefcase className="w-8 h-8 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-600 font-medium">
                  No open offerings at this time
                </p>
                <p className="text-sm text-gray-400 mt-1">
                  Check back later for new investment opportunities.
                </p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {offerings.map((o) => (
                  <OfferingCard
                    key={o.id}
                    offering={o}
                    onApply={setSelectedOffering}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* Applications Tab */}
        {activeTab === "applications" && (
          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-medium text-gray-700">
                My EOI Applications
              </h2>
              {pendingPayments > 0 && (
                <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2.5 py-1 font-medium">
                  {pendingPayments} application{pendingPayments > 1 ? "s" : ""} ready to pay
                </span>
              )}
            </div>
            {appsLoading ? (
              <p className="text-sm text-gray-400">Loading...</p>
            ) : (
              <ApplicationsTable apps={myApps ?? []} />
            )}
          </div>
        )}

        {/* Payments Tab */}
        {activeTab === "payments" && (
          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <CreditCard className="w-4 h-4 text-gray-600" />
              <h2 className="text-sm font-medium text-gray-700">
                My Payment History
              </h2>
            </div>
            {paymentsLoading ? (
              <p className="text-sm text-gray-400">Loading...</p>
            ) : (
              <PaymentsTable payments={myPayments ?? []} />
            )}
          </div>
        )}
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
