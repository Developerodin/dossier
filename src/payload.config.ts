import { postgresAdapter } from '@payloadcms/db-postgres'
import sharp from 'sharp'
import path from 'path'
import { buildConfig, PayloadRequest } from 'payload'
import { fileURLToPath } from 'url'

import { Categories } from './collections/Categories'
import { Comments } from './collections/Comments'
import { GscReports } from './collections/GscReports'
import { Media } from './collections/Media'
import { Outreach } from './collections/Outreach'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { Users } from './collections/Users'
import { Footer } from './Footer/config'
import { Header } from './Header/config'
import { SeoSettings } from './globals/SeoSettings'
import { plugins } from './plugins'
import { defaultLexical } from '@/fields/defaultLexical'
import { getServerSideURL } from './utilities/getURL'
import { ensureRequiredForms } from './utilities/ensureRequiredForms'
import { resetHiddenFormSubmissionColumnPrefs } from './utilities/resetHiddenFormSubmissionColumnPrefs'
import { migrations } from './migrations'
import { SITE_NAME, SITE_OG_IMAGE_PATH } from './utilities/siteInfo'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    meta: {
      titleSuffix: `- ${SITE_NAME}`,
      description: `${SITE_NAME} admin`,
      icons: [
        {
          rel: 'icon',
          type: 'image/svg+xml',
          url: '/favicon.svg',
        },
        {
          rel: 'icon',
          sizes: '32x32',
          type: 'image/x-icon',
          url: '/favicon.ico',
        },
      ],
      defaultOGImageType: 'off',
      openGraph: {
        description: `${SITE_NAME} admin`,
        images: [{ alt: SITE_NAME, url: SITE_OG_IMAGE_PATH }],
        siteName: SITE_NAME,
        title: SITE_NAME,
      },
    },
    components: {
      afterNavLinks: ['@/components/admin/AfterNavLinks#AfterNavLinks'],
      graphics: {
        Icon: '@/components/admin/graphics/Icon#Icon',
        Logo: '@/components/admin/graphics/Logo#Logo',
      },
      views: {
        seoDashboard: {
          Component: '@/components/admin/seo/SeoDashboard#SeoDashboard',
          path: '/seo',
          exact: true,
          meta: {
            title: 'SEO',
            robots: { index: false, follow: false },
          },
        },
        seoManagement: {
          Component: '@/components/admin/seo/SeoManagement#SeoManagement',
          path: '/seo-management',
          exact: true,
          meta: {
            title: 'SEO management',
            robots: { index: false, follow: false },
          },
        },
      },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    user: Users.slug,
    livePreview: {
      breakpoints: [
        {
          label: 'Mobile',
          name: 'mobile',
          width: 375,
          height: 667,
        },
        {
          label: 'Tablet',
          name: 'tablet',
          width: 768,
          height: 1024,
        },
        {
          label: 'Desktop',
          name: 'desktop',
          width: 1440,
          height: 900,
        },
      ],
    },
  },
  // This config helps us configure global or default features that the other editors can inherit
  editor: defaultLexical,
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
    // Never push schema from production / CI builds.
    push: false,
    // Do NOT auto-run migrations during `next build` — a leftover batch=-1
    // "dev" marker makes Payload prompt interactively and hangs Vercel forever.
    // Run migrations manually when needed: `pnpm payload migrate`
    // To opt back in on CI: set PAYLOAD_RUN_PROD_MIGRATIONS=true
    ...(process.env.PAYLOAD_RUN_PROD_MIGRATIONS === 'true' ? { prodMigrations: migrations } : {}),
  }),
  collections: [Pages, Posts, Media, Categories, Users, Outreach, GscReports, Comments],
  i18n: {
    translations: {
      en: {
        general: {
          payloadSettings: 'Settings',
        },
      },
    },
  },
  cors: [getServerSideURL()].filter(Boolean),
  globals: [Header, Footer, SeoSettings],
  plugins,
  secret: process.env.PAYLOAD_SECRET,
  sharp,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  onInit: async (payload) => {
    try {
      await ensureRequiredForms(payload)
    } catch (err) {
      payload.logger.error({ err, msg: 'Failed to ensure required forms on init' })
    }

    try {
      await resetHiddenFormSubmissionColumnPrefs(payload)
    } catch (err) {
      payload.logger.error({
        err,
        msg: 'Failed to reset hidden Form Submissions column preferences on init',
      })
    }
  },
  jobs: {
    access: {
      run: ({ req }: { req: PayloadRequest }): boolean => {
        // Allow logged in users to execute this endpoint (default)
        if (req.user) return true

        const secret = process.env.CRON_SECRET
        if (!secret) return false

        // If there is no logged in user, then check
        // for the Vercel Cron secret to be present as an
        // Authorization header:
        const authHeader = req.headers.get('authorization')
        return authHeader === `Bearer ${secret}`
      },
    },
    tasks: [],
  },
})
