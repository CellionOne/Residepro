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
import { financialPeriodsTable } from "./financial-periods";

export const revenueRecordsTable = pgTable("revenue_records", {
  id: serial("id").primaryKey(),
  residenceId: integer("residence_id")
    .notNull()
    .references(() => residencesTable.id, { onDelete: "cascade" }),
  periodId: integer("period_id").references(() => financialPeriodsTable.id, {
    onDelete: "set null",
  }),
  category: text("category").notNull(),
  amount: numeric("amount", { precision: 15, scale: 2 }).notNull(),
  sourceType: text("source_type").notNull().default("manual"),
  description: text("description"),
  status: text("status").notNull().default("confirmed"),
  recordDate: text("record_date").notNull(),
  attachmentUrl: text("attachment_url"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertRevenueRecordSchema = createInsertSchema(
  revenueRecordsTable
).omit({ id: true, createdAt: true, updatedAt: true });

export type InsertRevenueRecord = z.infer<typeof insertRevenueRecordSchema>;
export type RevenueRecord = typeof revenueRecordsTable.$inferSelect;
