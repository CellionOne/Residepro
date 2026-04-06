import { Router } from "express";
import { z } from "zod/v4";
import { db } from "@workspace/db";
import {
  residencesTable,
  floorsTable,
  roomsTable,
  bedSpacesTable,
  insertResidenceSchema,
  ownershipRecordsTable,
} from "@workspace/db/schema";
import { eq, sql, and } from "drizzle-orm";
import { validateBody, validateIntParam } from "../lib/validate";

const router = Router();

const updateResidenceSchema = insertResidenceSchema.partial();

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
  const body = validateBody(req, res, insertResidenceSchema);
  if (!body) return;
  try {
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
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/residences/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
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
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  const body = validateBody(req, res, updateResidenceSchema);
  if (!body) return;
  try {
    const updated = await db
      .update(residencesTable)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(residencesTable.id, id))
      .returning();
    if (!updated.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(updated[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/residences/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    await db.delete(residencesTable).where(eq(residencesTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/residences/:id/generate-inventory", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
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
        .values({ residenceId: r.id, floorNumber: f, name: `Floor ${f}` })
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
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    const residences = await db
      .select()
      .from(residencesTable)
      .where(eq(residencesTable.id, id));
    if (!residences.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const r = residences[0];

    const [totalBeds, occupiedBeds] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(bedSpacesTable)
        .where(eq(bedSpacesTable.residenceId, id)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(bedSpacesTable)
        .where(and(eq(bedSpacesTable.residenceId, id), eq(bedSpacesTable.status, "occupied"))),
    ]);

    const totalBedSpaces = totalBeds[0].count;
    const occupiedCount = occupiedBeds[0].count;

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
