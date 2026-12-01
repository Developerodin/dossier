import type { CollectionConfig } from 'payload'

import { authenticated } from '@/access/authenticated'

export const GscReports: CollectionConfig = {
  slug: 'gsc-reports',
  labels: {
    singular: 'Search Console report',
    plural: 'Search Console reports',
  },
  access: {
    create: authenticated,
    delete: authenticated,
    read: authenticated,
    update: authenticated,
  },
  admin: {
    hidden: true,
  },
  fields: [
    {
      name: 'cacheKey',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'property',
      type: 'text',
      required: true,
      index: true,
    },
    {
      name: 'fetchedAt',
      type: 'date',
      required: true,
    },
    {
      name: 'report',
      type: 'json',
      required: true,
    },
  ],
}
