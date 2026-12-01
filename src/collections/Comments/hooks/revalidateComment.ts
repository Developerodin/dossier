import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeChangeHook,
  CollectionBeforeValidateHook,
  PayloadRequest,
} from 'payload'

import { revalidatePath } from 'next/cache'

import { plainName, toPlainText } from '@/lib/comments/validateComment'

type CommentLike = {
  post?: unknown
  status?: string | null
}

const postIdFrom = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (value && typeof value === 'object' && 'id' in value) {
    const id = (value as { id: unknown }).id
    if (typeof id === 'number' && Number.isFinite(id)) return id
  }
  return null
}

async function revalidatePostForComment(
  req: PayloadRequest,
  postRef: unknown,
  context: { disableRevalidate?: boolean } | undefined,
) {
  if (context?.disableRevalidate) return

  const id = postIdFrom(postRef)
  if (id == null) return

  try {
    const post = await req.payload.findByID({
      collection: 'posts',
      id,
      depth: 0,
      overrideAccess: true,
      select: { slug: true },
      req,
    })
    if (!post.slug) return
    revalidatePath(`/posts/${post.slug}`)
  } catch (err) {
    req.payload.logger.error({ err, msg: 'Failed to revalidate comments for post' })
  }
}

export const sanitizeComment: CollectionBeforeValidateHook = ({ data }) => {
  if (!data) return data

  if (typeof data.authorName === 'string') data.authorName = plainName(data.authorName)
  if (typeof data.body === 'string') data.body = toPlainText(data.body)
  if (typeof data.email === 'string') {
    const email = data.email.trim().toLowerCase()
    data.email = email || null
  }
  if (typeof data.phone === 'string') {
    const phone = data.phone.trim()
    data.phone = phone || null
  }

  return data
}

export const forcePendingWithoutUser: CollectionBeforeChangeHook = ({ data, req }) => {
  if (!req.user && data) {
    return {
      ...data,
      status: 'pending',
    }
  }
  return data
}

const shouldRevalidate = (doc: CommentLike | undefined, previousDoc: CommentLike | undefined) => {
  return doc?.status === 'approved' || previousDoc?.status === 'approved'
}

export const revalidateComment: CollectionAfterChangeHook = async ({
  doc,
  previousDoc,
  req,
}) => {
  if (!shouldRevalidate(doc, previousDoc)) return doc

  await revalidatePostForComment(req, doc.post, req.context)
  if (postIdFrom(previousDoc?.post) !== postIdFrom(doc.post)) {
    await revalidatePostForComment(req, previousDoc?.post, req.context)
  }

  return doc
}

export const revalidateCommentDelete: CollectionAfterDeleteHook = async ({ doc, req }) => {
  if (doc?.status === 'approved') {
    await revalidatePostForComment(req, doc.post, req.context)
  }
  return doc
}
