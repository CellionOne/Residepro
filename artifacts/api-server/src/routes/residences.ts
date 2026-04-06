import { Router } from "express";
import { db } from "@workspace/db";
import {
  residencesTable,
  floorsTable,
  roomsTable,
  bedSpacesTable,
  auditLogsTable,
  ownershipRecordsTable,
} from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";

const router = Router();

router.get("/residences", async (req, res): Promise<void> => {
  try {
    const rows = await db.select().from(residencesTable);
    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/residences", async (req, res): Promise<void> => {
  try {
    const body = req.body;
    const totalBedSpaces = (body.totalRooms ?? 0) * (body.bedsPerRoom ?? 6);
    const inserted = await db
      .insert(residencesTable)
      .values({
        ...body,
        totalBedSpaces,
        saleableBedSpaces: body.saleableBedSpaces ?? totalBedSpaces,
        reservedBedSpaces: body.reservedBedSpaces ?? 0,
      })
      .returning();
    await db.insert(auditLogsTable).values({
      entityType: "residence",
      entityId: String(inserted[0].id),
      action: "create",
      summary: `Created residence ${inserted[0].name}`,
    });
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/residences/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const rows = await db
      .select()
      .from(residencesTable)
      .where(eq(residencesTable.id, id));
    if (!rows.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(rows[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/residences/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const body = req.body;
    const updated = await db
      .update(residencesTable)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(residencesTable.id, id))
      .returning();
    if (!updated.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    await db.insert(auditLogsTable).values({
      entityType: "residence",
      entityId: String(id),
      action: "update",
      summary: `Updated residence ${updated[0].name}`,
    });
    res.json(updated[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/residences/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(residencesTable).where(eq(residencesTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/residences/:id/generate-inventory", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const residences = await db
      .select()
      .from(residencesTable)
      .where(eq(residencesTable.id, id));
    if (!residences.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const r = residences[0];
    let floorsCreated = 0;
    let roomsCreated = 0;
    let bedSpacesCreated = 0;

    for (let f = 1; f <= r.numberOfFloors; f++) {
      const floor = await db
        .insert(floorsTable)
        .values({
          residenceId: r.id,
          floorNumber: f,
          name: `Floor ${f}`,
        })
        .returning();
      floorsCreated++;

      const roomsPerFloor = Math.ceil(r.totalRooms / r.numberOfFloors);
      for (let rm = 1; rm <= roomsPerFloor; rm++) {
        const roomNumber = `${f}${String(rm).padStart(2, "0")}`;
        const room = await db
          .insert(roomsTable)
          .values({
            residenceId: r.id,
            floorId: floor[0].id,
            roomNumber,
            bedCount: r.bedsPerRoom,
            status: "available",
            occupancyCount: 0,
          })
          .returning();
        roomsCreated++;

        for (let b = 1; b <= r.bedsPerRoom; b++) {
          const bedLabel = String.fromCharCode(64 + b);
          await db.insert(bedSpacesTable).values({
            residenceId: r.id,
            roomId: room[0].id,
            internalCode: `${r.code}-${roomNumber}-${bedLabel}`,
            displayLabel: `Room ${roomNumber} Bed ${bedLabel}`,
            status: "vacant",
            isSaleable: true,
            isReserved: false,
            isUnderMaintenance: false,
          });
          bedSpacesCreated++;
        }
      }
    }

    await db
      .update(residencesTable)
      .set({ totalBedSpaces: bedSpacesCreated, updatedAt: new Date() })
      .where(eq(residencesTable.id, id));

    res.json({ floorsCreated, roomsCreated, bedSpacesCreated });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/residences/:id/stats", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const residences = await db
      .select()
      .from(residencesTable)
      .where(eq(residencesTable.id, id));
    if (!residences.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const r = residences[0];
    const [totalBeds, occupied] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(bedSpacesTable)
        .where(eq(bedSpacesTable.residenceId, id)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(bedSpacesTable)
        .where(
          eq(bedSpacesTable.residenceId, id)
        ),
    ]);
    const totalBedSpaces = totalBeds[0].count;
    const occupiedCount = 0;

    const ownership = await db
      .select({ total: sql<number>`coalesce(sum(bed_spaces_owned), 0)::int` })
      .from(ownershipRecordsTable)
      .where(eq(ownershipRecordsTable.residenceId, id));

    const sold = ownership[0].total;
    const investors = await db
      .select({ count: sql<number>`count(distinct investor_id)::int` })
      .from(ownershipRecordsTable)
      .where(eq(ownershipRecordsTable.residenceId, id));

    res.json({
      residenceId: id,
      totalBedSpaces,
      occupiedBedSpaces: occupiedCount,
      vacantBedSpaces: totalBedSpaces - occupiedCount,
      occupancyRate: totalBedSpaces > 0 ? occupiedCount / totalBedSpaces : 0,
      totalBedSpacesSold: sold,
      roomEquivalentSold: sold / r.bedsPerRoom,
      totalInvestors: investors[0].count,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
