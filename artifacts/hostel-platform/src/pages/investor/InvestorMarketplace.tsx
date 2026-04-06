import { useState } from "react";
import { Link } from "wouter";
import { useListMarketplaceOfferings } from "@workspace/api-client-react";
import type { MarketplaceOffering } from "@workspace/api-client-react";
import InvestorLayout from "@/components/layout/InvestorLayout";
import { formatCurrency } from "@/lib/utils";
import { Building2, Calendar, Users, BadgeCheck, ArrowRight, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";

function OfferingTypeBadge({ type }: { type: string }) {
  if (type === "outright") {
    return <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">Outright Purchase</Badge>;
  }
  return <Badge className="bg-sky-100 text-sky-800 hover:bg-sky-100">Lease</Badge>;
}

function OfferingCard({ offering }: { offering: MarketplaceOffering }) {
  const pricePerBed = offering.unitPricePlaceholder;
  const minInvestment = pricePerBed ? pricePerBed * offering.bedsPerRoomRef : null;

  return (
    <Card className="flex flex-col h-full hover:shadow-md transition-shadow border-border/60">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2 mb-1">
          <OfferingTypeBadge type={offering.offeringType} />
          {offering.residenceGenderDesignation && (
            <span className="text-xs text-muted-foreground capitalize">
              {offering.residenceGenderDesignation}
            </span>
          )}
        </div>
        <CardTitle className="text-base leading-snug">{offering.name}</CardTitle>
        <CardDescription className="flex items-center gap-1 text-xs">
          <Building2 className="w-3 h-3" />
          {offering.residenceName ?? "—"}
          {offering.residenceCampus && (
            <span className="text-muted-foreground/70"> · {offering.residenceCampus}</span>
          )}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 space-y-4">
        {offering.residenceDescription && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {offering.residenceDescription}
          </p>
        )}

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg bg-muted/50 px-3 py-2">
            <p className="text-xs text-muted-foreground mb-0.5">Price per Bed Space</p>
            <p className="font-semibold text-foreground">
              {pricePerBed ? formatCurrency(pricePerBed) : "Contact us"}
            </p>
          </div>
          <div className="rounded-lg bg-muted/50 px-3 py-2">
            <p className="text-xs text-muted-foreground mb-0.5">Min. Investment (1 room)</p>
            <p className="font-semibold text-foreground">
              {minInvestment ? formatCurrency(minInvestment) : "—"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Users className="w-3 h-3" />
            {offering.publicQuota} bed spaces available
          </span>
          <span className="flex items-center gap-1">
            <BadgeCheck className="w-3 h-3" />
            {offering.bedsPerRoomRef} beds/room
          </span>
        </div>

        {(offering.openingDate || offering.closingDate) && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Calendar className="w-3 h-3" />
            {offering.openingDate && (
              <span>Opens {offering.openingDate}</span>
            )}
            {offering.openingDate && offering.closingDate && <span>·</span>}
            {offering.closingDate && (
              <span>Closes {offering.closingDate}</span>
            )}
          </div>
        )}

        {offering.residenceAmenities && (
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1">Amenities</p>
            <p className="text-xs text-muted-foreground line-clamp-2">{offering.residenceAmenities}</p>
          </div>
        )}
      </CardContent>

      <CardFooter className="pt-3">
        <Link href={`/investor/marketplace/${offering.id}`} className="w-full">
          <Button className="w-full" size="sm">
            View Details & Simulate Returns
            <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}

export default function InvestorMarketplace() {
  const [search, setSearch] = useState("");
  const { data: offerings, isLoading, error } = useListMarketplaceOfferings();

  const filtered = (offerings ?? []).filter((o) => {
    const q = search.toLowerCase();
    return (
      o.name.toLowerCase().includes(q) ||
      (o.residenceName ?? "").toLowerCase().includes(q) ||
      (o.residenceCampus ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <InvestorLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Investment Marketplace</h1>
          <p className="text-muted-foreground mt-1">
            Browse open investment opportunities in university-linked student accommodation.
          </p>
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by residence or campus..."
            value={search}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <Card key={i} className="h-64 animate-pulse bg-muted/30" />
            ))}
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            Unable to load offerings. Please try again.
          </div>
        )}

        {!isLoading && !error && filtered.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            {search ? (
              <>
                <p className="text-lg font-medium">No offerings match your search.</p>
                <p className="text-sm mt-1">Try a different search term.</p>
              </>
            ) : (
              <>
                <p className="text-lg font-medium">No open offerings at this time.</p>
                <p className="text-sm mt-1">Check back soon for new investment opportunities.</p>
              </>
            )}
          </div>
        )}

        {!isLoading && !error && filtered.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filtered.map((offering) => (
              <OfferingCard key={offering.id} offering={offering} />
            ))}
          </div>
        )}

        <div className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
          <p>
            <strong className="text-foreground">Note:</strong> Prices shown are indicative.
            Final investment amounts and terms are confirmed at the time of subscription.
            All investments are subject to KYC verification and approval.
          </p>
        </div>
      </div>
    </InvestorLayout>
  );
}
