export const COMMENT_MAX_NAME = 80
export const COMMENT_MAX_WORDS = 100
export const COMMENT_MAX_CHARS = 2000
export const COMMENT_MAX_LINKS = 2

export const COMMENT_MESSAGES = {
  received: 'Thanks. Your comment is waiting for approval.',
  name: 'Enter your name.',
  nameLength: 'Name can be up to 80 characters.',
  comment: 'Enter a comment.',
  words: 'Comments can be up to 100 words.',
  length: 'Comment is too long.',
  contact: 'Enter an email or a phone number.',
  email: 'Enter a valid email address.',
  phone: 'Enter a valid phone number.',
  links: 'Please remove extra links and try again.',
  expired: 'This form expired. Refresh the page and try again.',
  fast: 'Please wait a moment before submitting.',
  origin: 'Comments can only be submitted from this site.',
  closed: 'This article is not open for comments.',
  ratePost: 'You have already submitted comments on this article. Please try again later.',
  rateIp: 'Too many comments from this network. Please try again later.',
  duplicate: 'You already submitted this comment.',
  generic: 'Something went wrong. Please try again.',
} as const

const LINK_PATTERN = /(?:https?:\/\/|www\.)[^\s<>"']+/gi
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type CommentFieldValue = {
  authorName: string
  email: string | null
  phone: string | null
  body: string
}

export type CommentFieldResult =
  | { ok: true; value: CommentFieldValue }
  | { ok: false; message: string }

export function toPlainText(value: string): string {
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function plainName(value: string): string {
  return toPlainText(value).replace(/\s+/g, ' ').trim()
}

export function countWords(value: string): number {
  const trimmed = value.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).length
}

export function countLinks(value: string): number {
  return value.match(LINK_PATTERN)?.length ?? 0
}

export function normalizeEmail(value: string): string | null {
  const email = value.trim().toLowerCase()
  if (!email) return null
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) return null
  return email
}

export function normalizePhone(value: string): string | null {
  const phone = value.trim()
  if (!phone) return null
  if (!/^\+?[\d\s().-]+$/.test(phone)) return null
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 7 || digits.length > 15) return null
  return phone
}

export function validateCommentFields(input: {
  authorName: string
  email: string
  phone: string
  body: string
}): CommentFieldResult {
  const authorName = plainName(input.authorName)
  const body = toPlainText(input.body)
  const emailInput = input.email.trim()
  const phoneInput = input.phone.trim()

  if (!authorName) return { ok: false, message: COMMENT_MESSAGES.name }
  if (authorName.length > COMMENT_MAX_NAME) {
    return { ok: false, message: COMMENT_MESSAGES.nameLength }
  }
  if (!body) return { ok: false, message: COMMENT_MESSAGES.comment }
  if (body.length > COMMENT_MAX_CHARS) return { ok: false, message: COMMENT_MESSAGES.length }
  if (countWords(body) > COMMENT_MAX_WORDS) return { ok: false, message: COMMENT_MESSAGES.words }
  if (countLinks(body) > COMMENT_MAX_LINKS) return { ok: false, message: COMMENT_MESSAGES.links }

  const email = emailInput ? normalizeEmail(emailInput) : null
  if (emailInput && !email) return { ok: false, message: COMMENT_MESSAGES.email }

  const phone = phoneInput ? normalizePhone(phoneInput) : null
  if (phoneInput && !phone) return { ok: false, message: COMMENT_MESSAGES.phone }

  if (!email && !phone) return { ok: false, message: COMMENT_MESSAGES.contact }

  return {
    ok: true,
    value: {
      authorName,
      email,
      phone,
      body,
    },
  }
}
