import { useParams } from "wouter";
import { useGetResidence, useGetResidenceStats, useListFloors, useListRooms, useListBedSpaces } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import AdminLayout from "@/components/layout/AdminLayout";

export function ResidenceDetail() {
  const { id } = useParams();
  const residenceId = Number(id);

  const { data: residence, isLoading: isResidenceLoading } = useGetResidence(residenceId);
  const { data: stats, isLoading: isStatsLoading } = useGetResidenceStats(residenceId);
  const { data: floors } = useListFloors(residenceId);
  const { data: rooms } = useListRooms({ residenceId });
  const { data: bedSpaces } = useListBedSpaces({ residenceId });

  if (isResidenceLoading || isStatsLoading || !residence || !stats) {
    return <AdminLayout><Skeleton className="w-full h-[400px]" /></AdminLayout>;
  }

  return (
    <AdminLayout>
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">{residence.name}</h1>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card><CardHeader><CardTitle>Occupancy Rate</CardTitle></CardHeader><CardContent>{(stats.occupancyRate * 100).toFixed(1)}%</CardContent></Card>
            <Card><CardHeader><CardTitle>Total Bed Spaces</CardTitle></CardHeader><CardContent>{stats.totalBedSpaces}</CardContent></Card>
            <Card><CardHeader><CardTitle>Bed Spaces Sold</CardTitle></CardHeader><CardContent>{stats.totalBedSpacesSold}</CardContent></Card>
            <Card><CardHeader><CardTitle>Room Equivalent Sold</CardTitle></CardHeader><CardContent>{stats.roomEquivalentSold}</CardContent></Card>
            <Card><CardHeader><CardTitle>Total Investors</CardTitle></CardHeader><CardContent>{stats.totalInvestors}</CardContent></Card>
          </div>

          <Card>
            <CardHeader><CardTitle>Details</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              <div><strong>Code:</strong> {residence.code}</div>
              <div><strong>Campus:</strong> {residence.campus}</div>
              <div><strong>Address:</strong> {residence.address}</div>
              <div><strong>Status:</strong> <Badge>{residence.status}</Badge></div>
              <div><strong>Total Rooms:</strong> {residence.totalRooms}</div>
              <div><strong>Floors:</strong> {residence.numberOfFloors}</div>
              <div><strong>Beds Per Room:</strong> {residence.bedsPerRoom}</div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="inventory">
          <Card>
            <CardHeader><CardTitle>Floors & Rooms</CardTitle></CardHeader>
            <CardContent>
              <Accordion type="multiple" className="w-full">
                {floors?.map(floor => (
                  <AccordionItem key={floor.id} value={`floor-${floor.id}`}>
                    <AccordionTrigger>Floor {floor.floorNumber} ({floor.name})</AccordionTrigger>
                    <AccordionContent>
                      <Accordion type="multiple" className="w-full pl-4 border-l">
                        {rooms?.filter(r => r.floorId === floor.id).map(room => (
                          <AccordionItem key={room.id} value={`room-${room.id}`}>
                            <AccordionTrigger>Room {room.roomNumber}</AccordionTrigger>
                            <AccordionContent>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 py-2">
                                {bedSpaces?.filter(b => b.roomId === room.id).map(bed => (
                                  <div key={bed.id} className="p-2 border rounded-md text-sm text-center">
                                    <div className="font-semibold">{bed.displayLabel}</div>
                                    <Badge variant={bed.status === 'occupied' ? "default" : bed.status === 'maintenance' ? "secondary" : "outline"} className="mt-1">
                                      {bed.status}
                                    </Badge>
                                  </div>
                                ))}
                              </div>
                            </AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
    </AdminLayout>
  );
}
export default ResidenceDetail;
