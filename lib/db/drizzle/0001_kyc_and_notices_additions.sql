-- Migration: KYC investor registrations table + notices additions
-- Applied via drizzle-kit push (push-mode project). This file documents
-- the schema changes for auditability and reproducing the DB state.

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "investor_registrations" (
        "id" serial PRIMARY KEY NOT NULL,
        "replit_user_id" text NOT NULL,
        "full_name" text NOT NULL,
        "email" text NOT NULL,
        "phone" text,
        "address" text,
        "investor_type" text DEFAULT 'individual' NOT NULL,
        "organisation_name" text,
        "nin" text,
        "id_document_type" text NOT NULL,
        "id_document_path" text NOT NULL,
        "kyc_status" text DEFAULT 'pending' NOT NULL,
        "reviewed_by" text,
        "reviewed_at" timestamp,
        "kyc_notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notices" ADD COLUMN IF NOT EXISTS "target_user_id" text;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "investor_registrations_replit_user_id_idx" ON "investor_registrations" ("replit_user_id");
