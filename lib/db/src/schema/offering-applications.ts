import {
  pgTable,
  serial,
  integer,
  text,
  numeric,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { offeringsTable } from "./offerings";
import { investorsTable } from "./investors";

export const PAYMENT_PLANS = ["full", "installment_4", "installment_12"] as const;
export type PaymentPlan = typeof PAYMENT_PLANS[number];

export const APPLICATION_STATUSES = ["pending", "approved", "paid", "rejected"] as const;
export type ApplicationStatus = typeof APPLICATION_STATUSES[number];

export const offeringApplicationsTable = pgTable("offering_applications", {
  id: serial("id").primaryKey(),
  offeringId: integer("offering_id")
    .notNull()
    .references(() => offeringsTable.id, { onDelete: "cascade" }),
  investorId: integer("investor_id")
    .notNull()
    .references(() => investorsTable.id, { onDelete: "cascade" }),
  paymentPlan: text("payment_plan").notNull(),
  bedsRequested: integer("beds_requested").notNull().default(1),
  unitPriceSnapshot: numeric("unit_price_snapshot", { precision: 15, scale: 2 }).notNull(),
  surchargeRate: numeric("surcharge_rate", { precision: 5, scale: 4 }).notNull().default("0"),
  totalAmount: numeric("total_amount", { precision: 15, scale: 2 }).notNull(),
  status: text("status").notNull().default("pending"),
  notes: text("notes"),
  installmentsPaid: integer("installments_paid").notNull().default(0),
  lastPaidAt: timestamp("last_paid_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  index("offering_applications_offering_id_idx").on(t.offeringId),
  index("offering_applications_investor_id_idx").on(t.investorId),
]);

export const insertOfferingApplicationSchema = createInsertSchema(offeringApplicationsTable, {
  paymentPlan: z.enum(PAYMENT_PLANS),
  status: z.enum(APPLICATION_STATUSES).optional(),
}).omit({
  id: true,
  status: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertOfferingApplication = z.infer<typeof insertOfferingApplicationSchema>;
export type OfferingApplication = typeof offeringApplicationsTable.$inferSelect;
