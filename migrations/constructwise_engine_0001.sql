CREATE TABLE "cw_members" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"organization_id" integer NOT NULL,
	"role" varchar(30) NOT NULL,
	"job_title" varchar(100),
	"company_name" varchar(150),
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cw_org_profiles" (
	"organization_id" integer PRIMARY KEY NOT NULL,
	"org_type" varchar(20) DEFAULT 'contractor' NOT NULL,
	"nca_registration_no" varchar(60),
	"nca_category" varchar(10),
	"kra_pin" varchar(20),
	"county" varchar(60),
	"phone" varchar(30),
	"logo_url" varchar,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cw_members" ADD CONSTRAINT "cw_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_members" ADD CONSTRAINT "cw_members_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cw_org_profiles" ADD CONSTRAINT "cw_org_profiles_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "cw_members_org_idx" ON "cw_members" USING btree ("organization_id");