'use client'

import Link from 'next/link'
import React, { useEffect, useRef, useState } from 'react'

import {
  countryLabel,
  deviceName,
  errorTone,
  FILE_STATE_LABELS,
  fileStateTone,
  impressionShare,
  sortByMetric,
  warningTone,
  type MetricSortKey,
  type SortDirection,
} from '@/lib/seo/display'
import { formatCtr, formatInt, formatPosition, formatWhen } from '@/lib/seo/format'
import {
  PRESET_LABELS,
  RANGE_PRESETS,
  SEARCH_TYPE_LABELS,
  SEARCH_TYPES,
  type DashboardData,
  type GscReport,
  type MetricRow,
  type RangePreset,
  type SearchType,
  type SitemapRow,
} from '@/lib/seo/types'

import { Badge } from './Badge'
import { MetricChart } from './MetricChart'
import { MetricTable } from './MetricTable'
import './styles/index.scss'

const requestKey = (preset: RangePreset, searchType: SearchType) => `${preset}|${searchType}`

const dashboardUrl = (preset: RangePreset, searchType: SearchType) => {
  const params = new URLSearchParams({ preset, type: searchType })
  return `/api/seo/dashboard?${params}`
}

const bannerClass = (gsc: GscReport) => {
  if (
    gsc.stale ||
    gsc.status === 'error' ||
    gsc.status === 'not_configured' ||
    gsc.status === 'not_connected' ||
    gsc.status === 'property_unavailable'
  ) {
    return 'seo-admin__banner seo-admin__banner--bad'
  }
  if (gsc.status === 'empty') return 'seo-admin__banner seo-admin__banner--warn'
  return 'seo-admin__banner seo-admin__banner--info'
}

function Skeleton({ lines = 5 }: { lines?: number }) {
  return (
    <div className="seo-admin__skeleton" aria-hidden="true">
      {Array.from({ length: lines }, (_, index) => (
        <span key={index} style={{ width: `${92 - (index % 4) * 14}%` }} />
      ))}
    </div>
  )
}

function StatSkeleton() {
  return (
    <div className="seo-admin__stats" aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="seo-admin__stat seo-admin__stat--ghost" />
      ))}
    </div>
  )
}

function DeviceTable({ rows }: { rows: MetricRow[] }) {
  const [sort, setSort] = useState<{ key: MetricSortKey; direction: SortDirection }>({
    key: 'impressions',
    direction: 'desc',
  })
  if (!rows.length) return <p className="seo-admin__note">No devices in this range.</p>
  const total = rows.reduce((sum, row) => sum + row.impressions, 0)
  const sorted = sortByMetric(rows, sort.key, sort.direction, (row) => deviceName(row.label))
  const toggle = (key: MetricSortKey) => {
    setSort((current) => {
      if (current.key !== key) return { key, direction: key === 'label' ? 'asc' : 'desc' }
      return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
    })
  }
  const columns: { key: MetricSortKey; label: string; numeric: boolean }[] = [
    { key: 'label', label: 'Device', numeric: false },
    { key: 'clicks', label: 'Clicks', numeric: true },
    { key: 'impressions', label: 'Impressions', numeric: true },
    { key: 'ctr', label: 'CTR', numeric: true },
    { key: 'position', label: 'Position', numeric: true },
  ]

  return (
    <div className="seo-admin__scroll">
      <table>
        <thead>
          <tr>
            {columns.map((column) => {
              const active = sort.key === column.key
              return (
                <th
                  key={column.key}
                  className={column.numeric ? 'seo-admin__num' : undefined}
                  aria-sort={
                    active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'
                  }
                >
                  <button
                    type="button"
                    className="seo-admin__sort"
                    onClick={() => toggle(column.key)}
                  >
                    {column.label}
                    {active ? (
                      <span aria-hidden="true">{sort.direction === 'asc' ? '↑' : '↓'}</span>
                    ) : null}
                  </button>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => {
            const share = impressionShare(row.impressions, total)
            return (
              <tr key={row.label}>
                <td>
                  <div className="seo-admin__device">
                    <div className="seo-admin__device-name">
                      <strong>{deviceName(row.label)}</strong>
                      <span>{share.toFixed(1)}% of impressions</span>
                    </div>
                    <div className="seo-admin__bar" aria-hidden="true">
                      <span style={{ width: `${Math.min(share, 100)}%` }} />
                    </div>
                  </div>
                </td>
                <td className="seo-admin__num seo-admin__num--clicks">{formatInt(row.clicks)}</td>
                <td className="seo-admin__num seo-admin__num--impressions">
                  {formatInt(row.impressions)}
                </td>
                <td className="seo-admin__num seo-admin__num--ctr">{formatCtr(row.ctr)}</td>
                <td className="seo-admin__num seo-admin__num--position">
                  {formatPosition(row.position)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function SitemapTable({ rows }: { rows: SitemapRow[] }) {
  const [sort, setSort] = useState<{
    key: 'path' | 'downloaded' | 'errors' | 'warnings'
    direction: SortDirection
  }>({
    key: 'errors',
    direction: 'desc',
  })
  const sorted = [...rows].sort((a, b) => {
    const factor = sort.direction === 'asc' ? 1 : -1
    if (sort.key === 'path') return a.path.localeCompare(b.path) * factor
    if (sort.key === 'downloaded')
      return (a.lastDownloaded || '').localeCompare(b.lastDownloaded || '') * factor
    return (a[sort.key] - b[sort.key]) * factor
  })
  const toggle = (key: typeof sort.key) => {
    setSort((current) => {
      if (current.key !== key) return { key, direction: key === 'path' ? 'asc' : 'desc' }
      return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
    })
  }
  const headers: { key: typeof sort.key; label: string; numeric: boolean }[] = [
    { key: 'path', label: 'Path', numeric: false },
    { key: 'downloaded', label: 'Last downloaded', numeric: false },
    { key: 'errors', label: 'Errors', numeric: true },
    { key: 'warnings', label: 'Warnings', numeric: true },
  ]

  return (
    <div className="seo-admin__scroll">
      <table>
        <thead>
          <tr>
            {headers.map((header) => {
              const active = sort.key === header.key
              return (
                <th
                  key={header.key}
                  className={header.numeric ? 'seo-admin__num' : undefined}
                  aria-sort={
                    active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'
                  }
                >
                  <button
                    type="button"
                    className="seo-admin__sort"
                    onClick={() => toggle(header.key)}
                  >
                    {header.label}
                    {active ? (
                      <span aria-hidden="true">{sort.direction === 'asc' ? '↑' : '↓'}</span>
                    ) : null}
                  </button>
                </th>
              )
            })}
            <th>Pending</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((sitemap) => (
            <tr
              key={sitemap.path}
              className={
                sitemap.errors > 0
                  ? 'seo-admin__row--bad'
                  : sitemap.warnings > 0
                    ? 'seo-admin__row--warn'
                    : undefined
              }
            >
              <td className="seo-admin__path">{sitemap.path}</td>
              <td>{sitemap.lastDownloaded ? formatWhen(sitemap.lastDownloaded) : '—'}</td>
              <td className="seo-admin__num">
                {sitemap.errors > 0 ? (
                  <Badge tone={errorTone(sitemap.errors)}>{formatInt(sitemap.errors)}</Badge>
                ) : (
                  <span className="seo-admin__quiet">0</span>
                )}
              </td>
              <td className="seo-admin__num">
                {sitemap.warnings > 0 ? (
                  <Badge tone={warningTone(sitemap.warnings)}>{formatInt(sitemap.warnings)}</Badge>
                ) : (
                  <span className="seo-admin__quiet">0</span>
                )}
              </td>
              <td>
                {sitemap.pending ? (
                  <Badge tone="info">Yes</Badge>
                ) : (
                  <span className="seo-admin__quiet">No</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function SeoDashboardClient() {
  const [preset, setPreset] = useState<RangePreset>('28')
  const [searchType, setSearchType] = useState<SearchType>('web')
  const [data, setData] = useState<DashboardData | null>(null)
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const flight = useRef<AbortController | null>(null)

  const refreshFromGoogle = () => {
    flight.current?.abort()
    const controller = new AbortController()
    flight.current = controller
    const key = requestKey(preset, searchType)
    setUpdating(true)
    setError(null)
    void fetch(`${dashboardUrl(preset, searchType)}&refresh=1&force=1`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then(async (response) => {
        if (controller.signal.aborted) return
        if (!response.ok) {
          setError('Google could not be reached. The numbers on screen are the stored report.')
          setUpdating(false)
          return
        }
        setData((await response.json()) as DashboardData)
        setLoadedKey(key)
        setUpdating(false)
      })
      .catch((fetchError: unknown) => {
        if (fetchError instanceof DOMException && fetchError.name === 'AbortError') return
        if (controller.signal.aborted) return
        setError('Google could not be reached. The numbers on screen are the stored report.')
        setUpdating(false)
      })
  }

  useEffect(() => {
    const controller = new AbortController()
    flight.current?.abort()
    flight.current = controller
    const key = requestKey(preset, searchType)

    const fail = (message: string) => {
      if (controller.signal.aborted) return
      setError(message)
      setUpdating(false)
    }

    const run = async () => {
      let painted = false
      try {
        const viewResponse = await fetch(dashboardUrl(preset, searchType), {
          credentials: 'include',
          signal: controller.signal,
        })
        if (controller.signal.aborted) return
        if (!viewResponse.ok) {
          fail(
            viewResponse.status === 401
              ? 'Sign in to the admin panel to view this page.'
              : 'The dashboard could not be loaded.',
          )
          return
        }
        const viewData = (await viewResponse.json()) as DashboardData
        if (controller.signal.aborted) return
        setData(viewData)
        setLoadedKey(key)
        painted = true
        if (!viewData.refresh.gsc && !viewData.refresh.files) return
        setUpdating(true)
        const refreshResponse = await fetch(`${dashboardUrl(preset, searchType)}&refresh=1`, {
          credentials: 'include',
          signal: controller.signal,
        })
        if (controller.signal.aborted) return
        if (!refreshResponse.ok) {
          fail(
            painted
              ? 'Google could not be reached. The numbers on screen are the stored report.'
              : 'The dashboard could not be loaded.',
          )
          return
        }
        setData((await refreshResponse.json()) as DashboardData)
        setLoadedKey(key)
        setUpdating(false)
      } catch (fetchError: unknown) {
        if (fetchError instanceof DOMException && fetchError.name === 'AbortError') return
        fail(
          painted
            ? 'Google could not be reached. The numbers on screen are the stored report.'
            : 'The dashboard could not be loaded.',
        )
      }
    }

    void run()
    return () => controller.abort()
  }, [preset, searchType])

  const key = requestKey(preset, searchType)
  const rangeReady = Boolean(data && loadedKey === key)
  const gsc = rangeReady ? data?.gsc : null
  const showChart = Boolean(
    gsc && (gsc.status === 'ready' || gsc.status === 'stale') && gsc.byDate.length > 0,
  )
  const exportQuery = `preset=${preset}&type=${searchType}`
  const sections = data?.sections

  const jump = [
    sections?.showSearchConsole ? ['performance', 'Performance'] : null,
    sections?.showSearchConsole && showChart ? ['queries', 'Queries'] : null,
    sections?.showSearchConsole && showChart ? ['countries', 'Countries'] : null,
    sections?.showSearchConsole && showChart ? ['devices', 'Devices'] : null,
    sections?.showSearchConsole && showChart ? ['sitemaps', 'Sitemaps'] : null,
    sections?.showTopArticles ? ['articles', 'Articles'] : null,
    sections?.showBlogCount ? ['blog-count', 'Blog count'] : null,
    sections?.showKeywords ? ['keywords', 'Keywords'] : null,
    sections?.showJsonLd ? ['jsonld', 'JSON-LD'] : null,
    sections?.showFiles ? ['files', 'Files'] : null,
    sections?.showMissingSeo ? ['missing', 'Missing SEO'] : null,
    sections?.showOutreach ? ['outreach', 'Outreach'] : null,
  ].filter((item): item is [string, string] => Boolean(item))

  const errorSitemaps = gsc?.sitemaps.filter((row) => row.errors > 0).length || 0

  return (
    <div className="seo-admin">
      <header className="seo-admin__mast">
        <p className="seo-admin__kicker">Search</p>
        <h1>SEO dashboard</h1>
        <p className="seo-admin__lede">
          Search Console dates are Pacific Time. Final numbers trail by a few days, and days Google
          has not published stay off the charts.
        </p>
      </header>

      <div className="seo-admin__toolbar">
        <label>
          Range
          <select
            value={preset}
            onChange={(event) => {
              setError(null)
              setUpdating(false)
              setPreset(event.target.value as RangePreset)
            }}
          >
            {RANGE_PRESETS.map((value) => (
              <option key={value} value={value}>
                {PRESET_LABELS[value]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Search type
          <select
            value={searchType}
            onChange={(event) => {
              setError(null)
              setUpdating(false)
              setSearchType(event.target.value as SearchType)
            }}
          >
            {SEARCH_TYPES.map((value) => (
              <option key={value} value={value}>
                {SEARCH_TYPE_LABELS[value]}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className={`btn btn--style-primary btn--size-medium${updating ? ' btn--disabled' : ''}`}
          onClick={refreshFromGoogle}
          disabled={updating}
        >
          Refresh from Google
        </button>
        <a
          className="btn btn--style-secondary btn--size-medium"
          href={`/api/seo/export?format=xlsx&${exportQuery}`}
        >
          Download Excel
        </a>
        <a
          className="btn btn--style-secondary btn--size-medium"
          href={`/api/seo/export?format=pdf&${exportQuery}`}
        >
          Download PDF
        </a>
        {updating && (
          <p className="seo-admin__status" role="status">
            Updating from Google…
          </p>
        )}
      </div>

      {error && <p className="seo-admin__banner seo-admin__banner--bad">{error}</p>}

      {data && jump.length > 0 && (
        <nav className="seo-admin__jump" aria-label="Dashboard sections">
          {jump.map(([id, label]) => (
            <a key={id} href={`#${id}`}>
              {label}
            </a>
          ))}
        </nav>
      )}

      {!data && (
        <section className="seo-admin__card" aria-busy="true">
          <h2>Search Console performance</h2>
          <StatSkeleton />
          <Skeleton lines={6} />
        </section>
      )}

      {sections?.showSearchConsole && data && !rangeReady && (
        <section className="seo-admin__card" id="performance" aria-busy="true">
          <h2>Search Console performance</h2>
          <StatSkeleton />
          <Skeleton lines={4} />
        </section>
      )}

      {sections?.showSearchConsole && gsc && (
        <section className="seo-admin__card" id="performance">
          <h2>Search Console performance</h2>
          <p className="seo-admin__note">
            {SEARCH_TYPE_LABELS[gsc.searchType]} search for {gsc.property}, {gsc.requestedStart} to{' '}
            {gsc.requestedEnd}. Fetched {formatWhen(gsc.fetchedAt)}.
          </p>
          {gsc.message && <p className={bannerClass(gsc)}>{gsc.message}</p>}
          {showChart && gsc.totals && (
            <div className="seo-admin__stats">
              <div className="seo-admin__stat seo-admin__stat--clicks">
                <span>Clicks</span>
                <strong>{formatInt(gsc.totals.clicks)}</strong>
              </div>
              <div className="seo-admin__stat seo-admin__stat--impressions">
                <span>Impressions</span>
                <strong>{formatInt(gsc.totals.impressions)}</strong>
              </div>
              <div className="seo-admin__stat seo-admin__stat--ctr">
                <span>CTR</span>
                <strong>{formatCtr(gsc.totals.ctr)}</strong>
              </div>
              <div className="seo-admin__stat seo-admin__stat--position">
                <span>Average position</span>
                <strong>{formatPosition(gsc.totals.position)}</strong>
              </div>
            </div>
          )}
          {showChart && !gsc.totals && (
            <p className="seo-admin__note">
              Search Console did not return a totals row for this range.
            </p>
          )}
          {showChart && (
            <div className="seo-admin__charts">
              <MetricChart
                tone="clicks"
                label="Clicks"
                format={formatInt}
                points={gsc.byDate.map((point) => ({ date: point.date, value: point.clicks }))}
              />
              <MetricChart
                tone="impressions"
                label="Impressions"
                format={formatInt}
                points={gsc.byDate.map((point) => ({ date: point.date, value: point.impressions }))}
              />
              <MetricChart
                tone="position"
                label="Position"
                format={(value) => value.toFixed(1)}
                points={gsc.byDate.map((point) => ({ date: point.date, value: point.position }))}
              />
            </div>
          )}
        </section>
      )}

      {sections?.showSearchConsole && showChart && gsc && (
        <>
          <section className="seo-admin__card" id="queries">
            <h2>Queries</h2>
            <p className="seo-admin__note">
              Top rows Google returned. Adding them up will not match the totals.
            </p>
            <MetricTable rows={gsc.queries} empty="No queries in this range." labelHeader="Query" />
          </section>
          <section className="seo-admin__card" id="countries">
            <h2>Countries</h2>
            <p className="seo-admin__note">Where the impressions were seen.</p>
            <MetricTable
              rows={gsc.countries}
              empty="No countries in this range."
              labelHeader="Country"
              labelOf={(row) => countryLabel(row.label)}
              renderLabel={(row) => countryLabel(row.label)}
            />
          </section>
          <section className="seo-admin__card" id="devices">
            <h2>Devices</h2>
            <p className="seo-admin__note">Share of impressions by device.</p>
            <DeviceTable rows={gsc.devices} />
          </section>
          <section className="seo-admin__card" id="sitemaps">
            <h2>Sitemaps Google has recorded</h2>
            <p className="seo-admin__note">
              Google’s list for this property, separate from the file on the site.
            </p>
            {gsc.sitemapError && (
              <p className="seo-admin__banner seo-admin__banner--warn">{gsc.sitemapError}</p>
            )}
            {errorSitemaps > 0 && (
              <p className="seo-admin__banner seo-admin__banner--bad">
                Google reported errors on {errorSitemaps} sitemap{errorSitemaps === 1 ? '' : 's'}.
              </p>
            )}
            {!gsc.sitemapError && !gsc.sitemaps.length && (
              <p className="seo-admin__note">Google has no sitemaps recorded for this property.</p>
            )}
            {gsc.sitemaps.length > 0 && <SitemapTable rows={gsc.sitemaps} />}
          </section>
        </>
      )}

      {sections?.showTopArticles && data && !rangeReady && (
        <section className="seo-admin__card" id="articles" aria-busy="true">
          <h2>Top performing articles</h2>
          <Skeleton lines={5} />
        </section>
      )}

      {sections?.showTopArticles && gsc && (
        <section className="seo-admin__card" id="articles">
          <h2>Top performing articles</h2>
          <p className="seo-admin__note">
            Article URLs among the top {gsc.pageRowLimit} pages for {gsc.requestedStart} to{' '}
            {gsc.finalThrough || gsc.requestedEnd}. This is not every article.
          </p>
          {gsc.highestClick && !gsc.highestClick.isArticle && (
            <p className="seo-admin__banner seo-admin__banner--info">
              Highest-click URL in this range is {gsc.highestClick.url} (
              {formatInt(gsc.highestClick.clicks)} clicks). The list below is only article URLs.
            </p>
          )}
          {!showChart && gsc.message && <p className="seo-admin__note">{gsc.message}</p>}
          {showChart && (
            <MetricTable
              rows={gsc.topArticles.map((article) => ({
                label: article.title,
                href: article.slug ? `/posts/${article.slug}` : undefined,
                clicks: article.clicks,
                impressions: article.impressions,
                ctr: article.ctr,
                position: article.position,
              }))}
              empty="No article URLs were in the top pages Google returned."
              labelHeader="Article"
            />
          )}
        </section>
      )}

      {data?.blogCount && (
        <section className="seo-admin__card" id="blog-count">
          <h2>Blog count per month</h2>
          <p className="seo-admin__note">
            Published in the CMS, by month. This is not search traffic.
          </p>
          {!data.blogCount.length && <p className="seo-admin__note">No published posts.</p>}
          {data.blogCount.length > 0 && <MonthTable months={data.blogCount} />}
        </section>
      )}

      {data?.keywords && data.keywordsMissing && (
        <section className="seo-admin__card" id="keywords">
          <h2>Keywords used in each blog</h2>
          <p className="seo-admin__note">
            Keywords saved on the post. These are not Search Console queries.
          </p>
          <div className="seo-admin__scroll">
            {data.keywords.map((post) => (
              <div className="seo-admin__keyword" key={post.id}>
                <Link href={`/admin/collections/posts/${post.id}`}>{post.title}</Link>
                <div className="seo-admin__chips">
                  {post.keywords.map((keyword) => (
                    <span className="seo-admin__chip" key={keyword}>
                      {keyword}
                    </span>
                  ))}
                </div>
              </div>
            ))}
            {data.keywordsMissing.length > 0 && (
              <>
                <h3>No keywords saved</h3>
                <ul className="seo-admin__missing">
                  {data.keywordsMissing.map((post) => (
                    <li key={post.id}>
                      <Link href={`/admin/collections/posts/${post.id}`}>{post.title}</Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>
      )}

      {data?.jsonLd && (
        <section className="seo-admin__card" id="jsonld">
          <h2>JSON-LD schema</h2>
          <p className="seo-admin__note">
            Published posts missing a recommended NewsArticle field. This is not a Google
            validation.
          </p>
          {!data.jsonLd.length && (
            <p className="seo-admin__note">No published posts are missing these fields.</p>
          )}
          {data.jsonLd.length > 0 && (
            <>
              <p className="seo-admin__banner seo-admin__banner--warn">
                {data.jsonLd.length} post{data.jsonLd.length === 1 ? '' : 's'} missing a recommended
                field.
              </p>
              <div className="seo-admin__scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Post</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.jsonLd.map((post) => (
                      <tr key={post.id} className="seo-admin__row--warn">
                        <td>
                          <Link href={`/admin/collections/posts/${post.id}`}>{post.title}</Link>
                        </td>
                        <td>{post.issues.join(' ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}

      {sections?.showFiles && data && !data.files && (
        <section className="seo-admin__card" id="files" aria-busy="true">
          <h2>Files on the live site</h2>
          <Skeleton lines={4} />
        </section>
      )}

      {data?.files && (
        <section className="seo-admin__card" id="files">
          <h2>Files on the live site</h2>
          <p className="seo-admin__note">
            Checked on https://techdossier.org at {formatWhen(data.files.checkedAt)}. Unreachable is
            not the same as missing.
          </p>
          <table>
            <thead>
              <tr>
                <th>URL</th>
                <th>State</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {data.files.results.map((file) => (
                <tr
                  key={file.url}
                  className={
                    file.state === 'missing'
                      ? 'seo-admin__row--bad'
                      : file.state === 'unexpected' || file.state === 'unreachable'
                        ? 'seo-admin__row--warn'
                        : undefined
                  }
                >
                  <td className="seo-admin__path">{file.url}</td>
                  <td>
                    <Badge tone={fileStateTone(file.state)}>{FILE_STATE_LABELS[file.state]}</Badge>
                  </td>
                  <td>{file.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {data?.missingSeo && (
        <section className="seo-admin__card" id="missing">
          <h2>SEO fields not filled</h2>
          <p className="seo-admin__note">
            Published posts and pages missing a meta title, description, or image.
          </p>
          {!data.missingSeo.length && <p className="seo-admin__note">None.</p>}
          {data.missingSeo.length > 0 && (
            <>
              <p className="seo-admin__banner seo-admin__banner--warn">
                {data.missingSeo.length} document{data.missingSeo.length === 1 ? '' : 's'} still
                missing a field.
              </p>
              <div className="seo-admin__scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Document</th>
                      <th>Missing</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.missingSeo.map((row) => (
                      <tr key={`${row.collection}-${row.id}`} className="seo-admin__row--warn">
                        <td>
                          <Link href={`/admin/collections/${row.collection}/${row.id}`}>
                            {row.title}
                          </Link>
                        </td>
                        <td>
                          {row.missing.map((field) => (
                            <Badge tone="warn" key={field}>
                              {field}
                            </Badge>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}

      {data?.outreach && (
        <section className="seo-admin__card" id="outreach">
          <h2>Outreach</h2>
          <p className="seo-admin__note">
            Logged by hand. {data.outreach.total} {data.outreach.total === 1 ? 'entry' : 'entries'}.
            New entries are logged on SEO management.
          </p>
          {!data.outreach.rows.length && <p className="seo-admin__note">No outreach logged.</p>}
          {data.outreach.rows.length > 0 && (
            <div className="seo-admin__scroll">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Platform</th>
                    <th>Linked post</th>
                    <th>Posted URL</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {data.outreach.rows.map((row) => (
                    <tr key={row.id}>
                      <td>{row.date || '—'}</td>
                      <td>
                        <Badge tone="info">{row.platformLabel}</Badge>
                      </td>
                      <td>{row.linkedTitle || '—'}</td>
                      <td className="seo-admin__path">
                        {row.postedUrl.startsWith('http') ? (
                          <a href={row.postedUrl} target="_blank" rel="noreferrer">
                            {row.postedUrl}
                          </a>
                        ) : (
                          row.postedUrl
                        )}
                      </td>
                      <td>{row.notes || ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  )
}

function MonthTable({ months }: { months: { month: string; label: string; count: number }[] }) {
  const max = Math.max(...months.map((month) => month.count), 1)
  return (
    <table>
      <thead>
        <tr>
          <th>Month</th>
          <th className="seo-admin__num">Posts</th>
        </tr>
      </thead>
      <tbody>
        {months.map((month) => (
          <tr key={month.month}>
            <td>
              <div className="seo-admin__device">
                <strong>{month.label}</strong>
                <div className="seo-admin__bar seo-admin__bar--teal" aria-hidden="true">
                  <span style={{ width: `${(month.count / max) * 100}%` }} />
                </div>
              </div>
            </td>
            <td className="seo-admin__num seo-admin__num--clicks">{month.count}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
