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
import { residencesTable } from "./residences";
import { roomsTable } from "./rooms";

export const bedSpacesTable = pgTable("bed_spaces", {
  id: serial("id").primaryKey(),
  residenceId: integer("residence_id")
    .notNull()
    .references(() => residencesTable.id, { onDelete: "cascade" }),
  roomId: integer("room_id")
    .notNull()
    .references(() => roomsTable.id, { onDelete: "cascade" }),
  internalCode: text("internal_code").notNull(),
  displayLabel: text("display_label").notNull(),
  status: text("status").notNull().default("vacant"),
  isSaleable: boolean("is_saleable").notNull().default(true),
  isReserved: boolean("is_reserved").notNull().default(false),
  isUnderMaintenance: boolean("is_under_maintenance").notNull().default(false),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertBedSpaceSchema = createInsertSchema(bedSpacesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertBedSpace = z.infer<typeof insertBedSpaceSchema>;
export type BedSpace = typeof bedSpacesTable.$inferSelect;
