import * as migration_20260803_073159_initial from './20260803_073159_initial'
import * as migration_20260804_185454_footer_newsletter_form from './20260804_185454_footer_newsletter_form'
import * as migration_20260811_080000_newspark_schema from './20260811_080000_newspark_schema'
import * as migration_20261130_120000_author_public_profiles from './20261130_120000_author_public_profiles'
import * as migration_20261130_170000_seo_dashboard from './20261130_170000_seo_dashboard'
import * as migration_20261130_180000_outreach_fields from './20261130_180000_outreach_fields'
import * as migration_20261201_140000_comments from './20261201_140000_comments'

export const migrations = [
  {
    up: migration_20260803_073159_initial.up,
    down: migration_20260803_073159_initial.down,
    name: '20260803_073159_initial',
  },
  {
    up: migration_20260804_185454_footer_newsletter_form.up,
    down: migration_20260804_185454_footer_newsletter_form.down,
    name: '20260804_185454_footer_newsletter_form',
  },
  {
    up: migration_20260811_080000_newspark_schema.up,
    down: migration_20260811_080000_newspark_schema.down,
    name: '20260811_080000_newspark_schema',
  },
  {
    up: migration_20261130_120000_author_public_profiles.up,
    down: migration_20261130_120000_author_public_profiles.down,
    name: '20261130_120000_author_public_profiles',
  },
  {
    up: migration_20261130_170000_seo_dashboard.up,
    down: migration_20261130_170000_seo_dashboard.down,
    name: '20261130_170000_seo_dashboard',
  },
  {
    up: migration_20261130_180000_outreach_fields.up,
    down: migration_20261130_180000_outreach_fields.down,
    name: '20261130_180000_outreach_fields',
  },
  {
    up: migration_20261201_140000_comments.up,
    down: migration_20261201_140000_comments.down,
    name: '20261201_140000_comments',
  },
]
