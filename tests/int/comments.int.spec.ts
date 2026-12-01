import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { COMMENT_MAX_AGE_MS, issueCommentToken } from '@/lib/comments/commentToken'
import { submitComment, type SubmitCommentInput } from '@/lib/comments/submitComment'
import { COMMENT_MESSAGES } from '@/lib/comments/validateComment'
import { getServerSideURL } from '@/utilities/getURL'

let payload: Payload
const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const origin = getServerSideURL()
let publishedId = 0
let secondPostId = 0
let thirdPostId = 0
let draftId = 0
let editorId = 0

const content = {
  root: {
    type: 'root',
    children: [
      {
        type: 'paragraph',
        children: [
          {
            type: 'text',
            detail: 0,
            format: 0,
            mode: 'normal' as const,
            style: '',
            text: 'Comment integration test',
            version: 1,
          },
        ],
        direction: 'ltr' as const,
        format: '' as const,
        indent: 0,
        textFormat: 0,
        version: 1,
      },
    ],
    direction: 'ltr' as const,
    format: '' as const,
    indent: 0,
    version: 1,
  },
}

async function createArticle(slug: string, status: 'draft' | 'published') {
  return payload.create({
    collection: 'posts',
    draft: status === 'draft',
    context: { disableRevalidate: true },
    data: {
      title: slug,
      slug,
      _status: status,
      content,
    },
  })
}

function signedInput(
  postId: number,
  overrides: Partial<SubmitCommentInput> = {},
): SubmitCommentInput {
  const now = typeof overrides.now === 'number' ? overrides.now : Date.now()
  const startedAt = typeof overrides.startedAt === 'number' ? overrides.startedAt : now - 10_000
  const secret = process.env.PAYLOAD_SECRET || ''

  return {
    postId,
    authorName: `Ada ${stamp}`,
    email: `ada-${stamp}@example.com`,
    phone: '',
    body: `Thoughtful comment ${stamp} ${Math.random().toString(36).slice(2)}`,
    commentTrap: '',
    ip: `ip-${stamp}-${Math.random().toString(36).slice(2)}`,
    origin,
    ...overrides,
    startedAt,
    token:
      overrides.token === undefined
        ? issueCommentToken(secret, startedAt).token
        : String(overrides.token),
    now,
  }
}

describe('Moderated comments', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })

    const published = await createArticle(`comment-int-${stamp}-a`, 'published')
    const second = await createArticle(`comment-int-${stamp}-b`, 'published')
    const third = await createArticle(`comment-int-${stamp}-c`, 'published')
    const draft = await createArticle(`comment-int-${stamp}-draft`, 'draft')
    const editor = await payload.create({
      collection: 'users',
      context: { disableRevalidate: true },
      data: {
        email: `comments-int-${stamp}@example.com`,
        password: 'test-password-123',
        name: `Editor ${stamp}`,
      },
    })

    publishedId = published.id
    secondPostId = second.id
    thirdPostId = third.id
    draftId = draft.id
    editorId = editor.id
  }, 60_000)

  afterAll(async () => {
    await payload.delete({
      collection: 'comments',
      where: { authorName: { contains: stamp } },
      overrideAccess: true,
      context: { disableRevalidate: true },
    })
    await payload.delete({
      collection: 'posts',
      where: { slug: { contains: `comment-int-${stamp}` } },
      overrideAccess: true,
      context: { disableRevalidate: true },
    })
    if (editorId) {
      await payload.delete({
        collection: 'users',
        id: editorId,
        overrideAccess: true,
        context: { disableRevalidate: true },
      })
    }
  }, 60_000)

  it('rejects a comment with no name, no comment, or neither email nor phone', async () => {
    const missingName = await submitComment(
      payload,
      signedInput(publishedId, { authorName: '   ' }),
    )
    const missingBody = await submitComment(payload, signedInput(publishedId, { body: '  ' }))
    const missingContact = await submitComment(
      payload,
      signedInput(publishedId, { email: '', phone: '' }),
    )

    expect(missingName).toMatchObject({ ok: false, status: 400, message: COMMENT_MESSAGES.name })
    expect(missingBody).toMatchObject({ ok: false, status: 400, message: COMMENT_MESSAGES.comment })
    expect(missingContact).toMatchObject({
      ok: false,
      status: 400,
      message: COMMENT_MESSAGES.contact,
    })
  })

  it('accepts email only or phone only, and rejects malformed contact details', async () => {
    const emailOnly = await submitComment(
      payload,
      signedInput(publishedId, { email: 'Reader@Example.com', phone: '' }),
    )
    const phoneOnly = await submitComment(
      payload,
      signedInput(publishedId, { email: '', phone: '+1 (555) 010-1234' }),
    )
    const badEmail = await submitComment(
      payload,
      signedInput(publishedId, { email: 'not-an-email', phone: '' }),
    )
    const badPhone = await submitComment(
      payload,
      signedInput(publishedId, { email: '', phone: '12345' }),
    )

    expect(emailOnly).toMatchObject({ ok: true, stored: true })
    expect(phoneOnly).toMatchObject({ ok: true, stored: true })
    expect(badEmail).toMatchObject({ ok: false, status: 400, message: COMMENT_MESSAGES.email })
    expect(badPhone).toMatchObject({ ok: false, status: 400, message: COMMENT_MESSAGES.phone })

    const stored = await payload.find({
      collection: 'comments',
      overrideAccess: true,
      depth: 0,
      where: { email: { equals: `reader@example.com` } },
    })
    expect(stored.docs[0]?.email).toBe('reader@example.com')
    expect(stored.docs[0]?.status).toBe('pending')
  }, 20_000)

  it('accepts 100 words and rejects 101 words, extra length, and more than two links', async () => {
    const hundred = Array.from({ length: 100 }, (_, index) => `word${index}`).join(' ')
    const hundredOne = Array.from({ length: 101 }, (_, index) => `word${index}`).join(' ')

    const accepted = await submitComment(payload, signedInput(publishedId, { body: hundred }))
    const tooManyWords = await submitComment(
      payload,
      signedInput(publishedId, { body: hundredOne }),
    )
    const tooLong = await submitComment(
      payload,
      signedInput(publishedId, { body: 'a'.repeat(2001) }),
    )
    const tooManyLinks = await submitComment(
      payload,
      signedInput(publishedId, {
        body: 'See http://a.example and http://b.example and http://c.example today',
      }),
    )
    const twoLinks = await submitComment(
      payload,
      signedInput(publishedId, {
        body: 'See http://a.example and https://b.example today',
      }),
    )

    expect(accepted).toMatchObject({ ok: true, stored: true })
    expect(tooManyWords).toMatchObject({ ok: false, message: COMMENT_MESSAGES.words })
    expect(tooLong).toMatchObject({ ok: false, message: COMMENT_MESSAGES.length })
    expect(tooManyLinks).toMatchObject({ ok: false, message: COMMENT_MESSAGES.links })
    expect(twoLinks).toMatchObject({ ok: true, stored: true })
  }, 20_000)

  it('stores comment text with tags removed', async () => {
    const result = await submitComment(
      payload,
      signedInput(publishedId, {
        authorName: `<b>Ada ${stamp}</b>`,
        body: '<b>Hello</b> <script>alert(1)</script>',
      }),
    )

    expect(result).toMatchObject({ ok: true, stored: true })

    const stored = await payload.find({
      collection: 'comments',
      overrideAccess: true,
      depth: 0,
      limit: 1,
      sort: '-createdAt',
      where: {
        and: [{ post: { equals: publishedId } }, { body: { equals: 'Hello alert(1)' } }],
      },
    })

    expect(stored.docs[0]?.authorName).toBe(`Ada ${stamp}`)
    expect(stored.docs[0]?.body).toBe('Hello alert(1)')
  })

  it('drops a filled honeypot without saving', async () => {
    const authorName = `Trap ${stamp}`
    const result = await submitComment(
      payload,
      signedInput(publishedId, { authorName, commentTrap: 'https://spam.example' }),
    )

    expect(result).toMatchObject({ ok: true, stored: false, message: COMMENT_MESSAGES.received })

    const stored = await payload.find({
      collection: 'comments',
      overrideAccess: true,
      where: { authorName: { equals: authorName } },
    })
    expect(stored.docs).toHaveLength(0)
  })

  it('rejects a fast, expired, forged, or missing form token', async () => {
    const now = Date.now()
    const fast = await submitComment(
      payload,
      signedInput(publishedId, { now, startedAt: now - 500 }),
    )
    const expired = await submitComment(
      payload,
      signedInput(publishedId, { now, startedAt: now - COMMENT_MAX_AGE_MS - 5_000 }),
    )
    const forged = await submitComment(payload, signedInput(publishedId, { token: 'a'.repeat(64) }))
    const missing = await submitComment(payload, signedInput(publishedId, { token: '' }))

    expect(fast).toMatchObject({ ok: false, message: COMMENT_MESSAGES.fast })
    expect(expired).toMatchObject({ ok: false, message: COMMENT_MESSAGES.expired })
    expect(forged).toMatchObject({ ok: false, message: COMMENT_MESSAGES.expired })
    expect(missing).toMatchObject({ ok: false, message: COMMENT_MESSAGES.expired })
  })

  it('rejects another site and an unpublished post', async () => {
    const foreign = await submitComment(
      payload,
      signedInput(publishedId, { origin: 'https://evil.example' }),
    )
    const unpublished = await submitComment(payload, signedInput(draftId))
    const missingPost = await submitComment(payload, signedInput(999999999))

    expect(foreign).toMatchObject({ ok: false, status: 403, message: COMMENT_MESSAGES.origin })
    expect(unpublished).toMatchObject({ ok: false, message: COMMENT_MESSAGES.closed })
    expect(missingPost).toMatchObject({ ok: false, message: COMMENT_MESSAGES.closed })
  })

  it('limits repeat submissions from one visitor and rejects the same text twice', async () => {
    const ip = `rate-post-${stamp}`
    const first = await submitComment(payload, signedInput(publishedId, { ip }))
    const second = await submitComment(payload, signedInput(publishedId, { ip }))
    const third = await submitComment(payload, signedInput(publishedId, { ip }))

    expect(first).toMatchObject({ ok: true, stored: true })
    expect(second).toMatchObject({ ok: true, stored: true })
    expect(third).toMatchObject({ ok: false, status: 429, message: COMMENT_MESSAGES.ratePost })

    const duplicateIp = `duplicate-${stamp}`
    const body = `Same thought ${stamp}`
    const original = await submitComment(
      payload,
      signedInput(secondPostId, { ip: duplicateIp, body }),
    )
    const repeat = await submitComment(
      payload,
      signedInput(secondPostId, { ip: duplicateIp, body: body.toUpperCase() }),
    )
    expect(original).toMatchObject({ ok: true, stored: true })
    expect(repeat).toMatchObject({ ok: false, message: COMMENT_MESSAGES.duplicate })

    const globalIp = `rate-ip-${stamp}`
    const globalResults = []
    for (const postId of [publishedId, publishedId, secondPostId, secondPostId, thirdPostId]) {
      globalResults.push(await submitComment(payload, signedInput(postId, { ip: globalIp })))
    }
    const blocked = await submitComment(payload, signedInput(thirdPostId, { ip: globalIp }))

    expect(globalResults.every((result) => result.ok && result.stored)).toBe(true)
    expect(blocked).toMatchObject({ ok: false, status: 429, message: COMMENT_MESSAGES.rateIp })
  }, 45_000)

  it('keeps logged-out visitors from creating, reading private fields, or approving', async () => {
    const email = `private-${stamp}@example.com`
    const pending = await payload.create({
      collection: 'comments',
      overrideAccess: true,
      context: { disableRevalidate: true },
      data: {
        post: publishedId,
        authorName: `Pending ${stamp}`,
        body: 'Waiting for an editor.',
        email,
        phone: '5551234567',
        status: 'approved',
        ipHash: 'hash',
      },
    })

    expect(pending.status).toBe('pending')

    await expect(
      payload.create({
        collection: 'comments',
        overrideAccess: false,
        data: {
          post: publishedId,
          authorName: `Blocked ${stamp}`,
          body: 'Should not save.',
          email,
          status: 'pending',
        },
      }),
    ).rejects.toThrow()

    await expect(
      payload.update({
        collection: 'comments',
        id: pending.id,
        overrideAccess: false,
        data: { status: 'approved' },
      }),
    ).rejects.toThrow()

    const hidden = await payload.find({
      collection: 'comments',
      overrideAccess: false,
      depth: 0,
      where: { id: { equals: pending.id } },
    })
    expect(hidden.docs).toHaveLength(0)

    await expect(
      payload.findByID({
        collection: 'comments',
        id: pending.id,
        overrideAccess: false,
        depth: 0,
      }),
    ).rejects.toThrow()

    const editor = await payload.findByID({
      collection: 'users',
      id: editorId,
      overrideAccess: true,
    })

    const approved = await payload.update({
      collection: 'comments',
      id: pending.id,
      overrideAccess: false,
      user: editor,
      context: { disableRevalidate: true },
      data: { status: 'approved' },
    })
    expect(approved.status).toBe('approved')

    const visible = await payload.findByID({
      collection: 'comments',
      id: pending.id,
      overrideAccess: false,
      depth: 0,
    })

    expect(visible.authorName).toBe(`Pending ${stamp}`)
    expect(visible.body).toBe('Waiting for an editor.')
    expect(visible.email).toBeUndefined()
    expect(visible.phone).toBeUndefined()
    expect(visible.ipHash).toBeUndefined()
    expect(JSON.stringify(visible)).not.toContain(email)

    const asEditor = await payload.findByID({
      collection: 'comments',
      id: pending.id,
      overrideAccess: false,
      user: editor,
      depth: 0,
    })
    expect(asEditor.email).toBe(email)
    expect(asEditor.phone).toBe('5551234567')
  }, 30_000)

  it('removes comments when their post is deleted', async () => {
    const post = await createArticle(`comment-int-${stamp}-gone`, 'published')
    const comment = await payload.create({
      collection: 'comments',
      overrideAccess: true,
      data: {
        post: post.id,
        authorName: `Gone ${stamp}`,
        body: 'This should disappear with the article.',
        email: `gone-${stamp}@example.com`,
        status: 'pending',
      },
    })

    await payload.delete({
      collection: 'posts',
      id: post.id,
      overrideAccess: true,
      context: { disableRevalidate: true },
    })

    const left = await payload.find({
      collection: 'comments',
      overrideAccess: true,
      where: { id: { equals: comment.id } },
    })
    expect(left.docs).toHaveLength(0)
  }, 30_000)
})
