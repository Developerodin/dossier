import { describe, expect, it } from 'vitest'

import {
  countryLabel,
  errorTone,
  fileStateTone,
  sortByMetric,
  warningTone,
} from '@/lib/seo/display'
import { fileRefreshPlan, gscRefreshPlan } from '@/lib/seo/refreshPlan'
import { FILE_CACHE_MS, GSC_REFRESH_MIN_MS } from '@/lib/seo/types'

const at = (now: number, age: number) => new Date(now - age).toISOString()

describe('Search Console refresh plan', () => {
  const now = Date.parse('2026-12-01T12:00:00.000Z')

  it('treats a missing fetch as missing until a caller forces it', () => {
    expect(gscRefreshPlan(null, now, false)).toBe('missing')
    expect(gscRefreshPlan('not-a-date', now, false)).toBe('missing')
    expect(gscRefreshPlan(null, now, true)).toBe('refresh')
  })

  it('keeps a fetch from the last two minutes', () => {
    expect(gscRefreshPlan(at(now, GSC_REFRESH_MIN_MS - 1), now, false)).toBe('fresh')
  })

  it('refreshes once the fetch is two minutes old', () => {
    expect(gscRefreshPlan(at(now, GSC_REFRESH_MIN_MS), now, false)).toBe('refresh')
    expect(gscRefreshPlan(at(now, GSC_REFRESH_MIN_MS + 1), now, false)).toBe('refresh')
  })

  it('lets a forced refresh bypass a fresh fetch', () => {
    expect(gscRefreshPlan(at(now, 1_000), now, true)).toBe('refresh')
  })
})

describe('live file refresh plan', () => {
  const now = Date.parse('2026-12-01T12:00:00.000Z')

  it('rechecks when nothing is stored', () => {
    expect(fileRefreshPlan(null, now)).toBe('refresh')
    expect(fileRefreshPlan('not-a-date', now)).toBe('refresh')
  })

  it('keeps a check from the last hour', () => {
    expect(fileRefreshPlan(at(now, FILE_CACHE_MS - 1), now)).toBe('fresh')
  })

  it('rechecks once the stored check is an hour old', () => {
    expect(fileRefreshPlan(at(now, FILE_CACHE_MS), now)).toBe('refresh')
  })
})

describe('dashboard display', () => {
  const rows = [
    { label: 'b', clicks: 1, impressions: 10, ctr: 0.1, position: 8 },
    { label: 'a', clicks: 5, impressions: 2, ctr: 0.4, position: 3 },
  ]

  it('sorts metric rows by the chosen column', () => {
    expect(
      sortByMetric(rows, 'clicks', 'desc', (row) => row.label).map((row) => row.label),
    ).toEqual(['a', 'b'])
    expect(sortByMetric(rows, 'label', 'asc', (row) => row.label).map((row) => row.label)).toEqual([
      'a',
      'b',
    ])
    expect(
      sortByMetric(rows, 'position', 'asc', (row) => row.label).map((row) => row.label),
    ).toEqual(['a', 'b'])
  })

  it('does not mutate the source rows', () => {
    const source = [...rows]
    sortByMetric(source, 'clicks', 'asc', (row) => row.label)
    expect(source.map((row) => row.label)).toEqual(['b', 'a'])
  })

  it('colors sitemap problems and file states', () => {
    expect(errorTone(175)).toBe('bad')
    expect(errorTone(0)).toBe('neutral')
    expect(warningTone(2)).toBe('warn')
    expect(warningTone(0)).toBe('neutral')
    expect(fileStateTone('present')).toBe('good')
    expect(fileStateTone('missing')).toBe('bad')
    expect(fileStateTone('unreachable')).toBe('warn')
    expect(fileStateTone('redirected')).toBe('info')
    expect(fileStateTone('unexpected')).toBe('warn')
  })

  it('turns a Search Console country code into a name', () => {
    expect(countryLabel('usa')).toBe('United States')
    expect(countryLabel('ind')).toBe('India')
    expect(countryLabel('zzz')).toBe('zzz')
  })
})
