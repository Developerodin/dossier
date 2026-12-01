import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "posts_populated_authors" ADD COLUMN IF NOT EXISTS "slug" varchar;
    ALTER TABLE "posts_populated_authors" ADD COLUMN IF NOT EXISTS "role" varchar;
    ALTER TABLE "posts_populated_authors" ADD COLUMN IF NOT EXISTS "bio" varchar;

    CREATE TABLE IF NOT EXISTS "posts_populated_authors_profile_urls" (
      "_order" integer NOT NULL,
      "_parent_id" varchar NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "url" varchar
    );

    DO $$ BEGIN
      ALTER TABLE "posts_populated_authors_profile_urls"
        ADD CONSTRAINT "posts_populated_authors_profile_urls_parent_id_fk"
        FOREIGN KEY ("_parent_id") REFERENCES "public"."posts_populated_authors"("id")
        ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    CREATE INDEX IF NOT EXISTS "posts_populated_authors_profile_urls_order_idx"
      ON "posts_populated_authors_profile_urls" USING btree ("_order");
    CREATE INDEX IF NOT EXISTS "posts_populated_authors_profile_urls_parent_id_idx"
      ON "posts_populated_authors_profile_urls" USING btree ("_parent_id");

    ALTER TABLE "_posts_v_version_populated_authors" ADD COLUMN IF NOT EXISTS "slug" varchar;
    ALTER TABLE "_posts_v_version_populated_authors" ADD COLUMN IF NOT EXISTS "role" varchar;
    ALTER TABLE "_posts_v_version_populated_authors" ADD COLUMN IF NOT EXISTS "bio" varchar;

    CREATE TABLE IF NOT EXISTS "_posts_v_version_populated_authors_profile_urls" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" serial PRIMARY KEY NOT NULL,
      "_uuid" varchar,
      "url" varchar
    );

    DO $$ BEGIN
      ALTER TABLE "_posts_v_version_populated_authors_profile_urls"
        ADD CONSTRAINT "_posts_v_version_populated_authors_profile_urls_parent_id_fk"
        FOREIGN KEY ("_parent_id") REFERENCES "public"."_posts_v_version_populated_authors"("id")
        ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    CREATE INDEX IF NOT EXISTS "_posts_v_version_populated_authors_profile_urls_order_idx"
      ON "_posts_v_version_populated_authors_profile_urls" USING btree ("_order");
    CREATE INDEX IF NOT EXISTS "_posts_v_version_populated_authors_profile_urls_parent_id_idx"
      ON "_posts_v_version_populated_authors_profile_urls" USING btree ("_parent_id");

    ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "role" varchar;
    ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "bio" varchar;
    ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "generate_slug" boolean DEFAULT true;
    ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "slug" varchar;

    CREATE UNIQUE INDEX IF NOT EXISTS "users_slug_idx" ON "users" USING btree ("slug");

    CREATE TABLE IF NOT EXISTS "users_profile_urls" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "url" varchar
    );

    DO $$ BEGIN
      ALTER TABLE "users_profile_urls"
        ADD CONSTRAINT "users_profile_urls_parent_id_fk"
        FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id")
        ON DELETE cascade ON UPDATE no action;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    CREATE INDEX IF NOT EXISTS "users_profile_urls_order_idx"
      ON "users_profile_urls" USING btree ("_order");
    CREATE INDEX IF NOT EXISTS "users_profile_urls_parent_id_idx"
      ON "users_profile_urls" USING btree ("_parent_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS "users_profile_urls" CASCADE;
    DROP INDEX IF EXISTS "users_slug_idx";
    ALTER TABLE "users" DROP COLUMN IF EXISTS "slug";
    ALTER TABLE "users" DROP COLUMN IF EXISTS "generate_slug";
    ALTER TABLE "users" DROP COLUMN IF EXISTS "bio";
    ALTER TABLE "users" DROP COLUMN IF EXISTS "role";

    DROP TABLE IF EXISTS "_posts_v_version_populated_authors_profile_urls" CASCADE;
    ALTER TABLE "_posts_v_version_populated_authors" DROP COLUMN IF EXISTS "bio";
    ALTER TABLE "_posts_v_version_populated_authors" DROP COLUMN IF EXISTS "role";
    ALTER TABLE "_posts_v_version_populated_authors" DROP COLUMN IF EXISTS "slug";

    DROP TABLE IF EXISTS "posts_populated_authors_profile_urls" CASCADE;
    ALTER TABLE "posts_populated_authors" DROP COLUMN IF EXISTS "bio";
    ALTER TABLE "posts_populated_authors" DROP COLUMN IF EXISTS "role";
    ALTER TABLE "posts_populated_authors" DROP COLUMN IF EXISTS "slug";
  `)
}
