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
import { investorsTable } from "./investors";
import { residencesTable } from "./residences";
import { financialPeriodsTable } from "./financial-periods";

export const investorStatementsTable = pgTable("investor_statements", {
  id: serial("id").primaryKey(),
  investorId: integer("investor_id")
    .notNull()
    .references(() => investorsTable.id, { onDelete: "restrict" }),
  residenceId: integer("residence_id")
    .notNull()
    .references(() => residencesTable.id, { onDelete: "restrict" }),
  periodId: integer("period_id")
    .notNull()
    .references(() => financialPeriodsTable.id, { onDelete: "restrict" }),
  bedSpacesOwned: integer("bed_spaces_owned").notNull().default(0),
  roomEquivalentOwned: numeric("room_equivalent_owned", {
    precision: 10,
    scale: 4,
  }).notNull().default("0"),
  ownershipSharePercent: numeric("ownership_share_percent", {
    precision: 10,
    scale: 6,
  }).notNull().default("0"),
  occupancyRate: numeric("occupancy_rate", {
    precision: 10,
    scale: 6,
  }).notNull().default("0"),
  grossRevenue: numeric("gross_revenue", {
    precision: 15,
    scale: 2,
  }).notNull().default("0"),
  totalDeductions: numeric("total_deductions", {
    precision: 15,
    scale: 2,
  }).notNull().default("0"),
  netDistributable: numeric("net_distributable", {
    precision: 15,
    scale: 2,
  }).notNull().default("0"),
  investorAmount: numeric("investor_amount", {
    precision: 15,
    scale: 2,
  }).notNull().default("0"),
  status: text("status").notNull().default("draft"),
  generatedAt: timestamp("generated_at").notNull().defaultNow(),
  notes: text("notes"),
});

export const insertInvestorStatementSchema = createInsertSchema(
  investorStatementsTable
).omit({ id: true });

export type InsertInvestorStatement = z.infer<
  typeof insertInvestorStatementSchema
>;
export type InvestorStatement = typeof investorStatementsTable.$inferSelect;
