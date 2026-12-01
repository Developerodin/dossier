import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "outreach" ADD COLUMN IF NOT EXISTS "short_title" varchar;
    ALTER TABLE "outreach" ADD COLUMN IF NOT EXISTS "our_page" varchar;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "outreach" DROP COLUMN IF EXISTS "our_page";
    ALTER TABLE "outreach" DROP COLUMN IF EXISTS "short_title";
  `)
}
