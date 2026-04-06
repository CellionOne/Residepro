/**
 * Public Routes (no auth required)
 *
 * - GET /public/offerings — open offerings with safe public fields (no pricing)
 */

import { Router } from "express";
import { db } from "@workspace/db";
import { offeringsTable, residencesTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router = Router();

const publicOfferingSelect = {
  id: offeringsTable.id,
  name: offeringsTable.name,
  residenceName: residencesTable.name,
  residenceCampus: residencesTable.campus,
  offeringType: offeringsTable.offeringType,
  totalBedSpacesAvailable: offeringsTable.totalBedSpacesAvailable,
  openingDate: offeringsTable.openingDate,
  closingDate: offeringsTable.closingDate,
  status: offeringsTable.status,
};

router.get("/public/offerings", async (req, res): Promise<void> => {
  try {
    const rows = await db
      .select(publicOfferingSelect)
      .from(offeringsTable)
      .leftJoin(residencesTable, eq(offeringsTable.residenceId, residencesTable.id))
      .where(eq(offeringsTable.status, "open"));
    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
