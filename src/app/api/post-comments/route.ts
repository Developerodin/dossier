import { getPayload } from 'payload'
import { NextResponse } from 'next/server'

import configPromise from '@payload-config'
import { issueCommentToken } from '@/lib/comments/commentToken'
import { submitComment } from '@/lib/comments/submitComment'
import { COMMENT_MESSAGES } from '@/lib/comments/validateComment'

export const dynamic = 'force-dynamic'

const noStore = { 'Cache-Control': 'no-store' }

function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown'
}

export async function GET() {
  const secret = process.env.PAYLOAD_SECRET || ''
  if (!secret) {
    return NextResponse.json(
      { ok: false, message: COMMENT_MESSAGES.generic },
      { status: 500, headers: noStore },
    )
  }

  return NextResponse.json(issueCommentToken(secret), { headers: noStore })
}

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { ok: false, message: COMMENT_MESSAGES.generic },
      { status: 400, headers: noStore },
    )
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json(
      { ok: false, message: COMMENT_MESSAGES.generic },
      { status: 400, headers: noStore },
    )
  }

  const record = body as Record<string, unknown>
  const payload = await getPayload({ config: configPromise })
  const result = await submitComment(payload, {
    postId: record.postId,
    authorName: record.authorName,
    email: record.email,
    phone: record.phone,
    body: record.body,
    commentTrap: record.commentTrap,
    startedAt: record.startedAt,
    token: record.token,
    ip: clientIp(request),
    origin: request.headers.get('origin'),
  })

  if (result.ok) {
    return NextResponse.json(
      { ok: true, message: result.message },
      { headers: noStore },
    )
  }

  return NextResponse.json(
    { ok: false, message: result.message },
    { status: result.status, headers: noStore },
  )
}
