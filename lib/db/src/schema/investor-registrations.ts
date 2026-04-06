import {
  pgTable,
  serial,
  text,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const investorRegistrationsTable = pgTable("investor_registrations", {
  id: serial("id").primaryKey(),
  replitUserId: text("replit_user_id").notNull(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  address: text("address"),
  investorType: text("investor_type").notNull().default("individual"),
  organisationName: text("organisation_name"),
  nin: text("nin"),
  idDocumentType: text("id_document_type").notNull(),
  idDocumentPath: text("id_document_path").notNull(),
  kycStatus: text("kyc_status").notNull().default("pending"),
  reviewedBy: text("reviewed_by"),
  reviewedAt: timestamp("reviewed_at"),
  kycNotes: text("kyc_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  index("investor_registrations_replit_user_id_idx").on(t.replitUserId),
]);

export const insertInvestorRegistrationSchema = createInsertSchema(investorRegistrationsTable).omit({
  id: true,
  kycStatus: true,
  reviewedBy: true,
  reviewedAt: true,
  kycNotes: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertInvestorRegistration = z.infer<typeof insertInvestorRegistrationSchema>;
export type InvestorRegistration = typeof investorRegistrationsTable.$inferSelect;
