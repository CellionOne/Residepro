import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { residencesTable } from "./residences";

export const financialPeriodsTable = pgTable("financial_periods", {
  id: serial("id").primaryKey(),
  residenceId: integer("residence_id")
    .notNull()
    .references(() => residencesTable.id, { onDelete: "cascade" }),
  periodLabel: text("period_label").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  status: text("status").notNull().default("active"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertFinancialPeriodSchema = createInsertSchema(
  financialPeriodsTable
).omit({ id: true, createdAt: true });

export type InsertFinancialPeriod = z.infer<typeof insertFinancialPeriodSchema>;
export type FinancialPeriod = typeof financialPeriodsTable.$inferSelect;
