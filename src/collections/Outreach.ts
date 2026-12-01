import type { CollectionConfig } from 'payload'

import { authenticated } from '@/access/authenticated'

export const Outreach: CollectionConfig = {
  slug: 'outreach',
  labels: {
    singular: 'Outreach entry',
    plural: 'Outreach',
  },
  access: {
    create: authenticated,
    delete: authenticated,
    read: authenticated,
    update: authenticated,
  },
  admin: {
    defaultColumns: ['platform', 'date', 'shortTitle', 'postedUrl', 'linkedPost'],
    useAsTitle: 'postedUrl',
    description: 'Off-page posts logged by hand. This is not Search Console data.',
  },
  fields: [
    {
      name: 'platform',
      type: 'select',
      required: true,
      options: [
        { label: 'Tumblr', value: 'tumblr' },
        { label: 'Forum discussion', value: 'forum' },
        { label: 'Pinterest', value: 'pinterest' },
        { label: 'LinkedIn', value: 'linkedin' },
        { label: 'Facebook', value: 'facebook' },
        { label: 'Instagram', value: 'instagram' },
        { label: 'YouTube', value: 'youtube' },
        { label: 'Other', value: 'other' },
      ],
    },
    {
      name: 'date',
      type: 'date',
      required: true,
      admin: {
        date: {
          pickerAppearance: 'dayOnly',
        },
      },
    },
    {
      name: 'linkedPost',
      type: 'relationship',
      relationTo: 'posts',
      label: 'Linked blog',
    },
    {
      name: 'shortTitle',
      type: 'text',
      label: 'Short title',
    },
    {
      name: 'ourPage',
      type: 'text',
      label: 'Our page',
    },
    {
      name: 'postedUrl',
      type: 'text',
      required: true,
      label: 'Posted URL',
    },
    {
      name: 'notes',
      type: 'textarea',
    },
  ],
}
