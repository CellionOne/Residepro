/**
 * Financial Simulation Engine
 *
 * Pure client-side calculation module for offering return projections.
 * No API calls — all math happens here.
 */

export type PaymentPlanMix = {
  fullPct: number;
  inst4Pct: number;
  inst12Pct: number;
};

export type SimulationInputs = {
  offeringType: "outright" | "lease";
  totalBeds: number;
  trinityBeds: number;
  unitPrice: number;
  occupancyRate: number;
  annualRentPerBed: number;
  opCostPct: number;
  years: number;
  planMix: PaymentPlanMix;
  surcharge4x: number;
  surcharge12x: number;
};

export type CashFlowYear = {
  year: number;
  grossRevenue: number;
  opCost: number;
  netRevenue: number;
  cumulativeNet: number;
};

export type SimulationResults = {
  totalCapitalRaise: number;
  avgPricePerBed: number;
  annualGrossRevenue: number;
  annualOpCost: number;
  annualNetRevenue: number;
  paybackYears: number | null;
  roi: number;
  cashFlow: CashFlowYear[];

  capitalByPlan: {
    full: number;
    inst4: number;
    inst12: number;
  };
};

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export function simulate(inputs: SimulationInputs): SimulationResults {
  const {
    totalBeds,
    trinityBeds,
    unitPrice,
    occupancyRate,
    annualRentPerBed,
    opCostPct,
    years,
    planMix,
    surcharge4x,
    surcharge12x,
  } = inputs;

  const publicBeds = Math.max(0, totalBeds - clamp(trinityBeds, 0, totalBeds));

  const totalPlanPct = planMix.fullPct + planMix.inst4Pct + planMix.inst12Pct;
  const normFull = totalPlanPct > 0 ? planMix.fullPct / totalPlanPct : 1;
  const normInst4 = totalPlanPct > 0 ? planMix.inst4Pct / totalPlanPct : 0;
  const normInst12 = totalPlanPct > 0 ? planMix.inst12Pct / totalPlanPct : 0;

  const s4 = surcharge4x / 100;
  const s12 = surcharge12x / 100;

  const effectivePricePublicFull = unitPrice;
  const effectivePricePublicInst4 = unitPrice * (1 + s4);
  const effectivePricePublicInst12 = unitPrice * (1 + s12);
  const effectivePriceTrinity = unitPrice;

  const capitalPublic =
    publicBeds * (normFull * effectivePricePublicFull + normInst4 * effectivePricePublicInst4 + normInst12 * effectivePricePublicInst12);

  const capitalTrinity = trinityBeds * effectivePriceTrinity;

  const totalCapitalRaise = capitalPublic + capitalTrinity;
  const avgPricePerBed = totalBeds > 0 ? totalCapitalRaise / totalBeds : 0;

  const occupiedBeds = totalBeds * clamp(occupancyRate / 100, 0, 1);
  const annualGrossRevenue = occupiedBeds * annualRentPerBed;
  const annualOpCost = annualGrossRevenue * clamp(opCostPct / 100, 0, 1);
  const annualNetRevenue = annualGrossRevenue - annualOpCost;

  const paybackYears = annualNetRevenue > 0 ? totalCapitalRaise / annualNetRevenue : null;
  const roi = totalCapitalRaise > 0 && years > 0
    ? ((annualNetRevenue * years) / totalCapitalRaise) * 100
    : 0;

  const cashFlow: CashFlowYear[] = [];
  let cumulative = 0;
  for (let y = 1; y <= Math.max(1, Math.min(years, 20)); y++) {
    cumulative += annualNetRevenue;
    cashFlow.push({
      year: y,
      grossRevenue: annualGrossRevenue,
      opCost: annualOpCost,
      netRevenue: annualNetRevenue,
      cumulativeNet: cumulative,
    });
  }

  return {
    totalCapitalRaise,
    avgPricePerBed,
    annualGrossRevenue,
    annualOpCost,
    annualNetRevenue,
    paybackYears,
    roi,
    cashFlow,
    capitalByPlan: {
      full: publicBeds * normFull * effectivePricePublicFull + trinityBeds * effectivePriceTrinity,
      inst4: publicBeds * normInst4 * effectivePricePublicInst4,
      inst12: publicBeds * normInst12 * effectivePricePublicInst12,
    },
  };
}

export function exportSimulationCsv(
  inputs: SimulationInputs,
  results: SimulationResults,
  offeringName: string,
): void {
  const fmtNum = (n: number) => n.toFixed(2);

  const summaryRows = [
    ["Offering Name", offeringName],
    ["Offering Type", inputs.offeringType === "lease" ? "Lease" : "Outright Sale"],
    ["Total Beds", String(inputs.totalBeds)],
    ["Trinity Group Beds", String(inputs.trinityBeds)],
    ["Unit Price (NGN)", fmtNum(inputs.unitPrice)],
    ["Occupancy Rate (%)", fmtNum(inputs.occupancyRate)],
    ["Annual Rent per Bed (NGN)", fmtNum(inputs.annualRentPerBed)],
    ["Operating Cost (%)", fmtNum(inputs.opCostPct)],
    ["Years", String(inputs.years)],
    ["Plan Mix — Full (%)", fmtNum(inputs.planMix.fullPct)],
    ["Plan Mix — 4 Installments (%)", fmtNum(inputs.planMix.inst4Pct)],
    ["Plan Mix — 12 Installments (%)", fmtNum(inputs.planMix.inst12Pct)],
    [],
    ["--- RESULTS ---"],
    ["Total Capital Raise (NGN)", fmtNum(results.totalCapitalRaise)],
    ["Avg Price per Bed (NGN)", fmtNum(results.avgPricePerBed)],
    ["Annual Gross Revenue (NGN)", fmtNum(results.annualGrossRevenue)],
    ["Annual Operating Cost (NGN)", fmtNum(results.annualOpCost)],
    ["Annual Net Revenue (NGN)", fmtNum(results.annualNetRevenue)],
    ["Payback Period (years)", results.paybackYears != null ? fmtNum(results.paybackYears) : "N/A"],
    ["Investor ROI (%)", fmtNum(results.roi)],
    [],
    ["--- CASH FLOW ---"],
    ["Year", "Gross Revenue (NGN)", "Operating Cost (NGN)", "Net Revenue (NGN)", "Cumulative Net (NGN)"],
    ...results.cashFlow.map((r) => [
      String(r.year),
      fmtNum(r.grossRevenue),
      fmtNum(r.opCost),
      fmtNum(r.netRevenue),
      fmtNum(r.cumulativeNet),
    ]),
  ];

  const csvContent = summaryRows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `simulation_${offeringName.replace(/\s+/g, "_")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
