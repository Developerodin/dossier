export const PREFERRED_PROPERTY = 'sc-domain:techdossier.org'
export const SITE_ORIGIN = 'https://techdossier.org'
export const PACIFIC = 'America/Los_Angeles'
export const GSC_REFRESH_MIN_MS = 2 * 60 * 1000
export const FILE_CACHE_MS = 60 * 60 * 1000
export const PAGE_ROW_LIMIT = 50
export const TOP_ROW_LIMIT = 25

export const SEARCH_TYPES = ['web', 'image', 'video', 'news', 'discover', 'googleNews'] as const
export type SearchType = (typeof SEARCH_TYPES)[number]

export const RANGE_PRESETS = ['7', '28', '90', '16m'] as const
export type RangePreset = (typeof RANGE_PRESETS)[number]

export const SECTION_KEYS = [
  'showSearchConsole',
  'showTopArticles',
  'showBlogCount',
  'showKeywords',
  'showJsonLd',
  'showFiles',
  'showMissingSeo',
  'showOutreach',
] as const

export type SectionKey = (typeof SECTION_KEYS)[number]

export type SectionVisibility = Record<SectionKey, boolean>

export type SearchProperty = {
  siteUrl: string
  permissionLevel: string
}

export type MetricRow = {
  label: string
  clicks: number
  impressions: number
  ctr: number
  position: number
}

export type DatePoint = {
  date: string
  clicks: number
  impressions: number
  ctr: number | null
  position: number | null
}

export type Totals = {
  clicks: number
  impressions: number
  ctr: number
  position: number
}

export type SitemapRow = {
  path: string
  lastDownloaded: string | null
  errors: number
  warnings: number
  pending: boolean
}

export type ArticleRow = {
  title: string
  slug: string | null
  url: string
  clicks: number
  impressions: number
  ctr: number
  position: number
}

export type GscStatus =
  | 'not_configured'
  | 'not_connected'
  | 'property_unavailable'
  | 'empty'
  | 'ready'
  | 'stale'
  | 'error'

export type GscReport = {
  status: GscStatus
  message: string | null
  property: string
  searchType: SearchType
  requestedStart: string
  requestedEnd: string
  finalThrough: string | null
  unpublished: { from: string; to: string } | null
  historyClamped: boolean
  fetchedAt: string | null
  fromCache: boolean
  stale: boolean
  totals: Totals | null
  byDate: DatePoint[]
  queries: MetricRow[]
  countries: MetricRow[]
  devices: MetricRow[]
  sitemaps: SitemapRow[]
  sitemapError: string | null
  topArticles: ArticleRow[]
  highestClick: { url: string; clicks: number; isArticle: boolean } | null
  pageRowLimit: number
}

export type MonthCount = {
  month: string
  label: string
  count: number
}

export type KeywordPost = {
  id: number
  title: string
  slug: string
  keywords: string[]
}

export type JsonLdIssue = {
  id: number
  title: string
  slug: string
  issues: string[]
}

export type FileState = 'present' | 'redirected' | 'missing' | 'unexpected' | 'unreachable'

export type FileCheck = {
  path: string
  url: string
  state: FileState
  detail: string
}

export type MissingSeoRow = {
  collection: 'posts' | 'pages'
  id: number
  title: string
  slug: string
  missing: string[]
}

export type OutreachRow = {
  id: number
  platform: string
  platformLabel: string
  date: string | null
  postedUrl: string
  notes: string | null
  linkedTitle: string | null
  linkedSlug: string | null
}

export type DashboardRefresh = {
  gsc: boolean
  files: boolean
}

export type DashboardData = {
  generatedAt: string
  refresh: DashboardRefresh
  sections: SectionVisibility
  gsc: GscReport | null
  blogCount: MonthCount[] | null
  keywords: KeywordPost[] | null
  keywordsMissing: KeywordPost[] | null
  jsonLd: JsonLdIssue[] | null
  files: { checkedAt: string; results: FileCheck[] } | null
  missingSeo: MissingSeoRow[] | null
  outreach: { total: number; rows: OutreachRow[] } | null
}

export type PublicSettings = {
  configured: boolean
  connected: boolean
  connectedAt: string | null
  selectedProperty: string
  availableProperties: SearchProperty[]
  preferredProperty: string
  propertyReady: boolean
  lastFetchAt: string | null
  lastFinalDate: string | null
  lastConnectionError: string | null
  sections: SectionVisibility
}

export const SEARCH_TYPE_LABELS: Record<SearchType, string> = {
  web: 'Web',
  image: 'Image',
  video: 'Video',
  news: 'News',
  discover: 'Discover',
  googleNews: 'Google News',
}

export const PLATFORM_LABELS: Record<string, string> = {
  tumblr: 'Tumblr',
  forum: 'Forum discussion',
  pinterest: 'Pinterest',
  linkedin: 'LinkedIn',
  facebook: 'Facebook',
  instagram: 'Instagram',
  youtube: 'YouTube',
  other: 'Other',
}

export const PRESET_LABELS: Record<RangePreset, string> = {
  '7': '7 days',
  '28': '28 days',
  '90': '90 days',
  '16m': '16 months',
}
