import { useState, useMemo } from "react";
import { useParams, Link } from "wouter";
import { useGetMarketplaceOffering } from "@workspace/api-client-react";
import InvestorLayout from "@/components/layout/InvestorLayout";
import { formatCurrency } from "@/lib/utils";
import {
  Building2, Calendar, Users, BadgeCheck, MapPin, ChevronLeft,
  TrendingUp, Calculator, Info
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

function OfferingTypeBadge({ type }: { type: string }) {
  if (type === "outright") {
    return <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">Outright Purchase</Badge>;
  }
  return <Badge className="bg-sky-100 text-sky-800 hover:bg-sky-100">Lease</Badge>;
}

function InfoTip({ text }: { text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Info className="w-3.5 h-3.5 text-muted-foreground cursor-help inline-block ml-1" />
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-xs text-xs">
        {text}
      </TooltipContent>
    </Tooltip>
  );
}

// Financial simulation logic
function simulate(params: {
  bedSpaces: number;
  bedsPerRoom: number;
  pricePerBed: number;
  occupancyRate: number;  // 0–1
  rentPerBedPerYear: number;
  opexRatio: number;      // 0–1 (e.g. 0.25 = 25% of gross rent)
  offeringType: string;
  leasePeriodYears: number;
}) {
  const {
    bedSpaces, bedsPerRoom, pricePerBed, occupancyRate,
    rentPerBedPerYear, opexRatio, offeringType, leasePeriodYears
  } = params;

  const totalInvestment = bedSpaces * pricePerBed;
  const rooms = bedSpaces / bedsPerRoom;
  const annualGrossRent = bedSpaces * rentPerBedPerYear * occupancyRate;
  const annualOpex = annualGrossRent * opexRatio;
  const annualNetRent = annualGrossRent - annualOpex;

  // ROI = Net Rent / Investment × 100
  const annualROI = totalInvestment > 0 ? (annualNetRent / totalInvestment) * 100 : 0;

  // Payback period (outright)
  const paybackYears = annualNetRent > 0 ? totalInvestment / annualNetRent : null;

  // 5-year projection
  const projectionYears = offeringType === "lease" ? leasePeriodYears : 5;
  const totalNetReturn = annualNetRent * projectionYears;
  const totalROI = totalInvestment > 0 ? (totalNetReturn / totalInvestment) * 100 : 0;

  return {
    totalInvestment,
    rooms,
    annualGrossRent,
    annualOpex,
    annualNetRent,
    annualROI,
    paybackYears,
    projectionYears,
    totalNetReturn,
    totalROI,
  };
}

function SimulationResult({ label, value, sub, highlight = false }: {
  label: React.ReactNode;
  value: string;
  sub?: string;
  highlight?: boolean;
}) {
  return (
    <div className={`rounded-lg px-4 py-3 ${highlight ? "bg-primary/10 border border-primary/20" : "bg-muted/50"}`}>
      <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
      <p className={`font-semibold ${highlight ? "text-primary text-lg" : "text-foreground"}`}>{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
    </div>
  );
}

export default function InvestorOfferingDetail() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id ?? "0", 10);

  const { data: offering, isLoading, error } = useGetMarketplaceOffering(id);

  // Simulation state
  const maxBeds = offering?.publicQuota ?? 60;
  const bedsPerRoom = offering?.bedsPerRoomRef ?? 6;
  const pricePerBed = offering?.unitPricePlaceholder ?? 15000;

  const [bedSpaces, setBedSpaces] = useState<number>(bedsPerRoom); // 1 room default
  const [occupancyRate, setOccupancyRate] = useState<number>(85);   // %
  const [rentPerBed, setRentPerBed] = useState<number>(80000);      // annual NGN per bed
  const [opexRatio, setOpexRatio] = useState<number>(25);           // %
  const [leasePeriodYears, setLeasePeriodYears] = useState<number>(3);

  const result = useMemo(() => simulate({
    bedSpaces,
    bedsPerRoom,
    pricePerBed,
    occupancyRate: occupancyRate / 100,
    rentPerBedPerYear: rentPerBed,
    opexRatio: opexRatio / 100,
    offeringType: offering?.offeringType ?? "outright",
    leasePeriodYears,
  }), [bedSpaces, bedsPerRoom, pricePerBed, occupancyRate, rentPerBed, opexRatio, offering, leasePeriodYears]);

  if (isLoading) {
    return (
      <InvestorLayout>
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="h-8 w-48 bg-muted animate-pulse rounded" />
          <div className="h-64 bg-muted animate-pulse rounded-lg" />
        </div>
      </InvestorLayout>
    );
  }

  if (error || !offering) {
    return (
      <InvestorLayout>
        <div className="max-w-4xl mx-auto">
          <Link href="/investor/marketplace">
            <Button variant="ghost" size="sm" className="mb-4">
              <ChevronLeft className="w-4 h-4 mr-1" /> Back to Marketplace
            </Button>
          </Link>
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center text-destructive">
            {error instanceof Error && (error as { status?: number }).status === 404
              ? "This offering is no longer available."
              : "Unable to load offering details. Please try again."}
          </div>
        </div>
      </InvestorLayout>
    );
  }

  const isOutright = offering.offeringType === "outright";

  return (
    <InvestorLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <Link href="/investor/marketplace">
            <Button variant="ghost" size="sm" className="mb-2 -ml-2">
              <ChevronLeft className="w-4 h-4 mr-1" /> Back to Marketplace
            </Button>
          </Link>

          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <OfferingTypeBadge type={offering.offeringType} />
                {offering.residenceGenderDesignation && (
                  <span className="text-xs text-muted-foreground capitalize">
                    {offering.residenceGenderDesignation} Residence
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-bold">{offering.name}</h1>
              <p className="text-muted-foreground flex items-center gap-1 mt-1">
                <Building2 className="w-4 h-4" />
                {offering.residenceName}
                {offering.residenceCampus && ` · ${offering.residenceCampus}`}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left: Offering Info */}
          <div className="lg:col-span-1 space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Offering Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Price per Bed Space</span>
                  <span className="font-semibold">{pricePerBed ? formatCurrency(pricePerBed) : "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Min. (1 room)</span>
                  <span className="font-semibold">{pricePerBed ? formatCurrency(pricePerBed * bedsPerRoom) : "—"}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Public Quota</span>
                  <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {offering.publicQuota} beds</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Beds per Room</span>
                  <span className="flex items-center gap-1"><BadgeCheck className="w-3 h-3" /> {bedsPerRoom}</span>
                </div>
                {offering.openingDate && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Opens</span>
                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {offering.openingDate}</span>
                  </div>
                )}
                {offering.closingDate && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Closes</span>
                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {offering.closingDate}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {(offering.residenceDescription || offering.residenceAmenities || offering.residenceAddress) && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Residence Info</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {offering.residenceAddress && (
                    <p className="text-muted-foreground flex items-start gap-1">
                      <MapPin className="w-3 h-3 mt-0.5 shrink-0" />
                      {offering.residenceAddress}
                    </p>
                  )}
                  {offering.residenceDescription && (
                    <p className="text-muted-foreground">{offering.residenceDescription}</p>
                  )}
                  {offering.residenceAmenities && (
                    <div>
                      <p className="text-xs font-medium text-foreground mb-1">Amenities</p>
                      <p className="text-muted-foreground">{offering.residenceAmenities}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {offering.notes && (
              <Card className="border-amber-200 bg-amber-50/50">
                <CardContent className="pt-4 text-sm text-amber-800">
                  <p className="font-medium mb-1">Note from Manager</p>
                  <p>{offering.notes}</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right: Financial Simulation */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="w-4 h-4" />
                  Financial Return Simulator
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Adjust the parameters below to estimate your potential returns. All figures are indicative only.
                </p>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* Parameters */}
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-sm font-medium">
                        Bed Spaces
                        <InfoTip text="Number of bed spaces you intend to purchase. Must be a multiple of beds per room." />
                      </label>
                      <span className="text-sm font-semibold tabular-nums">
                        {bedSpaces} beds ({(bedSpaces / bedsPerRoom).toFixed(1)} rooms)
                      </span>
                    </div>
                    <Slider
                      min={bedsPerRoom}
                      max={Math.min(maxBeds, 120)}
                      step={bedsPerRoom}
                      value={[bedSpaces]}
                      onValueChange={([v]: number[]) => setBedSpaces(v)}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      <span>{bedsPerRoom} beds (1 room)</span>
                      <span>{Math.min(maxBeds, 120)} beds</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-sm font-medium">
                        Target Occupancy Rate
                        <InfoTip text="Expected percentage of bed spaces occupied during the year." />
                      </label>
                      <span className="text-sm font-semibold tabular-nums">{occupancyRate}%</span>
                    </div>
                    <Slider
                      min={50}
                      max={100}
                      step={5}
                      value={[occupancyRate]}
                      onValueChange={([v]: number[]) => setOccupancyRate(v)}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      <span>50%</span>
                      <span>100%</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-sm font-medium">
                        Rent per Bed Space (annual)
                        <InfoTip text="Expected annual rent collected per occupied bed space." />
                      </label>
                      <span className="text-sm font-semibold tabular-nums">{formatCurrency(rentPerBed)}</span>
                    </div>
                    <Slider
                      min={40000}
                      max={200000}
                      step={10000}
                      value={[rentPerBed]}
                      onValueChange={([v]: number[]) => setRentPerBed(v)}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      <span>{formatCurrency(40000)}</span>
                      <span>{formatCurrency(200000)}</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-sm font-medium">
                        Operating Expenses (% of gross rent)
                        <InfoTip text="Management fees, maintenance, insurance and other operating costs as a percentage of gross rental income." />
                      </label>
                      <span className="text-sm font-semibold tabular-nums">{opexRatio}%</span>
                    </div>
                    <Slider
                      min={10}
                      max={50}
                      step={5}
                      value={[opexRatio]}
                      onValueChange={([v]: number[]) => setOpexRatio(v)}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      <span>10%</span>
                      <span>50%</span>
                    </div>
                  </div>

                  {!isOutright && (
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="text-sm font-medium">
                          Lease Period (years)
                          <InfoTip text="Number of years for the lease arrangement." />
                        </label>
                        <span className="text-sm font-semibold tabular-nums">{leasePeriodYears} yrs</span>
                      </div>
                      <Slider
                        min={1}
                        max={10}
                        step={1}
                        value={[leasePeriodYears]}
                        onValueChange={([v]: number[]) => setLeasePeriodYears(v)}
                      />
                      <div className="flex justify-between text-xs text-muted-foreground mt-1">
                        <span>1 yr</span>
                        <span>10 yrs</span>
                      </div>
                    </div>
                  )}
                </div>

                <Separator />

                {/* Results */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <TrendingUp className="w-4 h-4 text-primary" />
                    <h3 className="text-sm font-semibold">Projected Returns</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <SimulationResult
                      label="Total Investment"
                      value={formatCurrency(result.totalInvestment)}
                      sub={`${(result.totalInvestment / bedsPerRoom / (pricePerBed || 1)).toFixed(1)} rooms × ${formatCurrency(pricePerBed * bedsPerRoom)}/room`}
                    />
                    <SimulationResult
                      label="Annual Gross Rent"
                      value={formatCurrency(result.annualGrossRent)}
                      sub={`at ${occupancyRate}% occupancy`}
                    />
                    <SimulationResult
                      label="Annual Operating Costs"
                      value={formatCurrency(result.annualOpex)}
                      sub={`${opexRatio}% of gross rent`}
                    />
                    <SimulationResult
                      label="Annual Net Income"
                      value={formatCurrency(result.annualNetRent)}
                      sub="after operating costs"
                    />
                    <SimulationResult
                      label={<>Annual ROI <InfoTip text="Net income divided by total investment." /></>}
                      value={`${result.annualROI.toFixed(1)}%`}
                      highlight
                    />
                    {isOutright && result.paybackYears !== null && (
                      <SimulationResult
                        label={<>Payback Period <InfoTip text="Years to recover total investment from net income." /></>}
                        value={`${result.paybackYears.toFixed(1)} years`}
                      />
                    )}
                    <SimulationResult
                      label={`${result.projectionYears}-Year Total Net Return`}
                      value={formatCurrency(result.totalNetReturn)}
                      sub={`${result.totalROI.toFixed(0)}% total ROI`}
                      highlight
                    />
                  </div>
                </div>

                <div className="rounded-md bg-muted/40 p-3 text-xs text-muted-foreground">
                  <strong className="text-foreground">Disclaimer:</strong> This simulator provides indicative projections
                  based on assumptions you supply. It does not constitute financial advice. Actual returns may vary.
                  Consult a qualified financial advisor before making investment decisions.
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </InvestorLayout>
  );
}
