import {
  pgTable,
  serial,
  integer,
  text,
  numeric,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { offeringApplicationsTable } from "./offering-applications";
import { investorsTable } from "./investors";

export const PAYMENT_STATUSES = ["pending", "success", "failed"] as const;
export type PaymentStatus = typeof PAYMENT_STATUSES[number];

export const paymentsTable = pgTable("payments", {
  id: serial("id").primaryKey(),
  offeringApplicationId: integer("offering_application_id")
    .notNull()
    .references(() => offeringApplicationsTable.id, { onDelete: "restrict" }),
  investorId: integer("investor_id")
    .notNull()
    .references(() => investorsTable.id, { onDelete: "restrict" }),
  paystackReference: text("paystack_reference").notNull(),
  amount: numeric("amount", { precision: 15, scale: 2 }).notNull(),
  installmentNumber: integer("installment_number").notNull().default(1),
  status: text("status").notNull().default("pending"),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("payments_paystack_reference_idx").on(t.paystackReference),
  index("payments_offering_application_id_idx").on(t.offeringApplicationId),
  index("payments_investor_id_idx").on(t.investorId),
]);

export const insertPaymentSchema = createInsertSchema(paymentsTable, {
  status: z.enum(PAYMENT_STATUSES).optional(),
}).omit({ id: true, createdAt: true });

export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Payment = typeof paymentsTable.$inferSelect;
