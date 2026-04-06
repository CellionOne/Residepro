import {
  pgTable,
  serial,
  text,
  integer,
  numeric,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { residencesTable } from "./residences";

export const offeringsTable = pgTable("offerings", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  residenceId: integer("residence_id")
    .notNull()
    .references(() => residencesTable.id, { onDelete: "cascade" }),
  totalBedSpacesAvailable: integer("total_bed_spaces_available")
    .notNull()
    .default(0),
  trinityQuota: integer("trinity_quota").notNull().default(0),
  publicQuota: integer("public_quota").notNull().default(0),
  bedsPerRoomRef: integer("beds_per_room_ref").notNull().default(6),
  offeringType: text("offering_type").notNull().default("outright"),
  unitPricePlaceholder: numeric("unit_price_placeholder", {
    precision: 15,
    scale: 2,
  }),
  status: text("status").notNull().default("open"),
  openingDate: text("opening_date"),
  closingDate: text("closing_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertOfferingSchema = createInsertSchema(offeringsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertOffering = z.infer<typeof insertOfferingSchema>;
export type Offering = typeof offeringsTable.$inferSelect;
