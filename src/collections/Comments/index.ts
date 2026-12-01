import type { Access, CollectionConfig, FieldAccess } from 'payload'

import { authenticated } from '@/access/authenticated'
import {
  forcePendingWithoutUser,
  revalidateComment,
  revalidateCommentDelete,
  sanitizeComment,
} from './hooks/revalidateComment'

const editorRead: FieldAccess = ({ req: { user } }) => Boolean(user)

const readComments: Access = ({ req: { user } }) => {
  if (user) return true
  return {
    status: {
      equals: 'approved',
    },
  }
}

const privateField = {
  access: {
    read: editorRead,
  },
}

export const Comments: CollectionConfig = {
  slug: 'comments',
  labels: {
    singular: 'Comment',
    plural: 'Comments',
  },
  access: {
    create: authenticated,
    delete: authenticated,
    read: readComments,
    update: authenticated,
  },
  admin: {
    defaultColumns: ['authorName', 'post', 'status', 'createdAt'],
    description:
      'New comments stay pending until you set status to Approved. Only approved comments appear on the post. Email and phone are never published.',
    useAsTitle: 'authorName',
  },
  fields: [
    {
      name: 'post',
      type: 'relationship',
      relationTo: 'posts',
      required: true,
      index: true,
      admin: {
        description: 'The article this comment belongs to.',
      },
    },
    {
      name: 'authorName',
      type: 'text',
      required: true,
      maxLength: 80,
      label: 'Name',
    },
    {
      name: 'body',
      type: 'textarea',
      required: true,
      maxLength: 2000,
      label: 'Comment',
    },
    {
      name: 'email',
      type: 'email',
      ...privateField,
      admin: {
        description: 'Private. Never shown on the site. Used only so editors can reach the commenter.',
      },
    },
    {
      name: 'phone',
      type: 'text',
      maxLength: 32,
      ...privateField,
      admin: {
        description: 'Private. Never shown on the site. Used only so editors can reach the commenter.',
      },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Approved', value: 'approved' },
        { label: 'Rejected', value: 'rejected' },
      ],
      admin: {
        position: 'sidebar',
        description:
          'Approved comments appear on the article. Pending and rejected comments stay hidden.',
      },
    },
    {
      name: 'ipHash',
      type: 'text',
      index: true,
      ...privateField,
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Hashed visitor address used for rate limits. Not shown on the site.',
      },
    },
  ],
  hooks: {
    beforeValidate: [sanitizeComment],
    beforeChange: [forcePendingWithoutUser],
    afterChange: [revalidateComment],
    afterDelete: [revalidateCommentDelete],
  },
  timestamps: true,
}
