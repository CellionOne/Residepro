CREATE TABLE "residences" (
        "id" serial PRIMARY KEY NOT NULL,
        "name" text NOT NULL,
        "code" text NOT NULL,
        "description" text,
        "campus" text,
        "address" text,
        "building_name" text,
        "number_of_floors" integer DEFAULT 1 NOT NULL,
        "total_rooms" integer DEFAULT 0 NOT NULL,
        "beds_per_room" integer DEFAULT 6 NOT NULL,
        "total_bed_spaces" integer DEFAULT 0 NOT NULL,
        "saleable_bed_spaces" integer DEFAULT 0 NOT NULL,
        "reserved_bed_spaces" integer DEFAULT 0 NOT NULL,
        "gender_designation" text,
        "residence_type" text,
        "status" text DEFAULT 'active' NOT NULL,
        "enable_room_equivalent_view" boolean DEFAULT true NOT NULL,
        "management_company" text,
        "opening_date" text,
        "amenities" text,
        "operational_notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "residences_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "floors" (
        "id" serial PRIMARY KEY NOT NULL,
        "residence_id" integer NOT NULL,
        "floor_number" integer NOT NULL,
        "name" text NOT NULL,
        "notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rooms" (
        "id" serial PRIMARY KEY NOT NULL,
        "residence_id" integer NOT NULL,
        "floor_id" integer,
        "room_number" text NOT NULL,
        "room_name" text,
        "room_type" text,
        "bed_count" integer DEFAULT 6 NOT NULL,
        "status" text DEFAULT 'available' NOT NULL,
        "maintenance_status" text,
        "occupancy_count" integer DEFAULT 0 NOT NULL,
        "notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bed_spaces" (
        "id" serial PRIMARY KEY NOT NULL,
        "residence_id" integer NOT NULL,
        "room_id" integer NOT NULL,
        "internal_code" text NOT NULL,
        "display_label" text NOT NULL,
        "status" text DEFAULT 'vacant' NOT NULL,
        "is_saleable" boolean DEFAULT true NOT NULL,
        "is_reserved" boolean DEFAULT false NOT NULL,
        "is_under_maintenance" boolean DEFAULT false NOT NULL,
        "notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "investors" (
        "id" serial PRIMARY KEY NOT NULL,
        "full_name" text NOT NULL,
        "email" text NOT NULL,
        "phone" text,
        "address" text,
        "investor_type" text DEFAULT 'individual' NOT NULL,
        "organisation_name" text,
        "replit_user_id" text,
        "is_trinity_member" boolean DEFAULT false NOT NULL,
        "notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "investors_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "offerings" (
        "id" serial PRIMARY KEY NOT NULL,
        "name" text NOT NULL,
        "residence_id" integer NOT NULL,
        "total_bed_spaces_available" integer DEFAULT 0 NOT NULL,
        "trinity_quota" integer DEFAULT 0 NOT NULL,
        "public_quota" integer DEFAULT 0 NOT NULL,
        "beds_per_room_ref" integer DEFAULT 6 NOT NULL,
        "offering_type" text DEFAULT 'outright' NOT NULL,
        "unit_price_placeholder" numeric(15, 2),
        "status" text DEFAULT 'open' NOT NULL,
        "opening_date" text,
        "closing_date" text,
        "notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "offerings_offering_type_check" CHECK (offering_type IN ('outright', 'lease'))
);
--> statement-breakpoint
CREATE TABLE "ownership_records" (
        "id" serial PRIMARY KEY NOT NULL,
        "investor_id" integer NOT NULL,
        "residence_id" integer NOT NULL,
        "offering_id" integer,
        "bed_spaces_owned" integer DEFAULT 1 NOT NULL,
        "purchase_date" text NOT NULL,
        "source_type" text DEFAULT 'offering' NOT NULL,
        "amount" numeric(15, 2),
        "status" text DEFAULT 'active' NOT NULL,
        "notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "import_batches" (
        "id" serial PRIMARY KEY NOT NULL,
        "import_type" text NOT NULL,
        "file_name" text,
        "total_rows" integer DEFAULT 0 NOT NULL,
        "success_rows" integer DEFAULT 0 NOT NULL,
        "error_rows" integer DEFAULT 0 NOT NULL,
        "status" text DEFAULT 'completed' NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "occupancy_snapshots" (
        "id" serial PRIMARY KEY NOT NULL,
        "residence_id" integer NOT NULL,
        "room_id" integer,
        "bed_space_id" integer,
        "reporting_period" text NOT NULL,
        "occupied_flag" boolean DEFAULT false NOT NULL,
        "occupied_count" integer DEFAULT 0 NOT NULL,
        "vacant_count" integer DEFAULT 0 NOT NULL,
        "source_type" text DEFAULT 'manual' NOT NULL,
        "import_batch_id" integer,
        "notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "financial_periods" (
        "id" serial PRIMARY KEY NOT NULL,
        "residence_id" integer NOT NULL,
        "period_label" text NOT NULL,
        "start_date" text NOT NULL,
        "end_date" text NOT NULL,
        "status" text DEFAULT 'active' NOT NULL,
        "notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "revenue_records" (
        "id" serial PRIMARY KEY NOT NULL,
        "residence_id" integer NOT NULL,
        "period_id" integer,
        "category" text NOT NULL,
        "amount" numeric(15, 2) NOT NULL,
        "source_type" text DEFAULT 'manual' NOT NULL,
        "description" text,
        "status" text DEFAULT 'confirmed' NOT NULL,
        "record_date" text NOT NULL,
        "attachment_url" text,
        "notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "expense_records" (
        "id" serial PRIMARY KEY NOT NULL,
        "residence_id" integer NOT NULL,
        "period_id" integer,
        "category" text NOT NULL,
        "amount" numeric(15, 2) NOT NULL,
        "approval_status" text DEFAULT 'pending' NOT NULL,
        "description" text,
        "record_date" text NOT NULL,
        "attachment_url" text,
        "approved_by" text,
        "approved_at" text,
        "notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "investor_statements" (
        "id" serial PRIMARY KEY NOT NULL,
        "investor_id" integer NOT NULL,
        "residence_id" integer NOT NULL,
        "period_id" integer NOT NULL,
        "bed_spaces_owned" integer DEFAULT 0 NOT NULL,
        "room_equivalent_owned" numeric(10, 4) DEFAULT '0' NOT NULL,
        "ownership_share_percent" numeric(10, 6) DEFAULT '0' NOT NULL,
        "occupancy_rate" numeric(10, 6) DEFAULT '0' NOT NULL,
        "gross_revenue" numeric(15, 2) DEFAULT '0' NOT NULL,
        "total_deductions" numeric(15, 2) DEFAULT '0' NOT NULL,
        "net_distributable" numeric(15, 2) DEFAULT '0' NOT NULL,
        "investor_amount" numeric(15, 2) DEFAULT '0' NOT NULL,
        "status" text DEFAULT 'draft' NOT NULL,
        "generated_at" timestamp DEFAULT now() NOT NULL,
        "notes" text
);
--> statement-breakpoint
CREATE TABLE "notices" (
        "id" serial PRIMARY KEY NOT NULL,
        "title" text NOT NULL,
        "content" text NOT NULL,
        "target_role" text,
        "status" text DEFAULT 'draft' NOT NULL,
        "published_at" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
        "id" serial PRIMARY KEY NOT NULL,
        "user_id" text,
        "entity_type" text NOT NULL,
        "entity_id" text,
        "action" text NOT NULL,
        "summary" text,
        "created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
        "id" serial PRIMARY KEY NOT NULL,
        "clerk_user_id" text,
        "email" text NOT NULL,
        "full_name" text NOT NULL,
        "role" text DEFAULT 'property_manager' NOT NULL,
        "university_id" text,
        "is_active" boolean DEFAULT true NOT NULL,
        "last_login_at" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "users_clerk_user_id_unique" UNIQUE("clerk_user_id"),
        CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "system_settings" (
        "id" serial PRIMARY KEY NOT NULL,
        "key" text NOT NULL,
        "value" text,
        "description" text,
        "category" text DEFAULT 'general' NOT NULL,
        "updated_by" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "system_settings_key_unique" UNIQUE("key")
);
--> statement-breakpoint
ALTER TABLE "floors" ADD CONSTRAINT "floors_residence_id_residences_id_fk" FOREIGN KEY ("residence_id") REFERENCES "public"."residences"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_residence_id_residences_id_fk" FOREIGN KEY ("residence_id") REFERENCES "public"."residences"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_floor_id_floors_id_fk" FOREIGN KEY ("floor_id") REFERENCES "public"."floors"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bed_spaces" ADD CONSTRAINT "bed_spaces_residence_id_residences_id_fk" FOREIGN KEY ("residence_id") REFERENCES "public"."residences"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bed_spaces" ADD CONSTRAINT "bed_spaces_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offerings" ADD CONSTRAINT "offerings_residence_id_residences_id_fk" FOREIGN KEY ("residence_id") REFERENCES "public"."residences"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ownership_records" ADD CONSTRAINT "ownership_records_investor_id_investors_id_fk" FOREIGN KEY ("investor_id") REFERENCES "public"."investors"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ownership_records" ADD CONSTRAINT "ownership_records_residence_id_residences_id_fk" FOREIGN KEY ("residence_id") REFERENCES "public"."residences"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ownership_records" ADD CONSTRAINT "ownership_records_offering_id_offerings_id_fk" FOREIGN KEY ("offering_id") REFERENCES "public"."offerings"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "occupancy_snapshots" ADD CONSTRAINT "occupancy_snapshots_residence_id_residences_id_fk" FOREIGN KEY ("residence_id") REFERENCES "public"."residences"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "occupancy_snapshots" ADD CONSTRAINT "occupancy_snapshots_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "occupancy_snapshots" ADD CONSTRAINT "occupancy_snapshots_bed_space_id_bed_spaces_id_fk" FOREIGN KEY ("bed_space_id") REFERENCES "public"."bed_spaces"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "occupancy_snapshots" ADD CONSTRAINT "occupancy_snapshots_import_batch_id_import_batches_id_fk" FOREIGN KEY ("import_batch_id") REFERENCES "public"."import_batches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_periods" ADD CONSTRAINT "financial_periods_residence_id_residences_id_fk" FOREIGN KEY ("residence_id") REFERENCES "public"."residences"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revenue_records" ADD CONSTRAINT "revenue_records_residence_id_residences_id_fk" FOREIGN KEY ("residence_id") REFERENCES "public"."residences"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revenue_records" ADD CONSTRAINT "revenue_records_period_id_financial_periods_id_fk" FOREIGN KEY ("period_id") REFERENCES "public"."financial_periods"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expense_records" ADD CONSTRAINT "expense_records_residence_id_residences_id_fk" FOREIGN KEY ("residence_id") REFERENCES "public"."residences"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expense_records" ADD CONSTRAINT "expense_records_period_id_financial_periods_id_fk" FOREIGN KEY ("period_id") REFERENCES "public"."financial_periods"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "investor_statements" ADD CONSTRAINT "investor_statements_investor_id_investors_id_fk" FOREIGN KEY ("investor_id") REFERENCES "public"."investors"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "investor_statements" ADD CONSTRAINT "investor_statements_residence_id_residences_id_fk" FOREIGN KEY ("residence_id") REFERENCES "public"."residences"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "investor_statements" ADD CONSTRAINT "investor_statements_period_id_financial_periods_id_fk" FOREIGN KEY ("period_id") REFERENCES "public"."financial_periods"("id") ON DELETE restrict ON UPDATE no action;