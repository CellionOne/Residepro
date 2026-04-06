-- Migration: Paystack payments table + installment progress columns on offering_applications
-- Applied via direct DDL. Documents schema changes for auditability.

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "payments" (
        "id" serial PRIMARY KEY NOT NULL,
        "offering_application_id" integer NOT NULL REFERENCES "offering_applications"("id") ON DELETE RESTRICT,
        "investor_id" integer NOT NULL REFERENCES "investors"("id") ON DELETE RESTRICT,
        "paystack_reference" text NOT NULL,
        "amount" numeric(15,2) NOT NULL,
        "installment_number" integer DEFAULT 1 NOT NULL,
        "status" text DEFAULT 'pending' NOT NULL,
        "paid_at" timestamptz,
        "created_at" timestamptz DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "payments_paystack_reference_idx" ON "payments" ("paystack_reference");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "payments_offering_application_id_idx" ON "payments" ("offering_application_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "payments_investor_id_idx" ON "payments" ("investor_id");
--> statement-breakpoint
ALTER TABLE "offering_applications" ADD COLUMN IF NOT EXISTS "installments_paid" integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE "offering_applications" ADD COLUMN IF NOT EXISTS "last_paid_at" timestamptz;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "payments_pending_installment_unique_idx"
  ON "payments"("offering_application_id", "installment_number")
  WHERE status = 'pending';
