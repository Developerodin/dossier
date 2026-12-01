import type { Payload } from 'payload'

import { dateLabel, monthLabel } from './dates'
import { SITE_ORIGIN } from './types'
import type { FileCheck, FileState, JsonLdIssue, KeywordPost, MissingSeoRow, MonthCount, OutreachRow } from './types'
import { PLATFORM_LABELS } from './types'

type AuditPost = {
  id: number
  title?: string | null
  slug?: string | null
  publishedAt?: string | null
  createdAt?: string | null
  excerpt?: string | null
  heroImage?: unknown
  authors?: unknown[] | null
  meta?: {
    title?: string | null
    description?: string | null
    image?: unknown
    keywordsUsed?: string[] | null
  } | null
}

type AuditPage = {
  id: number
  title?: string | null
  slug?: string | null
  meta?: {
    title?: string | null
    description?: string | null
    image?: unknown
  } | null
}

const publishedWhere = { _status: { equals: 'published' } }

const findPublished = async <T>(payload: Payload, collection: 'posts' | 'pages') => {
  const docs: T[] = []
  let page = 1
  while (page <= 30) {
    const result = await payload.find({
      collection,
      where: publishedWhere,
      depth: 0,
      limit: 100,
      page,
      overrideAccess: true,
      pagination: true,
    })
    docs.push(...(result.docs as T[]))
    if (!result.hasNextPage) break
    page += 1
  }
  return docs
}

const hasValue = (value: unknown) => {
  if (typeof value === 'string') return value.trim().length > 0
  return value != null && value !== ''
}

const missingMeta = (meta: AuditPost['meta']) => {
  const missing: string[] = []
  if (!hasValue(meta?.title)) missing.push('Meta title')
  if (!hasValue(meta?.description)) missing.push('Meta description')
  if (!hasValue(meta?.image)) missing.push('Meta image')
  return missing
}

export const blogCounts = (posts: AuditPost[]): MonthCount[] => {
  const counts = new Map<string, number>()
  for (const post of posts) {
    const raw = post.publishedAt || post.createdAt
    if (!raw) continue
    const month = raw.slice(0, 7)
    if (!/^\d{4}-\d{2}$/.test(month)) continue
    counts.set(month, (counts.get(month) || 0) + 1)
  }
  return [...counts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, count]) => ({ month, label: monthLabel(month), count }))
}

export const keywordLists = (posts: AuditPost[]) => {
  const withKeywords: KeywordPost[] = []
  const missing: KeywordPost[] = []
  for (const post of posts) {
    const keywords = (post.meta?.keywordsUsed || []).map((keyword) => keyword.trim()).filter(Boolean)
    const row = {
      id: post.id,
      title: post.title || 'Untitled',
      slug: post.slug || '',
      keywords,
    }
    if (keywords.length) withKeywords.push(row)
    else missing.push(row)
  }
  const byTitle = (a: KeywordPost, b: KeywordPost) => a.title.localeCompare(b.title)
  withKeywords.sort(byTitle)
  missing.sort(byTitle)
  return { keywords: withKeywords, keywordsMissing: missing }
}

export const jsonLdIssues = (posts: AuditPost[]): JsonLdIssue[] => {
  const issues: JsonLdIssue[] = []
  for (const post of posts) {
    const rowIssues: string[] = []
    const description = (post.meta?.description || post.excerpt || '').trim()
    if (!description) rowIssues.push('No description. The article schema omits it.')
    if (!hasValue(post.heroImage) && !hasValue(post.meta?.image)) {
      rowIssues.push('No article image. The schema falls back to the site image.')
    }
    if ((post.title || '').length > 110) {
      rowIssues.push('The headline is shortened to 110 characters in the article schema.')
    }
    if (!post.authors?.length) {
      rowIssues.push('No named author. The article schema uses the publication as the author.')
    }
    if (rowIssues.length && post.slug) {
      issues.push({
        id: post.id,
        title: post.title || 'Untitled',
        slug: post.slug,
        issues: rowIssues,
      })
    }
  }
  return issues
}

export const missingSeo = (posts: AuditPost[], pages: AuditPage[]): MissingSeoRow[] => {
  const rows: MissingSeoRow[] = []
  for (const post of posts) {
    const missing = missingMeta(post.meta)
    if (missing.length) {
      rows.push({
        collection: 'posts',
        id: post.id,
        title: post.title || 'Untitled',
        slug: post.slug || '',
        missing,
      })
    }
  }
  for (const page of pages) {
    const missing = missingMeta(page.meta)
    if (missing.length) {
      rows.push({
        collection: 'pages',
        id: page.id,
        title: page.title || 'Untitled',
        slug: page.slug || '',
        missing,
      })
    }
  }
  return rows
}

export const loadPublishedPosts = (payload: Payload) => findPublished<AuditPost>(payload, 'posts')

export const loadPublishedPages = (payload: Payload) => findPublished<AuditPage>(payload, 'pages')

export const loadOutreach = async (payload: Payload) => {
  const result = await payload.find({
    collection: 'outreach',
    depth: 1,
    limit: 20,
    sort: '-date',
    overrideAccess: true,
    pagination: true,
  })

  const rows: OutreachRow[] = result.docs.map((doc) => {
    const entry = doc as {
      id: number
      platform?: string | null
      date?: string | null
      postedUrl?: string | null
      notes?: string | null
      linkedPost?: { title?: string | null; slug?: string | null } | number | null
    }
    const linked = entry.linkedPost && typeof entry.linkedPost === 'object' ? entry.linkedPost : null
    const platform = entry.platform || 'other'
    return {
      id: entry.id,
      platform,
      platformLabel: PLATFORM_LABELS[platform] || platform,
      date: entry.date ? dateLabel(entry.date) : null,
      postedUrl: entry.postedUrl || '',
      notes: entry.notes || null,
      linkedTitle: linked?.title || null,
      linkedSlug: linked?.slug || null,
    }
  })

  return { total: result.totalDocs, rows }
}

const FILE_CHECKS: { path: string; accept: (body: string, contentType: string) => boolean }[] = [
  {
    path: '/robots.txt',
    accept: (body) => /user-agent\s*:/i.test(body) || /sitemap\s*:/i.test(body),
  },
  {
    path: '/sitemap.xml',
    accept: (body) => body.includes('<urlset') || body.includes('<sitemapindex'),
  },
  {
    path: '/llms.txt',
    accept: (body, contentType) =>
      body.trim().length > 20 && !/text\/html/i.test(contentType) && !/^\s*</.test(body),
  },
  {
    path: '/agents.md',
    accept: (body, contentType) =>
      body.trim().length > 20 && !/text\/html/i.test(contentType) && !/^\s*</.test(body),
  },
]

const checkFile = async (path: string, accept: (body: string, contentType: string) => boolean) => {
  const url = `${SITE_ORIGIN}${path}`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const response = await fetch(url, {
      redirect: 'manual',
      signal: controller.signal,
      headers: { 'User-Agent': 'dossier-seo-dashboard' },
    })
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location')
      return {
        path,
        url,
        state: 'redirected' as FileState,
        detail: location
          ? `HTTP ${response.status} to ${location}. A redirect is not counted as present.`
          : `HTTP ${response.status}. A redirect is not counted as present.`,
      }
    }
    if (response.status === 404) {
      return { path, url, state: 'missing' as FileState, detail: 'HTTP 404.' }
    }
    if (response.status !== 200) {
      return {
        path,
        url,
        state: 'unexpected' as FileState,
        detail: `HTTP ${response.status}.`,
      }
    }
    const body = (await response.text()).slice(0, 20000)
    const contentType = response.headers.get('content-type') || ''
    if (accept(body, contentType)) {
      return { path, url, state: 'present' as FileState, detail: 'HTTP 200.' }
    }
    return {
      path,
      url,
      state: 'unexpected' as FileState,
      detail: 'HTTP 200, but the body is not the expected file.',
    }
  } catch {
    return {
      path,
      url,
      state: 'unreachable' as FileState,
      detail: 'The request did not complete. This is not the same as the file being missing.',
    }
  } finally {
    clearTimeout(timer)
  }
}

export const checkLiveFiles = async (): Promise<FileCheck[]> => {
  const results = await Promise.all(FILE_CHECKS.map((file) => checkFile(file.path, file.accept)))
  return results
}
