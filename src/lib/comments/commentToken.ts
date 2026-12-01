import { createHmac, timingSafeEqual } from 'crypto'

import { COMMENT_MESSAGES } from './validateComment'

export const COMMENT_MIN_AGE_MS = 3_000
export const COMMENT_MAX_AGE_MS = 2 * 60 * 60 * 1000

export function signCommentStartedAt(startedAt: number, secret: string): string {
  return createHmac('sha256', secret).update(`comment-form:${startedAt}`).digest('hex')
}

export function issueCommentToken(
  secret: string,
  now = Date.now(),
): { startedAt: number; token: string } {
  return {
    startedAt: now,
    token: signCommentStartedAt(now, secret),
  }
}

function tokensMatch(received: string, expected: string): boolean {
  const left = Buffer.from(received)
  const right = Buffer.from(expected)
  if (left.length === 0 || left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

export function verifyCommentToken(args: {
  startedAt: unknown
  token: unknown
  secret: string
  now?: number
}): { ok: true } | { ok: false; message: string } {
  const { secret, startedAt, token } = args
  const now = args.now ?? Date.now()

  if (
    !secret ||
    typeof token !== 'string' ||
    typeof startedAt !== 'number' ||
    !Number.isInteger(startedAt)
  ) {
    return { ok: false, message: COMMENT_MESSAGES.expired }
  }

  const age = now - startedAt
  if (!tokensMatch(token, signCommentStartedAt(startedAt, secret))) {
    return { ok: false, message: COMMENT_MESSAGES.expired }
  }
  if (age < COMMENT_MIN_AGE_MS) {
    return { ok: false, message: COMMENT_MESSAGES.fast }
  }
  if (age > COMMENT_MAX_AGE_MS) {
    return { ok: false, message: COMMENT_MESSAGES.expired }
  }

  return { ok: true }
}
