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
import { investorsTable } from "./investors";
import { offeringsTable } from "./offerings";

export const ownershipRecordsTable = pgTable("ownership_records", {
  id: serial("id").primaryKey(),
  investorId: integer("investor_id")
    .notNull()
    .references(() => investorsTable.id, { onDelete: "restrict" }),
  residenceId: integer("residence_id")
    .notNull()
    .references(() => residencesTable.id, { onDelete: "restrict" }),
  offeringId: integer("offering_id").references(() => offeringsTable.id, {
    onDelete: "set null",
  }),
  bedSpacesOwned: integer("bed_spaces_owned").notNull().default(1),
  purchaseDate: text("purchase_date").notNull(),
  sourceType: text("source_type").notNull().default("offering"),
  amount: numeric("amount", { precision: 15, scale: 2 }),
  status: text("status").notNull().default("active"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertOwnershipRecordSchema = createInsertSchema(
  ownershipRecordsTable
).omit({ id: true, createdAt: true });

export type InsertOwnershipRecord = z.infer<typeof insertOwnershipRecordSchema>;
export type OwnershipRecord = typeof ownershipRecordsTable.$inferSelect;
