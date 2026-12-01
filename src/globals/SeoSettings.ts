import type { GlobalConfig } from 'payload'

import { authenticated } from '@/access/authenticated'

const section = (name: string, label: string) =>
  ({
    name,
    type: 'checkbox',
    label,
    defaultValue: true,
  }) as const

export const SeoSettings: GlobalConfig = {
  slug: 'seo-settings',
  label: 'SEO settings',
  access: {
    read: authenticated,
    update: authenticated,
  },
  admin: {
    hidden: true,
  },
  fields: [
    section('showSearchConsole', 'Search Console performance'),
    section('showTopArticles', 'Top performing articles'),
    section('showBlogCount', 'Blog count per month'),
    section('showKeywords', 'Keywords used in each blog'),
    section('showJsonLd', 'JSON-LD schema'),
    section('showFiles', 'robots, sitemap, llms.txt, agents.md'),
    section('showMissingSeo', 'SEO fields not filled'),
    section('showOutreach', 'Outreach'),
    {
      name: 'googleRefreshToken',
      type: 'text',
      access: {
        read: () => false,
        update: () => false,
      },
      admin: {
        hidden: true,
      },
    },
    {
      name: 'googleConnected',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        hidden: true,
        readOnly: true,
      },
    },
    {
      name: 'googleConnectedAt',
      type: 'date',
      admin: {
        hidden: true,
        readOnly: true,
      },
    },
    {
      name: 'selectedProperty',
      type: 'text',
      defaultValue: 'sc-domain:techdossier.org',
      admin: {
        hidden: true,
      },
    },
    {
      name: 'availableProperties',
      type: 'json',
      access: {
        read: () => false,
        update: () => false,
      },
      admin: {
        hidden: true,
      },
    },
    {
      name: 'lastFetchAt',
      type: 'date',
      admin: {
        hidden: true,
        readOnly: true,
      },
    },
    {
      name: 'lastFinalDate',
      type: 'text',
      admin: {
        hidden: true,
        readOnly: true,
      },
    },
    {
      name: 'lastConnectionError',
      type: 'textarea',
      admin: {
        hidden: true,
      },
    },
    {
      name: 'fileCheck',
      type: 'json',
      admin: {
        hidden: true,
      },
    },
  ],
}
