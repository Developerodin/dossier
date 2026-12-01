import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionConfig,
} from 'payload'

import { revalidatePath, revalidateTag } from 'next/cache'
import { slugField } from 'payload'

import { authenticated } from '../../access/authenticated'

const revalidateUser: CollectionAfterChangeHook = ({ doc, previousDoc, req: { context } }) => {
  if (context.disableRevalidate) return doc

  const slugs = [doc?.slug, previousDoc?.slug].filter(
    (slug): slug is string => typeof slug === 'string' && slug.length > 0,
  )

  for (const slug of new Set(slugs)) {
    revalidatePath(`/authors/${slug}`)
  }

  revalidateTag('pages-sitemap', 'max')
  return doc
}

const revalidateUserDelete: CollectionAfterDeleteHook = ({ doc, req: { context } }) => {
  if (context.disableRevalidate) return doc

  if (typeof doc?.slug === 'string' && doc.slug) {
    revalidatePath(`/authors/${doc.slug}`)
  }

  revalidateTag('pages-sitemap', 'max')
  return doc
}

export const Users: CollectionConfig = {
  slug: 'users',
  access: {
    admin: authenticated,
    create: authenticated,
    delete: authenticated,
    read: authenticated,
    update: authenticated,
  },
  admin: {
    defaultColumns: ['name', 'email'],
    useAsTitle: 'name',
  },
  auth: true,
  hooks: {
    afterChange: [revalidateUser],
    afterDelete: [revalidateUserDelete],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
    },
    {
      name: 'role',
      type: 'text',
      admin: {
        description: 'Public role, shown only on a profile that also has a bio.',
      },
    },
    {
      name: 'bio',
      type: 'textarea',
      admin: {
        description:
          'Public biography. A profile page is created only when this and a slug are set.',
      },
    },
    {
      name: 'profileUrls',
      type: 'array',
      labels: {
        singular: 'Profile URL',
        plural: 'Profile URLs',
      },
      admin: {
        description:
          'Public links such as a personal site or LinkedIn. Only absolute http(s) URLs are published.',
      },
      fields: [
        {
          name: 'url',
          type: 'text',
          required: true,
        },
      ],
    },
    slugField({
      useAsSlug: 'name',
      required: false,
      position: 'sidebar',
    }),
  ],
  timestamps: true,
}
