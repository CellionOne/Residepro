/**
 * OfferingSimulator — Financial simulation modal for admin/finance roles.
 *
 * Accepts optional prefill data from an Offering record and reads
 * payment plan surcharge rates from /api/settings/payment-plans.
 * All computation is client-side; no new API endpoints.
 */

import { useState, useMemo, useEffect } from "react";
import { useGetPaymentPlanSettings, type Offering } from "@workspace/api-client-react";
import { simulate, exportSimulationCsv, type SimulationInputs } from "@/lib/simulation";
import { formatCurrency } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Download, Info, TrendingUp, DollarSign, Calendar, BarChart2 } from "lucide-react";

const currency = formatCurrency;

function pct(n: number) {
  return `${n.toFixed(1)}%`;
}

type SimForm = {
  totalBeds: number;
  trinityBeds: number;
  unitPrice: number;
  occupancyRate: number;
  annualRentPerBed: number;
  opCostPct: number;
  years: number;
  fullPct: number;
  inst4Pct: number;
  inst12Pct: number;
  surcharge4x: number;
  surcharge12x: number;
};

function numInput(
  label: string,
  value: number,
  onChange: (v: number) => void,
  opts?: { min?: number; max?: number; step?: number; suffix?: string; hint?: string }
) {
  return (
    <div>
      <Label className="text-xs font-medium text-gray-600">{label}</Label>
      <div className="flex items-center gap-1 mt-0.5">
        <Input
          type="number"
          className="h-8 text-sm"
          value={value}
          min={opts?.min}
          max={opts?.max}
          step={opts?.step ?? 1}
          onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        />
        {opts?.suffix && <span className="text-xs text-gray-500 whitespace-nowrap">{opts.suffix}</span>}
      </div>
      {opts?.hint && <p className="text-xs text-gray-400 mt-0.5">{opts.hint}</p>}
    </div>
  );
}

function KpiCard({ label, value, sub, icon: Icon, color }: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 flex flex-col gap-1">
      <div className="flex items-center gap-1.5 text-xs text-gray-500">
        <Icon className={`w-3.5 h-3.5 ${color}`} />
        <span>{label}</span>
      </div>
      <p className="text-lg font-semibold text-gray-900 leading-tight">{value}</p>
      {sub && <p className="text-xs text-gray-500">{sub}</p>}
    </div>
  );
}

type Props = {
  open: boolean;
  onClose: () => void;
  offering?: Offering | null;
};

export default function OfferingSimulator({ open, onClose, offering }: Props) {
  const { data: paymentPlans } = useGetPaymentPlanSettings();

  const defaultSurcharge4x = paymentPlans?.surcharge4x ?? 10;
  const defaultSurcharge12x = paymentPlans?.surcharge12x ?? 15;

  const buildForm = (off: Offering | null | undefined, s4: number, s12: number): SimForm => ({
    totalBeds: off?.totalBedSpacesAvailable ?? 100,
    trinityBeds: off?.trinityQuota ?? 0,
    unitPrice: off?.unitPricePlaceholder ?? 5_000_000,
    occupancyRate: 85,
    annualRentPerBed: 500_000,
    opCostPct: 20,
    years: 5,
    fullPct: 60,
    inst4Pct: 30,
    inst12Pct: 10,
    surcharge4x: s4,
    surcharge12x: s12,
  });

  const [form, setForm] = useState<SimForm>(() =>
    buildForm(offering, defaultSurcharge4x, defaultSurcharge12x)
  );

  useEffect(() => {
    if (open) {
      setForm(buildForm(offering, defaultSurcharge4x, defaultSurcharge12x));
    }
  }, [open, offering?.id]);

  useEffect(() => {
    if (paymentPlans && open) {
      setForm((f) => ({
        ...f,
        surcharge4x: paymentPlans.surcharge4x ?? f.surcharge4x,
        surcharge12x: paymentPlans.surcharge12x ?? f.surcharge12x,
      }));
    }
  }, [paymentPlans, open]);

  const set = <K extends keyof SimForm>(key: K, val: SimForm[K]) =>
    setForm((f) => ({ ...f, [key]: val }));

  const inputs: SimulationInputs = {
    offeringType: (offering?.offeringType as "lease" | "outright") ?? "outright",
    totalBeds: form.totalBeds,
    trinityBeds: Math.min(form.trinityBeds, form.totalBeds),
    unitPrice: form.unitPrice,
    occupancyRate: form.occupancyRate,
    annualRentPerBed: form.annualRentPerBed,
    opCostPct: form.opCostPct,
    years: form.years,
    planMix: { fullPct: form.fullPct, inst4Pct: form.inst4Pct, inst12Pct: form.inst12Pct },
    surcharge4x: form.surcharge4x,
    surcharge12x: form.surcharge12x,
  };

  const results = useMemo(() => simulate(inputs), [
    form.totalBeds, form.trinityBeds, form.unitPrice, form.occupancyRate,
    form.annualRentPerBed, form.opCostPct, form.years,
    form.fullPct, form.inst4Pct, form.inst12Pct,
    form.surcharge4x, form.surcharge12x,
    offering?.offeringType,
  ]);

  const offeringName = offering?.name ?? "Untitled Offering";
  const offeringType = offering?.offeringType ?? "outright";

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between flex-wrap gap-2 pr-8">
            <div>
              <DialogTitle className="text-lg">Financial Simulator — {offeringName}</DialogTitle>
              <p className="text-xs text-gray-500 mt-0.5">
                All figures are projections based on the inputs below. Adjust freely for what-if analysis.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={offeringType === "lease" ? "outline" : "secondary"}>
                {offeringType === "lease" ? "Lease" : "Outright Sale"}
              </Badge>
              <Button
                size="sm"
                variant="outline"
                onClick={() => exportSimulationCsv(inputs, results, offeringName)}
                data-testid="export-simulation-csv"
              >
                <Download className="w-3.5 h-3.5 mr-1.5" />
                Export CSV
              </Button>
            </div>
          </div>
          {offeringType === "lease" ? (
            <div className="flex items-start gap-2 rounded-md border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-700 mt-2">
              <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>
                <strong>Lease:</strong> Investors receive recurring annual income from rent collections. Capital raise funds the build; annual rent yield is the ongoing return.
              </span>
            </div>
          ) : (
            <div className="flex items-start gap-2 rounded-md border border-amber-100 bg-amber-50 px-3 py-2 text-xs text-amber-700 mt-2">
              <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>
                <strong>Outright Sale:</strong> Investors acquire permanent ownership of bed spaces. Revenue sharing is based on occupancy. ROI is measured over the selected period.
              </span>
            </div>
          )}
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-2">
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Offering Parameters</p>
              {numInput("Total Beds", form.totalBeds, (v) => set("totalBeds", v), { min: 1 })}
              {numInput("Trinity Group Beds", form.trinityBeds, (v) => set("trinityBeds", v), {
                min: 0, max: form.totalBeds,
                hint: "Trinity members pay no surcharge",
              })}
              {numInput("Unit Price (₦)", form.unitPrice, (v) => set("unitPrice", v), {
                min: 0, step: 100000, suffix: "NGN",
              })}
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Revenue Assumptions</p>
              {numInput("Annual Rent per Bed (₦)", form.annualRentPerBed, (v) => set("annualRentPerBed", v), {
                min: 0, step: 10000, suffix: "NGN/yr",
              })}
              {numInput("Occupancy Rate (%)", form.occupancyRate, (v) => set("occupancyRate", v), {
                min: 0, max: 100, step: 1, suffix: "%",
              })}
              {numInput("Operating Cost (%)", form.opCostPct, (v) => set("opCostPct", v), {
                min: 0, max: 100, step: 1, suffix: "% of gross",
              })}
              {numInput("Years to Project", form.years, (v) => set("years", Math.max(1, Math.min(5, v))), {
                min: 1, max: 5, hint: "1–5 years",
              })}
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Payment Plan Mix</p>
              {numInput("Full Payment (%)", form.fullPct, (v) => set("fullPct", v), { min: 0, max: 100, suffix: "%" })}
              {numInput("4 Installments (%)", form.inst4Pct, (v) => set("inst4Pct", v), { min: 0, max: 100, suffix: "%" })}
              {numInput("12 Installments (%)", form.inst12Pct, (v) => set("inst12Pct", v), { min: 0, max: 100, suffix: "%" })}
              <p className="text-xs text-gray-400">Mix total: {(form.fullPct + form.inst4Pct + form.inst12Pct).toFixed(0)}% (auto-normalised)</p>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Surcharge Rates (editable)</p>
              {numInput("4-Installment Surcharge (%)", form.surcharge4x, (v) => set("surcharge4x", v), { min: 0, max: 100, step: 0.5, suffix: "%" })}
              {numInput("12-Installment Surcharge (%)", form.surcharge12x, (v) => set("surcharge12x", v), { min: 0, max: 100, step: 0.5, suffix: "%" })}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <KpiCard
                label="Total Capital Raise"
                value={currency(results.totalCapitalRaise)}
                sub={`Avg ${currency(results.avgPricePerBed)}/bed`}
                icon={DollarSign}
                color="text-green-600"
              />
              <KpiCard
                label="Annual Gross Revenue"
                value={currency(results.annualGrossRevenue)}
                sub={`${pct(form.occupancyRate)} occupancy`}
                icon={TrendingUp}
                color="text-blue-600"
              />
              <KpiCard
                label="Annual Net Revenue"
                value={currency(results.annualNetRevenue)}
                sub={`After ${pct(form.opCostPct)} op. cost`}
                icon={BarChart2}
                color="text-violet-600"
              />
              <KpiCard
                label="Payback Period"
                value={results.paybackYears != null ? `${results.paybackYears.toFixed(1)} yrs` : "N/A"}
                sub="Capital / Annual Net"
                icon={Calendar}
                color="text-orange-500"
              />
              <KpiCard
                label={`ROI over ${form.years} yr${form.years !== 1 ? "s" : ""}`}
                value={`${results.roi.toFixed(1)}%`}
                sub={`Total net: ${currency(results.annualNetRevenue * form.years)}`}
                icon={TrendingUp}
                color="text-teal-600"
              />
              <KpiCard
                label="Operating Cost (annual)"
                value={currency(results.annualOpCost)}
                sub={`${pct(form.opCostPct)} of gross`}
                icon={DollarSign}
                color="text-red-500"
              />
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-3">Capital Breakdown by Payment Plan</p>
              <div className="grid grid-cols-3 gap-2 text-center text-sm">
                <div className="bg-white border rounded-lg p-2">
                  <p className="text-xs text-gray-500">Full Payment</p>
                  <p className="font-semibold text-gray-900">{currency(results.capitalByPlan.full)}</p>
                </div>
                <div className="bg-white border rounded-lg p-2">
                  <p className="text-xs text-gray-500">4 Installments</p>
                  <p className="font-semibold text-gray-900">{currency(results.capitalByPlan.inst4)}</p>
                </div>
                <div className="bg-white border rounded-lg p-2">
                  <p className="text-xs text-gray-500">12 Installments</p>
                  <p className="font-semibold text-gray-900">{currency(results.capitalByPlan.inst12)}</p>
                </div>
              </div>
            </div>

            {form.trinityBeds > 0 && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-2" data-testid="trinity-vs-public-breakdown">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-3">Investor Type Breakdown</p>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="bg-white border rounded-lg p-3 space-y-1">
                    <p className="text-xs text-gray-500 font-medium">Trinity Group</p>
                    <p className="font-semibold text-gray-900">{Math.min(form.trinityBeds, form.totalBeds)} beds</p>
                    <p className="text-xs text-gray-600">{currency(form.unitPrice * Math.min(form.trinityBeds, form.totalBeds))} capital</p>
                    <p className="text-xs text-green-700">No surcharge on any plan</p>
                  </div>
                  <div className="bg-white border rounded-lg p-3 space-y-1">
                    <p className="text-xs text-gray-500 font-medium">Public Investors</p>
                    <p className="font-semibold text-gray-900">{Math.max(0, form.totalBeds - Math.min(form.trinityBeds, form.totalBeds))} beds</p>
                    <p className="text-xs text-gray-600">{currency(results.totalCapitalRaise - form.unitPrice * Math.min(form.trinityBeds, form.totalBeds))} capital</p>
                    <p className="text-xs text-amber-700">Surcharges apply on installment plans</p>
                  </div>
                </div>
              </div>
            )}

            <Separator />

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-3">Year-by-Year Cash Flow</p>
              <div className="overflow-auto max-h-56">
                <table className="w-full text-xs" data-testid="cashflow-table">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-1.5 pr-3 font-medium text-gray-600">Year</th>
                      <th className="text-right py-1.5 pr-3 font-medium text-gray-600">Gross Revenue</th>
                      <th className="text-right py-1.5 pr-3 font-medium text-gray-600">Op. Cost</th>
                      <th className="text-right py-1.5 pr-3 font-medium text-gray-600">Net Revenue</th>
                      <th className="text-right py-1.5 font-medium text-gray-600">Cumulative Net</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.cashFlow.map((row) => (
                      <tr key={row.year} className={`border-b border-gray-100 ${row.cumulativeNet >= results.totalCapitalRaise ? "bg-green-50" : ""}`}>
                        <td className="py-1.5 pr-3 text-gray-700 font-medium">Yr {row.year}</td>
                        <td className="py-1.5 pr-3 text-right text-gray-700">{currency(row.grossRevenue)}</td>
                        <td className="py-1.5 pr-3 text-right text-red-600">{currency(row.opCost)}</td>
                        <td className="py-1.5 pr-3 text-right text-gray-900">{currency(row.netRevenue)}</td>
                        <td className={`py-1.5 text-right font-medium ${row.cumulativeNet >= results.totalCapitalRaise ? "text-green-700" : "text-gray-900"}`}>
                          {currency(row.cumulativeNet)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {results.paybackYears != null && results.paybackYears <= form.years && (
                <p className="text-xs text-green-700 mt-2 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  Payback reached in year {Math.ceil(results.paybackYears)} (rows highlighted in green)
                </p>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
