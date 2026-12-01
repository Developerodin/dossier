import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_outreach_platform" AS ENUM(
      'tumblr',
      'forum',
      'pinterest',
      'linkedin',
      'facebook',
      'instagram',
      'youtube',
      'other'
    );

    CREATE TABLE "outreach" (
      "id" serial PRIMARY KEY NOT NULL,
      "platform" "enum_outreach_platform" NOT NULL,
      "date" timestamp(3) with time zone NOT NULL,
      "linked_post_id" integer,
      "posted_url" varchar NOT NULL,
      "notes" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    ALTER TABLE "outreach" ADD CONSTRAINT "outreach_linked_post_id_posts_id_fk"
      FOREIGN KEY ("linked_post_id") REFERENCES "public"."posts"("id")
      ON DELETE set null ON UPDATE no action;

    CREATE INDEX "outreach_linked_post_idx" ON "outreach" USING btree ("linked_post_id");
    CREATE INDEX "outreach_updated_at_idx" ON "outreach" USING btree ("updated_at");
    CREATE INDEX "outreach_created_at_idx" ON "outreach" USING btree ("created_at");

    CREATE TABLE "gsc_reports" (
      "id" serial PRIMARY KEY NOT NULL,
      "cache_key" varchar NOT NULL,
      "property" varchar NOT NULL,
      "fetched_at" timestamp(3) with time zone NOT NULL,
      "report" jsonb NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE UNIQUE INDEX "gsc_reports_cache_key_idx" ON "gsc_reports" USING btree ("cache_key");
    CREATE INDEX "gsc_reports_property_idx" ON "gsc_reports" USING btree ("property");
    CREATE INDEX "gsc_reports_updated_at_idx" ON "gsc_reports" USING btree ("updated_at");
    CREATE INDEX "gsc_reports_created_at_idx" ON "gsc_reports" USING btree ("created_at");

    CREATE TABLE "seo_settings" (
      "id" serial PRIMARY KEY NOT NULL,
      "show_search_console" boolean DEFAULT true,
      "show_top_articles" boolean DEFAULT true,
      "show_blog_count" boolean DEFAULT true,
      "show_keywords" boolean DEFAULT true,
      "show_json_ld" boolean DEFAULT true,
      "show_files" boolean DEFAULT true,
      "show_missing_seo" boolean DEFAULT true,
      "show_outreach" boolean DEFAULT true,
      "google_refresh_token" varchar,
      "google_connected" boolean DEFAULT false,
      "google_connected_at" timestamp(3) with time zone,
      "selected_property" varchar DEFAULT 'sc-domain:techdossier.org',
      "available_properties" jsonb,
      "last_fetch_at" timestamp(3) with time zone,
      "last_final_date" varchar,
      "last_connection_error" varchar,
      "file_check" jsonb,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    CREATE TABLE "posts_texts" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer NOT NULL,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "text" varchar
    );

    ALTER TABLE "posts_texts" ADD CONSTRAINT "posts_texts_parent_fk"
      FOREIGN KEY ("parent_id") REFERENCES "public"."posts"("id")
      ON DELETE cascade ON UPDATE no action;

    CREATE INDEX "posts_texts_order_parent" ON "posts_texts" USING btree ("order", "parent_id");

    CREATE TABLE "_posts_v_texts" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer NOT NULL,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "text" varchar
    );

    ALTER TABLE "_posts_v_texts" ADD CONSTRAINT "_posts_v_texts_parent_fk"
      FOREIGN KEY ("parent_id") REFERENCES "public"."_posts_v"("id")
      ON DELETE cascade ON UPDATE no action;

    CREATE INDEX "_posts_v_texts_order_parent" ON "_posts_v_texts" USING btree ("order", "parent_id");

    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "outreach_id" integer;
    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "gsc_reports_id" integer;

    ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_outreach_fk"
      FOREIGN KEY ("outreach_id") REFERENCES "public"."outreach"("id")
      ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_gsc_reports_fk"
      FOREIGN KEY ("gsc_reports_id") REFERENCES "public"."gsc_reports"("id")
      ON DELETE cascade ON UPDATE no action;

    CREATE INDEX "payload_locked_documents_rels_outreach_id_idx"
      ON "payload_locked_documents_rels" USING btree ("outreach_id");
    CREATE INDEX "payload_locked_documents_rels_gsc_reports_id_idx"
      ON "payload_locked_documents_rels" USING btree ("gsc_reports_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "payload_locked_documents_rels_gsc_reports_id_idx";
    DROP INDEX IF EXISTS "payload_locked_documents_rels_outreach_id_idx";
    ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_gsc_reports_fk";
    ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_outreach_fk";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "gsc_reports_id";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "outreach_id";

    DROP TABLE IF EXISTS "_posts_v_texts";
    DROP TABLE IF EXISTS "posts_texts";
    DROP TABLE IF EXISTS "seo_settings";
    DROP TABLE IF EXISTS "gsc_reports";
    DROP TABLE IF EXISTS "outreach";
    DROP TYPE IF EXISTS "public"."enum_outreach_platform";
  `)
}
