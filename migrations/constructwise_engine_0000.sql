CREATE TABLE "cw_ai_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer,
	"user_id" uuid,
	"kind" varchar(30) NOT NULL,
	"model" varchar(60),
	"status" varchar(12) DEFAULT 'ok' NOT NULL,
	"input_tokens" integer,
	"output_tokens" integer,
	"output" jsonb,
	"error" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_attachments" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"entity_type" varchar(20) NOT NULL,
	"entity_id" integer NOT NULL,
	"file_id" integer NOT NULL,
	"caption" varchar(250),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_audit_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer,
	"user_id" uuid,
	"action" varchar(60) NOT NULL,
	"entity" varchar(40),
	"entity_id" varchar(40),
	"meta" jsonb,
	"ip" varchar(64),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_boq_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"section" varchar(150) DEFAULT 'General' NOT NULL,
	"item_no" varchar(30),
	"description" varchar(500) NOT NULL,
	"unit" varchar(20) DEFAULT 'item' NOT NULL,
	"quantity" numeric(14, 3) DEFAULT '0' NOT NULL,
	"rate" numeric(14, 2) DEFAULT '0' NOT NULL,
	"phase_id" integer,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_budget_lines" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"category" varchar(24) NOT NULL,
	"amount" numeric(16, 2) DEFAULT '0' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_certificate_lines" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"certificate_id" integer NOT NULL,
	"boq_item_id" integer NOT NULL,
	"cumulative_qty" numeric(14, 3) DEFAULT '0' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_certificates" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"number" integer NOT NULL,
	"period_end" date NOT NULL,
	"status" varchar(12) DEFAULT 'draft' NOT NULL,
	"materials_on_site" numeric(16, 2) DEFAULT '0' NOT NULL,
	"retention_pct" numeric(5, 2) DEFAULT '10' NOT NULL,
	"vat_pct" numeric(5, 2) DEFAULT '16' NOT NULL,
	"notes" text,
	"snapshot" jsonb,
	"created_by" uuid,
	"certified_by" uuid,
	"certified_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_daily_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"log_date" date NOT NULL,
	"weather" varchar(15) DEFAULT 'sunny' NOT NULL,
	"work_hours_lost" numeric(4, 1) DEFAULT '0' NOT NULL,
	"summary" text,
	"issues" text,
	"safety_notes" text,
	"toolbox_talk" boolean DEFAULT false NOT NULL,
	"incidents" integer DEFAULT 0 NOT NULL,
	"visitors" text,
	"status" varchar(12) DEFAULT 'draft' NOT NULL,
	"created_by" uuid,
	"submitted_at" timestamp,
	"reviewed_by" uuid,
	"reviewed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_document_versions" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"document_id" integer NOT NULL,
	"version" integer NOT NULL,
	"file_id" integer NOT NULL,
	"note" varchar(400),
	"uploaded_by" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_documents" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"title" varchar(250) NOT NULL,
	"reference" varchar(80),
	"category" varchar(20) DEFAULT 'other' NOT NULL,
	"status" varchar(12) DEFAULT 'draft' NOT NULL,
	"visibility" varchar(10) DEFAULT 'internal' NOT NULL,
	"description" text,
	"created_by" uuid,
	"approved_by" uuid,
	"approved_at" timestamp,
	"archived_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_equipment_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"log_id" integer NOT NULL,
	"name" varchar(150) NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"hours" numeric(4, 1) DEFAULT '0' NOT NULL,
	"status" varchar(12) DEFAULT 'working' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_files" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"uploaded_by" uuid,
	"original_name" varchar(255) NOT NULL,
	"mime" varchar(120) NOT NULL,
	"size" integer NOT NULL,
	"storage_key" varchar(120) NOT NULL,
	"sha256" varchar(64) NOT NULL,
	"visibility" varchar(10) DEFAULT 'internal' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "cw_files_storage_key_unique" UNIQUE("storage_key")
);
--> statement-breakpoint
CREATE TABLE "cw_inspections" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"phase_id" integer,
	"inspection_type" varchar(20) DEFAULT 'internal' NOT NULL,
	"title" varchar(250) NOT NULL,
	"inspector" varchar(200),
	"reference_no" varchar(80),
	"scheduled_date" date,
	"completed_date" date,
	"status" varchar(24) DEFAULT 'scheduled' NOT NULL,
	"findings" text,
	"follow_up_date" date,
	"created_by" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_invitations" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"email" varchar(255) NOT NULL,
	"role" varchar(30) NOT NULL,
	"project_id" integer,
	"token_hash" varchar(128) NOT NULL,
	"invited_by" uuid,
	"expires_at" timestamp NOT NULL,
	"accepted_at" timestamp,
	"revoked_at" timestamp,
	"emailed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "cw_invitations_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "cw_labour_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"log_id" integer NOT NULL,
	"trade" varchar(30) NOT NULL,
	"company" varchar(150),
	"headcount" integer NOT NULL,
	"hours" numeric(4, 1) DEFAULT '8' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"channel" varchar(10) DEFAULT 'team' NOT NULL,
	"user_id" uuid NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_notifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"user_id" uuid NOT NULL,
	"type" varchar(30) NOT NULL,
	"title" varchar(250) NOT NULL,
	"body" varchar(500),
	"link" varchar(250),
	"read_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_payments" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"direction" varchar(3) DEFAULT 'out' NOT NULL,
	"invoice_id" integer,
	"certificate_id" integer,
	"retention_release_id" integer,
	"payee" varchar(200),
	"category" varchar(24),
	"amount" numeric(16, 2) NOT NULL,
	"method" varchar(10) DEFAULT 'mpesa' NOT NULL,
	"reference" varchar(80),
	"paid_on" date NOT NULL,
	"notes" varchar(400),
	"recorded_by" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_project_members" (
	"project_id" integer NOT NULL,
	"user_id" uuid NOT NULL,
	"organization_id" integer NOT NULL,
	"project_role" varchar(100),
	"added_by" uuid,
	"added_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "cw_project_members_project_id_user_id_pk" PRIMARY KEY("project_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "cw_project_phases" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"name" varchar(150) NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"weight" integer DEFAULT 0 NOT NULL,
	"status" varchar(20) DEFAULT 'not_started' NOT NULL,
	"planned_start" date,
	"planned_end" date,
	"actual_start" date,
	"actual_end" date,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_projects" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"code" varchar(30) NOT NULL,
	"name" varchar(200) NOT NULL,
	"description" text,
	"project_type" varchar(20) DEFAULT 'residential' NOT NULL,
	"status" varchar(20) DEFAULT 'planning' NOT NULL,
	"priority" varchar(10) DEFAULT 'medium' NOT NULL,
	"client_user_id" uuid,
	"client_name" varchar(200),
	"site_address" text,
	"county" varchar(60),
	"latitude" numeric(9, 6),
	"longitude" numeric(9, 6),
	"contract_value" numeric(14, 2),
	"budget" numeric(14, 2),
	"currency" varchar(3) DEFAULT 'KES' NOT NULL,
	"planned_start" date,
	"planned_end" date,
	"actual_start" date,
	"actual_end" date,
	"practical_completion_date" date,
	"defects_period_months" integer DEFAULT 12 NOT NULL,
	"retention_pc_share_pct" numeric(5, 2) DEFAULT '50' NOT NULL,
	"progress" integer DEFAULT 0 NOT NULL,
	"project_manager_id" uuid,
	"created_by" uuid,
	"archived_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_purchase_order_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"po_id" integer NOT NULL,
	"description" varchar(400) NOT NULL,
	"unit" varchar(20) DEFAULT 'no' NOT NULL,
	"quantity" numeric(14, 3) NOT NULL,
	"unit_price" numeric(14, 2) NOT NULL,
	"received_qty" numeric(14, 3) DEFAULT '0' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_purchase_orders" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"number" integer NOT NULL,
	"supplier_id" integer NOT NULL,
	"category" varchar(24) DEFAULT 'materials' NOT NULL,
	"status" varchar(20) DEFAULT 'draft' NOT NULL,
	"title" varchar(250),
	"order_date" date,
	"expected_date" date,
	"notes" text,
	"created_by" uuid,
	"approved_by" uuid,
	"approved_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_retention_releases" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"number" integer NOT NULL,
	"kind" varchar(20) NOT NULL,
	"status" varchar(12) DEFAULT 'proposed' NOT NULL,
	"amount" numeric(16, 2) NOT NULL,
	"vat_pct" numeric(5, 2) DEFAULT '16' NOT NULL,
	"vat" numeric(16, 2) DEFAULT '0' NOT NULL,
	"amount_due" numeric(16, 2) NOT NULL,
	"notes" varchar(1000),
	"early_reason" varchar(500),
	"created_by" uuid,
	"certified_by" uuid,
	"certified_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_risks" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"title" varchar(250) NOT NULL,
	"description" text,
	"category" varchar(20) DEFAULT 'other' NOT NULL,
	"likelihood" integer DEFAULT 3 NOT NULL,
	"impact" integer DEFAULT 3 NOT NULL,
	"status" varchar(20) DEFAULT 'open' NOT NULL,
	"mitigation" text,
	"owner_id" uuid,
	"due_date" date,
	"source" varchar(10) DEFAULT 'manual' NOT NULL,
	"created_by" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_site_deliveries" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"delivery_date" date NOT NULL,
	"supplier_name" varchar(200),
	"item" varchar(250) NOT NULL,
	"quantity" numeric(14, 3) NOT NULL,
	"unit" varchar(20) DEFAULT 'no' NOT NULL,
	"delivery_note_no" varchar(60),
	"po_item_id" integer,
	"condition" varchar(10) DEFAULT 'ok' NOT NULL,
	"notes" text,
	"received_by" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_snags" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"number" integer NOT NULL,
	"title" varchar(250) NOT NULL,
	"description" text,
	"location" varchar(200),
	"severity" varchar(10) DEFAULT 'minor' NOT NULL,
	"status" varchar(20) DEFAULT 'open' NOT NULL,
	"assignee_id" uuid,
	"due_date" date,
	"phase_id" integer,
	"raised_by" uuid,
	"is_defect" boolean DEFAULT false NOT NULL,
	"fixed_at" timestamp,
	"closed_by" uuid,
	"closed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_supplier_invoices" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"supplier_id" integer NOT NULL,
	"po_id" integer,
	"invoice_no" varchar(80) NOT NULL,
	"invoice_date" date NOT NULL,
	"due_date" date,
	"amount" numeric(16, 2) NOT NULL,
	"vat_amount" numeric(16, 2) DEFAULT '0' NOT NULL,
	"category" varchar(24) DEFAULT 'materials' NOT NULL,
	"status" varchar(12) DEFAULT 'pending' NOT NULL,
	"description" varchar(400),
	"created_by" uuid,
	"approved_by" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_suppliers" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"name" varchar(200) NOT NULL,
	"kra_pin" varchar(20),
	"phone" varchar(30),
	"email" varchar(255),
	"category" varchar(24) DEFAULT 'materials' NOT NULL,
	"payment_terms_days" integer DEFAULT 30 NOT NULL,
	"notes" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_task_comments" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"task_id" integer NOT NULL,
	"user_id" uuid NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_task_dependencies" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"predecessor_id" integer NOT NULL,
	"successor_id" integer NOT NULL,
	"lag_days" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_tasks" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"phase_id" integer,
	"name" varchar(250) NOT NULL,
	"description" text,
	"status" varchar(20) DEFAULT 'todo' NOT NULL,
	"priority" varchar(10) DEFAULT 'medium' NOT NULL,
	"assignee_id" uuid,
	"planned_start" date,
	"planned_end" date,
	"actual_start" date,
	"actual_end" date,
	"progress" integer DEFAULT 0 NOT NULL,
	"estimated_hours" integer,
	"is_milestone" boolean DEFAULT false NOT NULL,
	"blocked_reason" text,
	"position" integer DEFAULT 0 NOT NULL,
	"created_by" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_variation_comments" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"variation_id" integer NOT NULL,
	"author_id" uuid,
	"kind" varchar(20) DEFAULT 'comment' NOT NULL,
	"body" varchar(2000) DEFAULT '' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_variations" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"number" integer NOT NULL,
	"title" varchar(250) NOT NULL,
	"description" text,
	"amount" numeric(16, 2) NOT NULL,
	"days_extension" integer DEFAULT 0 NOT NULL,
	"status" varchar(20) DEFAULT 'proposed' NOT NULL,
	"requested_by" uuid,
	"decided_by" uuid,
	"decided_at" timestamp,
	"sent_to_client_at" timestamp,
	"decided_via" varchar(14),
	"decision_note" varchar(1000),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cw_ai_runs" ADD CONSTRAINT "cw_ai_runs_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_ai_runs" ADD CONSTRAINT "cw_ai_runs_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_ai_runs" ADD CONSTRAINT "cw_ai_runs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_attachments" ADD CONSTRAINT "cw_attachments_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_attachments" ADD CONSTRAINT "cw_attachments_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_attachments" ADD CONSTRAINT "cw_attachments_file_id_cw_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."cw_files"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_boq_items" ADD CONSTRAINT "cw_boq_items_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_boq_items" ADD CONSTRAINT "cw_boq_items_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_boq_items" ADD CONSTRAINT "cw_boq_items_phase_id_cw_project_phases_id_fk" FOREIGN KEY ("phase_id") REFERENCES "public"."cw_project_phases"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_budget_lines" ADD CONSTRAINT "cw_budget_lines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_budget_lines" ADD CONSTRAINT "cw_budget_lines_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_certificate_lines" ADD CONSTRAINT "cw_certificate_lines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_certificate_lines" ADD CONSTRAINT "cw_certificate_lines_certificate_id_cw_certificates_id_fk" FOREIGN KEY ("certificate_id") REFERENCES "public"."cw_certificates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_certificate_lines" ADD CONSTRAINT "cw_certificate_lines_boq_item_id_cw_boq_items_id_fk" FOREIGN KEY ("boq_item_id") REFERENCES "public"."cw_boq_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_certificates" ADD CONSTRAINT "cw_certificates_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_certificates" ADD CONSTRAINT "cw_certificates_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_certificates" ADD CONSTRAINT "cw_certificates_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_certificates" ADD CONSTRAINT "cw_certificates_certified_by_users_id_fk" FOREIGN KEY ("certified_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_daily_logs" ADD CONSTRAINT "cw_daily_logs_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_daily_logs" ADD CONSTRAINT "cw_daily_logs_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_daily_logs" ADD CONSTRAINT "cw_daily_logs_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_daily_logs" ADD CONSTRAINT "cw_daily_logs_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_document_versions" ADD CONSTRAINT "cw_document_versions_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_document_versions" ADD CONSTRAINT "cw_document_versions_document_id_cw_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."cw_documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_document_versions" ADD CONSTRAINT "cw_document_versions_file_id_cw_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."cw_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_document_versions" ADD CONSTRAINT "cw_document_versions_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_documents" ADD CONSTRAINT "cw_documents_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_documents" ADD CONSTRAINT "cw_documents_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_documents" ADD CONSTRAINT "cw_documents_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_documents" ADD CONSTRAINT "cw_documents_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_equipment_entries" ADD CONSTRAINT "cw_equipment_entries_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_equipment_entries" ADD CONSTRAINT "cw_equipment_entries_log_id_cw_daily_logs_id_fk" FOREIGN KEY ("log_id") REFERENCES "public"."cw_daily_logs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_files" ADD CONSTRAINT "cw_files_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_files" ADD CONSTRAINT "cw_files_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_files" ADD CONSTRAINT "cw_files_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_inspections" ADD CONSTRAINT "cw_inspections_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_inspections" ADD CONSTRAINT "cw_inspections_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_inspections" ADD CONSTRAINT "cw_inspections_phase_id_cw_project_phases_id_fk" FOREIGN KEY ("phase_id") REFERENCES "public"."cw_project_phases"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_inspections" ADD CONSTRAINT "cw_inspections_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_invitations" ADD CONSTRAINT "cw_invitations_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_invitations" ADD CONSTRAINT "cw_invitations_invited_by_users_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_labour_entries" ADD CONSTRAINT "cw_labour_entries_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_labour_entries" ADD CONSTRAINT "cw_labour_entries_log_id_cw_daily_logs_id_fk" FOREIGN KEY ("log_id") REFERENCES "public"."cw_daily_logs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_messages" ADD CONSTRAINT "cw_messages_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_messages" ADD CONSTRAINT "cw_messages_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_messages" ADD CONSTRAINT "cw_messages_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_notifications" ADD CONSTRAINT "cw_notifications_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_notifications" ADD CONSTRAINT "cw_notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_payments" ADD CONSTRAINT "cw_payments_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_payments" ADD CONSTRAINT "cw_payments_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_payments" ADD CONSTRAINT "cw_payments_invoice_id_cw_supplier_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."cw_supplier_invoices"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_payments" ADD CONSTRAINT "cw_payments_certificate_id_cw_certificates_id_fk" FOREIGN KEY ("certificate_id") REFERENCES "public"."cw_certificates"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_payments" ADD CONSTRAINT "cw_payments_retention_release_id_cw_retention_releases_id_fk" FOREIGN KEY ("retention_release_id") REFERENCES "public"."cw_retention_releases"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_payments" ADD CONSTRAINT "cw_payments_recorded_by_users_id_fk" FOREIGN KEY ("recorded_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_project_members" ADD CONSTRAINT "cw_project_members_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_project_members" ADD CONSTRAINT "cw_project_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_project_members" ADD CONSTRAINT "cw_project_members_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_project_phases" ADD CONSTRAINT "cw_project_phases_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_project_phases" ADD CONSTRAINT "cw_project_phases_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_projects" ADD CONSTRAINT "cw_projects_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_projects" ADD CONSTRAINT "cw_projects_client_user_id_users_id_fk" FOREIGN KEY ("client_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_projects" ADD CONSTRAINT "cw_projects_project_manager_id_users_id_fk" FOREIGN KEY ("project_manager_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_projects" ADD CONSTRAINT "cw_projects_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_purchase_order_items" ADD CONSTRAINT "cw_purchase_order_items_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_purchase_order_items" ADD CONSTRAINT "cw_purchase_order_items_po_id_cw_purchase_orders_id_fk" FOREIGN KEY ("po_id") REFERENCES "public"."cw_purchase_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_purchase_orders" ADD CONSTRAINT "cw_purchase_orders_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_purchase_orders" ADD CONSTRAINT "cw_purchase_orders_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_purchase_orders" ADD CONSTRAINT "cw_purchase_orders_supplier_id_cw_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."cw_suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_purchase_orders" ADD CONSTRAINT "cw_purchase_orders_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_purchase_orders" ADD CONSTRAINT "cw_purchase_orders_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_retention_releases" ADD CONSTRAINT "cw_retention_releases_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_retention_releases" ADD CONSTRAINT "cw_retention_releases_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_retention_releases" ADD CONSTRAINT "cw_retention_releases_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_retention_releases" ADD CONSTRAINT "cw_retention_releases_certified_by_users_id_fk" FOREIGN KEY ("certified_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_risks" ADD CONSTRAINT "cw_risks_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_risks" ADD CONSTRAINT "cw_risks_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_risks" ADD CONSTRAINT "cw_risks_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_risks" ADD CONSTRAINT "cw_risks_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_site_deliveries" ADD CONSTRAINT "cw_site_deliveries_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_site_deliveries" ADD CONSTRAINT "cw_site_deliveries_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_site_deliveries" ADD CONSTRAINT "cw_site_deliveries_received_by_users_id_fk" FOREIGN KEY ("received_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_snags" ADD CONSTRAINT "cw_snags_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_snags" ADD CONSTRAINT "cw_snags_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_snags" ADD CONSTRAINT "cw_snags_assignee_id_users_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_snags" ADD CONSTRAINT "cw_snags_phase_id_cw_project_phases_id_fk" FOREIGN KEY ("phase_id") REFERENCES "public"."cw_project_phases"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_snags" ADD CONSTRAINT "cw_snags_raised_by_users_id_fk" FOREIGN KEY ("raised_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_snags" ADD CONSTRAINT "cw_snags_closed_by_users_id_fk" FOREIGN KEY ("closed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_supplier_invoices" ADD CONSTRAINT "cw_supplier_invoices_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_supplier_invoices" ADD CONSTRAINT "cw_supplier_invoices_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_supplier_invoices" ADD CONSTRAINT "cw_supplier_invoices_supplier_id_cw_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."cw_suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_supplier_invoices" ADD CONSTRAINT "cw_supplier_invoices_po_id_cw_purchase_orders_id_fk" FOREIGN KEY ("po_id") REFERENCES "public"."cw_purchase_orders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_supplier_invoices" ADD CONSTRAINT "cw_supplier_invoices_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_supplier_invoices" ADD CONSTRAINT "cw_supplier_invoices_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_suppliers" ADD CONSTRAINT "cw_suppliers_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_task_comments" ADD CONSTRAINT "cw_task_comments_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_task_comments" ADD CONSTRAINT "cw_task_comments_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_task_comments" ADD CONSTRAINT "cw_task_comments_task_id_cw_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."cw_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_task_comments" ADD CONSTRAINT "cw_task_comments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_task_dependencies" ADD CONSTRAINT "cw_task_dependencies_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_task_dependencies" ADD CONSTRAINT "cw_task_dependencies_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_task_dependencies" ADD CONSTRAINT "cw_task_dependencies_predecessor_id_cw_tasks_id_fk" FOREIGN KEY ("predecessor_id") REFERENCES "public"."cw_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_task_dependencies" ADD CONSTRAINT "cw_task_dependencies_successor_id_cw_tasks_id_fk" FOREIGN KEY ("successor_id") REFERENCES "public"."cw_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_tasks" ADD CONSTRAINT "cw_tasks_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_tasks" ADD CONSTRAINT "cw_tasks_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_tasks" ADD CONSTRAINT "cw_tasks_phase_id_cw_project_phases_id_fk" FOREIGN KEY ("phase_id") REFERENCES "public"."cw_project_phases"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_tasks" ADD CONSTRAINT "cw_tasks_assignee_id_users_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_tasks" ADD CONSTRAINT "cw_tasks_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_variation_comments" ADD CONSTRAINT "cw_variation_comments_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_variation_comments" ADD CONSTRAINT "cw_variation_comments_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_variation_comments" ADD CONSTRAINT "cw_variation_comments_variation_id_cw_variations_id_fk" FOREIGN KEY ("variation_id") REFERENCES "public"."cw_variations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_variation_comments" ADD CONSTRAINT "cw_variation_comments_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_variations" ADD CONSTRAINT "cw_variations_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_variations" ADD CONSTRAINT "cw_variations_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_variations" ADD CONSTRAINT "cw_variations_requested_by_users_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_variations" ADD CONSTRAINT "cw_variations_decided_by_users_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "cw_ai_runs_org_idx" ON "cw_ai_runs" USING btree ("organization_id","created_at");--> statement-breakpoint
CREATE INDEX "cw_attachments_entity_idx" ON "cw_attachments" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE UNIQUE INDEX "cw_attachments_unique" ON "cw_attachments" USING btree ("entity_type","entity_id","file_id");--> statement-breakpoint
CREATE INDEX "cw_audit_logs_org_idx" ON "cw_audit_logs" USING btree ("organization_id","created_at");--> statement-breakpoint
CREATE INDEX "cw_boq_project_idx" ON "cw_boq_items" USING btree ("project_id","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "cw_budget_lines_unique" ON "cw_budget_lines" USING btree ("project_id","category");--> statement-breakpoint
CREATE UNIQUE INDEX "cw_certificate_lines_unique" ON "cw_certificate_lines" USING btree ("certificate_id","boq_item_id");--> statement-breakpoint
CREATE UNIQUE INDEX "cw_certificates_number_unique" ON "cw_certificates" USING btree ("project_id","number");--> statement-breakpoint
CREATE UNIQUE INDEX "cw_daily_logs_day_unique" ON "cw_daily_logs" USING btree ("project_id","log_date");--> statement-breakpoint
CREATE UNIQUE INDEX "cw_document_versions_unique" ON "cw_document_versions" USING btree ("document_id","version");--> statement-breakpoint
CREATE INDEX "cw_documents_project_idx" ON "cw_documents" USING btree ("project_id","category");--> statement-breakpoint
CREATE INDEX "cw_equipment_log_idx" ON "cw_equipment_entries" USING btree ("log_id");--> statement-breakpoint
CREATE INDEX "cw_files_project_idx" ON "cw_files" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "cw_inspections_project_idx" ON "cw_inspections" USING btree ("project_id","scheduled_date");--> statement-breakpoint
CREATE INDEX "cw_invitations_org_idx" ON "cw_invitations" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "cw_labour_log_idx" ON "cw_labour_entries" USING btree ("log_id");--> statement-breakpoint
CREATE INDEX "cw_messages_channel_idx" ON "cw_messages" USING btree ("project_id","channel","id");--> statement-breakpoint
CREATE INDEX "cw_notifications_user_idx" ON "cw_notifications" USING btree ("user_id","read_at","created_at");--> statement-breakpoint
CREATE INDEX "cw_payments_project_idx" ON "cw_payments" USING btree ("project_id","paid_on");--> statement-breakpoint
CREATE UNIQUE INDEX "cw_payments_reference_unique" ON "cw_payments" USING btree ("organization_id","method","reference");--> statement-breakpoint
CREATE INDEX "cw_project_members_user_idx" ON "cw_project_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "cw_project_phases_project_idx" ON "cw_project_phases" USING btree ("project_id","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "cw_projects_org_code_uq" ON "cw_projects" USING btree ("organization_id","code");--> statement-breakpoint
CREATE INDEX "cw_projects_org_idx" ON "cw_projects" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "cw_po_items_po_idx" ON "cw_purchase_order_items" USING btree ("po_id");--> statement-breakpoint
CREATE UNIQUE INDEX "cw_po_number_unique" ON "cw_purchase_orders" USING btree ("project_id","number");--> statement-breakpoint
CREATE INDEX "cw_po_project_idx" ON "cw_purchase_orders" USING btree ("project_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "cw_retention_releases_number_unique" ON "cw_retention_releases" USING btree ("project_id","number");--> statement-breakpoint
CREATE INDEX "cw_risks_project_idx" ON "cw_risks" USING btree ("project_id","status");--> statement-breakpoint
CREATE INDEX "cw_deliveries_project_idx" ON "cw_site_deliveries" USING btree ("project_id","delivery_date");--> statement-breakpoint
CREATE UNIQUE INDEX "cw_snags_number_unique" ON "cw_snags" USING btree ("project_id","number");--> statement-breakpoint
CREATE INDEX "cw_snags_status_idx" ON "cw_snags" USING btree ("project_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "cw_supplier_invoice_unique" ON "cw_supplier_invoices" USING btree ("organization_id","supplier_id","invoice_no");--> statement-breakpoint
CREATE INDEX "cw_invoices_project_idx" ON "cw_supplier_invoices" USING btree ("project_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "cw_suppliers_name_unique" ON "cw_suppliers" USING btree ("organization_id","name");--> statement-breakpoint
CREATE INDEX "cw_task_comments_task_idx" ON "cw_task_comments" USING btree ("task_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "cw_task_deps_pair_uq" ON "cw_task_dependencies" USING btree ("predecessor_id","successor_id");--> statement-breakpoint
CREATE INDEX "cw_task_deps_project_idx" ON "cw_task_dependencies" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "cw_tasks_project_idx" ON "cw_tasks" USING btree ("project_id","status");--> statement-breakpoint
CREATE INDEX "cw_tasks_assignee_idx" ON "cw_tasks" USING btree ("assignee_id");--> statement-breakpoint
CREATE INDEX "cw_tasks_phase_idx" ON "cw_tasks" USING btree ("phase_id");--> statement-breakpoint
CREATE INDEX "cw_variation_comments_variation_idx" ON "cw_variation_comments" USING btree ("variation_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "cw_variations_number_unique" ON "cw_variations" USING btree ("project_id","number");