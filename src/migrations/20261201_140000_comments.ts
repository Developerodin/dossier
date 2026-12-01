import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_comments_status" AS ENUM('pending', 'approved', 'rejected');

    CREATE TABLE "comments" (
      "id" serial PRIMARY KEY NOT NULL,
      "post_id" integer NOT NULL,
      "author_name" varchar NOT NULL,
      "body" varchar NOT NULL,
      "email" varchar,
      "phone" varchar,
      "status" "enum_comments_status" DEFAULT 'pending' NOT NULL,
      "ip_hash" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    ALTER TABLE "comments" ADD CONSTRAINT "comments_post_id_posts_id_fk"
      FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id")
      ON DELETE set null ON UPDATE no action;

    CREATE INDEX "comments_post_idx" ON "comments" USING btree ("post_id");
    CREATE INDEX "comments_status_idx" ON "comments" USING btree ("status");
    CREATE INDEX "comments_ip_hash_idx" ON "comments" USING btree ("ip_hash");
    CREATE INDEX "comments_updated_at_idx" ON "comments" USING btree ("updated_at");
    CREATE INDEX "comments_created_at_idx" ON "comments" USING btree ("created_at");

    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "comments_id" integer;

    ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_comments_fk"
      FOREIGN KEY ("comments_id") REFERENCES "public"."comments"("id")
      ON DELETE cascade ON UPDATE no action;

    CREATE INDEX "payload_locked_documents_rels_comments_id_idx"
      ON "payload_locked_documents_rels" USING btree ("comments_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "payload_locked_documents_rels_comments_id_idx";
    ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_comments_fk";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "comments_id";

    DROP TABLE IF EXISTS "comments";
    DROP TYPE IF EXISTS "public"."enum_comments_status";
  `)
}
