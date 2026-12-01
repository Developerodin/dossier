import { createHash } from 'crypto'

import type { Payload } from 'payload'

import { getServerSideURL } from '@/utilities/getURL'

import { verifyCommentToken } from './commentToken'
import { COMMENT_MESSAGES, validateCommentFields } from './validateComment'

const MAX_PER_HOUR = 5
const MAX_PER_POST_PER_HOUR = 2
const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS
const MAX_RAW_FIELD = 10_000

export type SubmitCommentInput = {
  postId: unknown
  authorName: unknown
  email: unknown
  phone: unknown
  body: unknown
  commentTrap: unknown
  startedAt: unknown
  token: unknown
  ip: string
  origin: string | null
  now?: number
}

export type SubmitCommentResult =
  | { ok: true; stored: boolean; message: string }
  | { ok: false; status: number; message: string }

const asString = (value: unknown): string => (typeof value === 'string' ? value : '')

const parsePostId = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) return value
  if (typeof value === 'string' && /^\d+$/.test(value)) {
    const parsed = Number(value)
    if (parsed > 0) return parsed
  }
  return null
}

const originAllowed = (origin: string | null): boolean => {
  if (!origin) return false
  const allowed = getServerSideURL().replace(/\/+$/, '').toLowerCase()
  return origin.replace(/\/+$/, '').toLowerCase() === allowed
}

export function hashCommentIp(ip: string, secret: string): string {
  return createHash('sha256').update(`${ip}|${secret}`).digest('hex')
}

export async function submitComment(
  payload: Payload,
  input: SubmitCommentInput,
): Promise<SubmitCommentResult> {
  const secret = process.env.PAYLOAD_SECRET || ''
  const now = input.now ?? Date.now()
  const rawFields = [input.authorName, input.email, input.phone, input.body, input.commentTrap]

  if (rawFields.some((value) => typeof value === 'string' && value.length > MAX_RAW_FIELD)) {
    return { ok: false, status: 400, message: COMMENT_MESSAGES.length }
  }

  if (!originAllowed(input.origin)) {
    return { ok: false, status: 403, message: COMMENT_MESSAGES.origin }
  }

  if (asString(input.commentTrap).trim()) {
    return { ok: true, stored: false, message: COMMENT_MESSAGES.received }
  }

  const tokenCheck = verifyCommentToken({
    startedAt: input.startedAt,
    token: input.token,
    secret,
    now,
  })
  if (!tokenCheck.ok) {
    return { ok: false, status: 400, message: tokenCheck.message }
  }

  const fields = validateCommentFields({
    authorName: asString(input.authorName),
    email: asString(input.email),
    phone: asString(input.phone),
    body: asString(input.body),
  })
  if (!fields.ok) {
    return { ok: false, status: 400, message: fields.message }
  }

  const postId = parsePostId(input.postId)
  if (postId == null) {
    return { ok: false, status: 400, message: COMMENT_MESSAGES.closed }
  }

  try {
    const post = await payload.findByID({
      collection: 'posts',
      id: postId,
      depth: 0,
      draft: false,
      overrideAccess: true,
    })
    if (post._status !== 'published') {
      return { ok: false, status: 400, message: COMMENT_MESSAGES.closed }
    }
  } catch {
    return { ok: false, status: 400, message: COMMENT_MESSAGES.closed }
  }

  const ipHash = hashCommentIp(input.ip || 'unknown', secret)
  const hourAgo = new Date(now - HOUR_MS).toISOString()

  const onThisPost = await payload.count({
    collection: 'comments',
    overrideAccess: true,
    where: {
      and: [
        { post: { equals: postId } },
        { ipHash: { equals: ipHash } },
        { createdAt: { greater_than: hourAgo } },
      ],
    },
  })
  const fromThisIp = await payload.count({
    collection: 'comments',
    overrideAccess: true,
    where: {
      and: [{ ipHash: { equals: ipHash } }, { createdAt: { greater_than: hourAgo } }],
    },
  })

  if (onThisPost.totalDocs >= MAX_PER_POST_PER_HOUR) {
    return { ok: false, status: 429, message: COMMENT_MESSAGES.ratePost }
  }
  if (fromThisIp.totalDocs >= MAX_PER_HOUR) {
    return { ok: false, status: 429, message: COMMENT_MESSAGES.rateIp }
  }

  const recent = await payload.find({
    collection: 'comments',
    depth: 0,
    limit: 50,
    overrideAccess: true,
    pagination: false,
    select: { body: true },
    where: {
      and: [
        { post: { equals: postId } },
        { ipHash: { equals: ipHash } },
        { createdAt: { greater_than: new Date(now - DAY_MS).toISOString() } },
      ],
    },
  })

  const normalizedBody = fields.value.body.toLowerCase()
  const duplicate = recent.docs.some(
    (doc) => doc.body?.trim().toLowerCase() === normalizedBody,
  )
  if (duplicate) {
    return { ok: false, status: 400, message: COMMENT_MESSAGES.duplicate }
  }

  try {
    await payload.create({
      collection: 'comments',
      depth: 0,
      overrideAccess: true,
      context: { disableRevalidate: true },
      data: {
        post: postId,
        authorName: fields.value.authorName,
        body: fields.value.body,
        email: fields.value.email,
        phone: fields.value.phone,
        status: 'pending',
        ipHash,
      },
    })
  } catch (err) {
    payload.logger.error({ err, msg: 'Failed to save comment' })
    return { ok: false, status: 500, message: COMMENT_MESSAGES.generic }
  }

  return { ok: true, stored: true, message: COMMENT_MESSAGES.received }
}
