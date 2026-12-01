import type { Payload } from 'payload'

import {
  blogCounts,
  checkLiveFiles,
  jsonLdIssues,
  keywordLists,
  loadOutreach,
  loadPublishedPages,
  loadPublishedPosts,
  missingSeo,
} from './audit'
import { addDays, eachDate, newestDate, requestedRange } from './dates'
import {
  GoogleApiError,
  listSitemaps,
  refreshAccessToken,
  searchAnalytics,
  type AnalyticsRow,
} from './google'
import { fileRefreshPlan, gscRefreshPlan } from './refreshPlan'
import { loadSettings, parseFileCheck, saveSettings, sectionVisibility } from './settings'
import {
  PAGE_ROW_LIMIT,
  PREFERRED_PROPERTY,
  TOP_ROW_LIMIT,
  type ArticleRow,
  type DashboardData,
  type DashboardRefresh,
  type DatePoint,
  type FileCheck,
  type GscReport,
  type MetricRow,
  type RangePreset,
  type SearchType,
  type SitemapRow,
  type Totals,
} from './types'

type StoredReport = Omit<GscReport, 'status' | 'message' | 'fetchedAt' | 'fromCache' | 'stale'>

const metric = (row: AnalyticsRow, label: string): MetricRow => ({
  label,
  clicks: row.clicks || 0,
  impressions: row.impressions || 0,
  ctr: row.ctr || 0,
  position: row.position || 0,
})

const datePoints = (rows: AnalyticsRow[]): DatePoint[] =>
  rows
    .filter((row) => row.keys?.[0])
    .map((row) => ({
      date: row.keys![0],
      clicks: row.clicks || 0,
      impressions: row.impressions || 0,
      ctr: row.impressions ? row.ctr || 0 : null,
      position: row.impressions ? (row.position ?? null) : null,
    }))

const fillDates = (start: string, end: string, rows: DatePoint[]): DatePoint[] => {
  const byDate = new Map(rows.map((row) => [row.date, row]))
  return eachDate(start, end).map((date) => {
    const row = byDate.get(date)
    if (row) return row
    return { date, clicks: 0, impressions: 0, ctr: null, position: null }
  })
}

const totalsFrom = (rows: AnalyticsRow[]): Totals | null => {
  const row = rows[0]
  if (!row) return null
  const impressions = row.impressions || 0
  return {
    clicks: row.clicks || 0,
    impressions,
    ctr: impressions ? row.ctr || 0 : 0,
    position: impressions ? row.position || 0 : 0,
  }
}

const postSlug = (url: string) => {
  try {
    const parsed = new URL(url)
    const parts = parsed.pathname.replace(/\/+$/, '').split('/')
    if (parts.length === 3 && parts[1] === 'posts' && parts[2]) {
      return decodeURIComponent(parts[2])
    }
  } catch {
    return null
  }
  return null
}

const articlesFromPages = async (payload: Payload, pages: MetricRow[]): Promise<ArticleRow[]> => {
  const slugs = pages
    .map((page) => postSlug(page.label))
    .filter((slug): slug is string => Boolean(slug))
  const titles = new Map<string, string>()
  if (slugs.length) {
    const found = await payload.find({
      collection: 'posts',
      where: { slug: { in: slugs } },
      depth: 0,
      limit: slugs.length,
      overrideAccess: true,
      pagination: false,
    })
    for (const doc of found.docs) {
      const post = doc as { slug?: string | null; title?: string | null }
      if (post.slug) titles.set(post.slug, post.title || post.slug)
    }
  }

  return pages
    .flatMap((page) => {
      const slug = postSlug(page.label)
      if (!slug) return []
      const row: ArticleRow = {
        title: titles.get(slug) || slug,
        slug,
        url: page.label,
        clicks: page.clicks,
        impressions: page.impressions,
        ctr: page.ctr,
        position: page.position,
      }
      return [row]
    })
    .slice(0, TOP_ROW_LIMIT)
}

const cacheKeyFor = (property: string, searchType: SearchType, start: string, end: string) =>
  `${property}|${searchType}|${start}|${end}`

const inflightGsc = new Map<string, Promise<GscReport>>()

export type DashboardMode =
  { kind: 'view' } | { kind: 'background'; force: boolean } | { kind: 'export' }

const noRefresh: DashboardRefresh = { gsc: false, files: false }

const readCache = async (payload: Payload, cacheKey: string) => {
  const found = await payload.find({
    collection: 'gsc-reports',
    where: { cacheKey: { equals: cacheKey } },
    depth: 0,
    limit: 1,
    overrideAccess: true,
    pagination: false,
  })
  return found.docs[0] as unknown as
    { id: number; fetchedAt?: string; report?: StoredReport } | undefined
}

const readLatestCache = async (payload: Payload, property: string, searchType: SearchType) => {
  const found = await payload.find({
    collection: 'gsc-reports',
    where: { property: { equals: property } },
    sort: '-fetchedAt',
    depth: 0,
    limit: 8,
    overrideAccess: true,
    pagination: false,
  })
  const docs = found.docs as unknown as { fetchedAt?: string; report?: StoredReport }[]
  return docs.find((doc) => doc.report?.searchType === searchType) || docs[0]
}

const writeCache = async (
  payload: Payload,
  cacheKey: string,
  property: string,
  report: StoredReport,
) => {
  const fetchedAt = new Date().toISOString()
  const existing = await readCache(payload, cacheKey)
  if (existing) {
    await payload.update({
      collection: 'gsc-reports',
      id: existing.id,
      data: { fetchedAt, report, property },
      overrideAccess: true,
    } as never)
  } else {
    await payload.create({
      collection: 'gsc-reports',
      data: { cacheKey, property, fetchedAt, report },
      overrideAccess: true,
    } as never)
  }
  return fetchedAt
}

const emptyReport = (
  property: string,
  searchType: SearchType,
  start: string,
  end: string,
  historyClamped: boolean,
): StoredReport => ({
  property,
  searchType,
  requestedStart: start,
  requestedEnd: end,
  finalThrough: null,
  unpublished: null,
  historyClamped,
  totals: null,
  byDate: [],
  queries: [],
  countries: [],
  devices: [],
  sitemaps: [],
  sitemapError: null,
  topArticles: [],
  highestClick: null,
  pageRowLimit: PAGE_ROW_LIMIT,
})

const queryRows = (
  token: string,
  property: string,
  searchType: SearchType,
  start: string,
  end: string,
  dimensions: string[] | undefined,
  rowLimit: number,
) =>
  searchAnalytics(token, property, {
    startDate: start,
    endDate: end,
    type: searchType,
    dimensions,
    rowLimit,
  })

const buildFresh = async (
  payload: Payload,
  token: string,
  property: string,
  searchType: SearchType,
  start: string,
  end: string,
  historyClamped: boolean,
): Promise<StoredReport> => {
  const report = emptyReport(property, searchType, start, end, historyClamped)

  const [dateRows, sitemapResult] = await Promise.all([
    queryRows(token, property, searchType, start, end, ['date'], 1000),
    listSitemaps(token, property).then(
      (rows) => ({ rows: rows as SitemapRow[], error: null as string | null }),
      (error: unknown) => ({
        rows: [] as SitemapRow[],
        error:
          error instanceof GoogleApiError
            ? `Search Console did not return the sitemap list (${error.status}). This is not the same as the file being missing.`
            : 'Search Console did not return the sitemap list. This is not the same as the file being missing.',
      }),
    ),
  ])

  report.sitemaps = sitemapResult.rows.filter((row) => row.path)
  report.sitemapError = sitemapResult.error

  const inRange = datePoints(dateRows).filter((row) => row.date >= start && row.date <= end)
  const finalThrough = newestDate(inRange.map((row) => row.date))

  if (!finalThrough) {
    const earliest = requestedRange('16m').requestedStart
    if (start > earliest) {
      const history = await queryRows(token, property, searchType, earliest, end, ['date'], 1000)
      report.finalThrough = newestDate(datePoints(history).map((row) => row.date))
    }
    return report
  }

  const clampedStart = start
  report.finalThrough = finalThrough
  report.unpublished = end > finalThrough ? { from: addDays(finalThrough, 1), to: end } : null
  report.byDate = fillDates(
    clampedStart,
    finalThrough,
    inRange.filter((row) => row.date <= finalThrough),
  )

  const [totalsRows, queries, countries, devices, pages] = await Promise.all([
    queryRows(token, property, searchType, clampedStart, finalThrough, undefined, 1),
    queryRows(token, property, searchType, clampedStart, finalThrough, ['query'], TOP_ROW_LIMIT),
    queryRows(token, property, searchType, clampedStart, finalThrough, ['country'], TOP_ROW_LIMIT),
    queryRows(token, property, searchType, clampedStart, finalThrough, ['device'], 10),
    queryRows(token, property, searchType, clampedStart, finalThrough, ['page'], PAGE_ROW_LIMIT),
  ])

  report.totals = totalsFrom(totalsRows)
  report.queries = queries.map((row) => metric(row, row.keys?.[0] || ''))
  report.countries = countries.map((row) => metric(row, row.keys?.[0] || ''))
  report.devices = devices.map((row) => metric(row, row.keys?.[0] || ''))
  const pageRows = pages.map((row) => metric(row, row.keys?.[0] || ''))
  const top = pageRows[0]
  if (top) {
    report.highestClick = {
      url: top.label,
      clicks: top.clicks,
      isArticle: Boolean(postSlug(top.label)),
    }
  }
  report.topArticles = await articlesFromPages(payload, pageRows)
  return report
}

const present = (
  stored: StoredReport,
  fetchedAt: string | null,
  extras: {
    fromCache: boolean
    stale: boolean
    message: string | null
    status?: GscReport['status']
  },
): GscReport => {
  const hasSeries = Boolean(stored.finalThrough && stored.byDate.length)
  let status: GscReport['status'] = extras.status || (hasSeries ? 'ready' : 'empty')
  if (extras.stale && hasSeries) status = 'stale'
  if (extras.stale && !hasSeries) status = 'error'

  let message = extras.message
  if (!message && status === 'empty') {
    message = stored.finalThrough
      ? `No final data from ${stored.requestedStart} to ${stored.requestedEnd}. The newest final date Search Console has returned is ${stored.finalThrough}.`
      : 'Search Console has not published performance data for this property yet. A new property can take about a week. This is not a report of zero clicks.'
  }
  if (!message && stored.unpublished && status !== 'error') {
    message = `Final data through ${stored.finalThrough} (Pacific Time). Google has not published final data for ${stored.unpublished.from} through ${stored.unpublished.to}. Those days are left off the chart.`
  } else if (!message && stored.finalThrough && (status === 'ready' || status === 'stale')) {
    message = `Final data through ${stored.finalThrough} (Pacific Time).`
  }
  if (stored.historyClamped) {
    const limitNote = `Search Console keeps about 16 months. This range starts at ${stored.requestedStart}.`
    message = message ? `${message} ${limitNote}` : limitNote
  }

  return {
    ...stored,
    status,
    message,
    fetchedAt,
    fromCache: extras.fromCache,
    stale: extras.stale,
  }
}

const cachedReport = (cached: { fetchedAt?: string; report?: StoredReport }): GscReport =>
  present(cached.report as StoredReport, cached.fetchedAt || null, {
    fromCache: true,
    stale: false,
    message: null,
  })

const failureReport = async (
  payload: Payload,
  property: string,
  searchType: SearchType,
  base: StoredReport,
  cached: { fetchedAt?: string; report?: StoredReport } | undefined,
  error: unknown,
): Promise<GscReport> => {
  const message =
    error instanceof GoogleApiError
      ? error.message
      : 'Search Console could not be reached. No new numbers were saved.'
  await saveSettings(payload, { lastConnectionError: message })
  const fallback = cached?.report ? cached : await readLatestCache(payload, property, searchType)
  if (fallback?.report) {
    const hasData = fallback.report.byDate.length > 0
    const staleMessage = hasData
      ? `${message} Numbers below are from the last successful fetch (${fallback.report.requestedStart} to ${fallback.report.requestedEnd}, ${fallback.report.searchType}) and are not updating.`
      : `${message} There is no stored performance data to show.`
    return present(fallback.report, fallback.fetchedAt || null, {
      fromCache: true,
      stale: true,
      message: staleMessage,
    })
  }
  return present(base, null, {
    fromCache: false,
    stale: true,
    status: 'error',
    message: `${message} There is no stored performance data to show.`,
  })
}

const fetchGsc = (
  payload: Payload,
  cacheKey: string,
  property: string,
  searchType: SearchType,
  start: string,
  end: string,
  historyClamped: boolean,
  refreshToken: string,
  previousFinal: string,
) => {
  const current = inflightGsc.get(cacheKey)
  if (current) return current
  const promise = (async () => {
    const token = await refreshAccessToken(refreshToken)
    const stored = await buildFresh(
      payload,
      token,
      property,
      searchType,
      start,
      end,
      historyClamped,
    )
    const fetchedAt = await writeCache(payload, cacheKey, property, stored)
    const knownFinal = stored.finalThrough
    await saveSettings(payload, {
      lastFetchAt: fetchedAt,
      lastFinalDate:
        knownFinal && knownFinal > previousFinal ? knownFinal : previousFinal || knownFinal,
      lastConnectionError: '',
    })
    return present(stored, fetchedAt, { fromCache: false, stale: false, message: null })
  })().finally(() => {
    if (inflightGsc.get(cacheKey) === promise) inflightGsc.delete(cacheKey)
  })
  inflightGsc.set(cacheKey, promise)
  return promise
}

export const loadGsc = async (
  payload: Payload,
  options: { preset: RangePreset; searchType: SearchType; mode: DashboardMode },
): Promise<{ report: GscReport; shouldRefresh: boolean }> => {
  const range = requestedRange(options.preset)
  const settings = await loadSettings(payload)
  const property = PREFERRED_PROPERTY
  const available = Array.isArray(settings.availableProperties) ? settings.availableProperties : []
  const known = available.some(
    (entry) =>
      entry &&
      typeof entry === 'object' &&
      (entry as { siteUrl?: string }).siteUrl === PREFERRED_PROPERTY,
  )

  const base = emptyReport(
    property,
    options.searchType,
    range.requestedStart,
    range.requestedEnd,
    range.historyClamped,
  )

  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return {
      report: present(base, null, {
        fromCache: false,
        stale: false,
        status: 'not_configured',
        message: 'Google Search Console credentials are not set. Connect them on SEO management.',
      }),
      shouldRefresh: false,
    }
  }

  if (!settings.googleConnected || !settings.googleRefreshToken) {
    return {
      report: present(base, settings.lastFetchAt || null, {
        fromCache: false,
        stale: false,
        status: 'not_connected',
        message:
          'Google Search Console is not connected. Connect it on SEO management. No performance numbers are shown until then.',
      }),
      shouldRefresh: false,
    }
  }

  if (!known) {
    return {
      report: present(base, settings.lastFetchAt || null, {
        fromCache: false,
        stale: false,
        status: 'property_unavailable',
        message: `The connected account does not include ${PREFERRED_PROPERTY}. Connect an account that has it. Nothing is queried until then.`,
      }),
      shouldRefresh: false,
    }
  }

  const cacheKey = cacheKeyFor(
    property,
    options.searchType,
    range.requestedStart,
    range.requestedEnd,
  )
  const cached = await readCache(payload, cacheKey)
  const force =
    options.mode.kind === 'export' || (options.mode.kind === 'background' && options.mode.force)
  const plan = gscRefreshPlan(cached?.fetchedAt, Date.now(), force)
  const refreshToken = settings.googleRefreshToken
  const pull = () =>
    fetchGsc(
      payload,
      cacheKey,
      property,
      options.searchType,
      range.requestedStart,
      range.requestedEnd,
      range.historyClamped,
      refreshToken,
      settings.lastFinalDate || '',
    )

  if (options.mode.kind === 'view' && cached?.report) {
    return { report: cachedReport(cached), shouldRefresh: plan !== 'fresh' }
  }

  if (options.mode.kind === 'background' && plan === 'fresh' && cached?.report) {
    return { report: cachedReport(cached), shouldRefresh: false }
  }

  try {
    return { report: await pull(), shouldRefresh: false }
  } catch (error) {
    return {
      report: await failureReport(payload, property, options.searchType, base, cached, error),
      shouldRefresh: false,
    }
  }
}

const readFiles = async (payload: Payload) => {
  const settings = await loadSettings(payload)
  return parseFileCheck(settings.fileCheck)
}

const writeFiles = async (payload: Payload) => {
  const results = await checkLiveFiles()
  const checkedAt = new Date().toISOString()
  await saveSettings(payload, { fileCheck: { checkedAt, results } })
  return { checkedAt, results }
}

const filesFor = async (
  payload: Payload,
  mode: DashboardMode,
): Promise<{
  files: { checkedAt: string; results: FileCheck[] } | null
  shouldRefresh: boolean
}> => {
  const stored = await readFiles(payload)
  const plan = fileRefreshPlan(stored?.checkedAt, Date.now())

  if (mode.kind === 'view') {
    return { files: stored, shouldRefresh: plan === 'refresh' }
  }

  if (mode.kind === 'export') {
    if (stored) return { files: stored, shouldRefresh: false }
    return { files: await writeFiles(payload), shouldRefresh: false }
  }

  if (plan === 'fresh' && stored) return { files: stored, shouldRefresh: false }
  return { files: await writeFiles(payload), shouldRefresh: false }
}

export const loadDashboard = async (
  payload: Payload,
  options: { preset: RangePreset; searchType: SearchType; mode: DashboardMode },
): Promise<DashboardData> => {
  const settings = await loadSettings(payload)
  const sections = sectionVisibility(settings)
  const wantsGsc = sections.showSearchConsole || sections.showTopArticles
  const wantsPosts =
    sections.showBlogCount ||
    sections.showKeywords ||
    sections.showJsonLd ||
    sections.showMissingSeo

  const [gscResult, filesResult, posts, pages, outreach] = await Promise.all([
    wantsGsc ? loadGsc(payload, options) : Promise.resolve({ report: null, shouldRefresh: false }),
    sections.showFiles
      ? filesFor(payload, options.mode)
      : Promise.resolve({ files: null, shouldRefresh: false }),
    wantsPosts ? loadPublishedPosts(payload) : Promise.resolve(null),
    sections.showMissingSeo ? loadPublishedPages(payload) : Promise.resolve(null),
    sections.showOutreach ? loadOutreach(payload) : Promise.resolve(null),
  ])

  const keywordSplit = posts && sections.showKeywords ? keywordLists(posts) : null
  const refresh: DashboardRefresh =
    options.mode.kind === 'view'
      ? { gsc: gscResult.shouldRefresh, files: filesResult.shouldRefresh }
      : noRefresh

  return {
    generatedAt: new Date().toISOString(),
    refresh,
    sections,
    gsc: gscResult.report,
    blogCount: posts && sections.showBlogCount ? blogCounts(posts) : null,
    keywords: keywordSplit ? keywordSplit.keywords : null,
    keywordsMissing: keywordSplit ? keywordSplit.keywordsMissing : null,
    jsonLd: posts && sections.showJsonLd ? jsonLdIssues(posts) : null,
    files: filesResult.files,
    missingSeo: posts && pages && sections.showMissingSeo ? missingSeo(posts, pages) : null,
    outreach,
  }
}
