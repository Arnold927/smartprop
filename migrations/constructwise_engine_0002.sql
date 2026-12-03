-- ConstructWise engine migration 0002_units_and_handover (generated; same SQL the engine applies in standalone use).
-- Requires the host's users(id uuid) and organizations(id serial) tables. Safe to run once; SmartProp's runner records it.
CREATE TABLE "cw_project_units" (
	"id" serial PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"label" varchar(50) NOT NULL,
	"unit_type" varchar(20) DEFAULT 'apartment' NOT NULL,
	"floor" varchar(30),
	"bedrooms" integer,
	"size_sqm" numeric(9, 2),
	"target_rent" numeric(12, 2),
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

ALTER TABLE "cw_projects" ADD COLUMN "property_id" integer;
ALTER TABLE "cw_projects" ADD COLUMN "handed_over_at" timestamp;
ALTER TABLE "cw_projects" ADD COLUMN "handed_over_by" uuid;
ALTER TABLE "cw_snags" ADD COLUMN "external_ref" varchar(60);
ALTER TABLE "cw_project_units" ADD CONSTRAINT "cw_project_units_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "cw_project_units" ADD CONSTRAINT "cw_project_units_project_id_cw_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."cw_projects"("id") ON DELETE cascade ON UPDATE no action;
CREATE UNIQUE INDEX "cw_project_units_label_uq" ON "cw_project_units" USING btree ("project_id",lower("label"));
CREATE INDEX "cw_project_units_project_idx" ON "cw_project_units" USING btree ("project_id","sort_order");
CREATE UNIQUE INDEX "cw_snags_external_ref_unique" ON "cw_snags" USING btree ("project_id","external_ref");