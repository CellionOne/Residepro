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
import { bedSpacesTable } from "./bed-spaces";

export const importBatchesTable = pgTable("import_batches", {
  id: serial("id").primaryKey(),
  importType: text("import_type").notNull(),
  fileName: text("file_name"),
  totalRows: integer("total_rows").notNull().default(0),
  successRows: integer("success_rows").notNull().default(0),
  errorRows: integer("error_rows").notNull().default(0),
  status: text("status").notNull().default("completed"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const occupancySnapshotsTable = pgTable("occupancy_snapshots", {
  id: serial("id").primaryKey(),
  residenceId: integer("residence_id")
    .notNull()
    .references(() => residencesTable.id, { onDelete: "cascade" }),
  roomId: integer("room_id").references(() => roomsTable.id, {
    onDelete: "set null",
  }),
  bedSpaceId: integer("bed_space_id").references(() => bedSpacesTable.id, {
    onDelete: "set null",
  }),
  reportingPeriod: text("reporting_period").notNull(),
  occupiedFlag: boolean("occupied_flag").notNull().default(false),
  occupiedCount: integer("occupied_count").notNull().default(0),
  vacantCount: integer("vacant_count").notNull().default(0),
  sourceType: text("source_type").notNull().default("manual"),
  importBatchId: integer("import_batch_id").references(
    () => importBatchesTable.id,
    { onDelete: "set null" }
  ),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertOccupancySnapshotSchema = createInsertSchema(
  occupancySnapshotsTable
).omit({ id: true, createdAt: true });

export type InsertOccupancySnapshot = z.infer<
  typeof insertOccupancySnapshotSchema
>;
export type OccupancySnapshot = typeof occupancySnapshotsTable.$inferSelect;
export type ImportBatch = typeof importBatchesTable.$inferSelect;
