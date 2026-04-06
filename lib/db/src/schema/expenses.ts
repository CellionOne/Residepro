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

export const expenseRecordsTable = pgTable("expense_records", {
  id: serial("id").primaryKey(),
  residenceId: integer("residence_id")
    .notNull()
    .references(() => residencesTable.id, { onDelete: "cascade" }),
  periodId: integer("period_id").references(() => financialPeriodsTable.id, {
    onDelete: "set null",
  }),
  category: text("category").notNull(),
  amount: numeric("amount", { precision: 15, scale: 2 }).notNull(),
  approvalStatus: text("approval_status").notNull().default("pending"),
  description: text("description"),
  recordDate: text("record_date").notNull(),
  attachmentUrl: text("attachment_url"),
  approvedBy: text("approved_by"),
  approvedAt: text("approved_at"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertExpenseRecordSchema = createInsertSchema(
  expenseRecordsTable
).omit({ id: true, createdAt: true, updatedAt: true });

export type InsertExpenseRecord = z.infer<typeof insertExpenseRecordSchema>;
export type ExpenseRecord = typeof expenseRecordsTable.$inferSelect;
