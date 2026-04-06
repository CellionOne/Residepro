import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const residencesTable = pgTable("residences", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  description: text("description"),
  campus: text("campus"),
  address: text("address"),
  buildingName: text("building_name"),
  numberOfFloors: integer("number_of_floors").notNull().default(1),
  totalRooms: integer("total_rooms").notNull().default(0),
  bedsPerRoom: integer("beds_per_room").notNull().default(6),
  totalBedSpaces: integer("total_bed_spaces").notNull().default(0),
  saleableBedSpaces: integer("saleable_bed_spaces").notNull().default(0),
  reservedBedSpaces: integer("reserved_bed_spaces").notNull().default(0),
  genderDesignation: text("gender_designation"),
  residenceType: text("residence_type"),
  status: text("status").notNull().default("active"),
  enableRoomEquivalentView: boolean("enable_room_equivalent_view")
    .notNull()
    .default(true),
  managementCompany: text("management_company"),
  openingDate: text("opening_date"),
  amenities: text("amenities"),
  operationalNotes: text("operational_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertResidenceSchema = createInsertSchema(residencesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertResidence = z.infer<typeof insertResidenceSchema>;
export type Residence = typeof residencesTable.$inferSelect;
