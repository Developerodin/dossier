import { countryName } from './countries'
import type { FileState } from './types'

export type BadgeTone = 'good' | 'warn' | 'bad' | 'info' | 'neutral'

export type MetricSortKey = 'label' | 'clicks' | 'impressions' | 'ctr' | 'position'

export type SortDirection = 'asc' | 'desc'

type MetricLike = {
  clicks: number
  impressions: number
  ctr: number
  position: number
}

export const sortByMetric = <T extends MetricLike>(
  rows: readonly T[],
  key: MetricSortKey,
  direction: SortDirection,
  labelOf: (row: T) => string,
): T[] => {
  const factor = direction === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    if (key === 'label') return labelOf(a).localeCompare(labelOf(b)) * factor
    const delta = a[key] - b[key]
    if (delta !== 0) return delta * factor
    return labelOf(a).localeCompare(labelOf(b))
  })
}

export const errorTone = (count: number): BadgeTone => (count > 0 ? 'bad' : 'neutral')

export const warningTone = (count: number): BadgeTone => (count > 0 ? 'warn' : 'neutral')

export const fileStateTone = (state: FileState): BadgeTone => {
  if (state === 'present') return 'good'
  if (state === 'missing') return 'bad'
  if (state === 'redirected') return 'info'
  if (state === 'unexpected' || state === 'unreachable') return 'warn'
  return 'neutral'
}

export const FILE_STATE_LABELS: Record<FileState, string> = {
  present: 'Present',
  redirected: 'Redirected',
  missing: 'Missing',
  unexpected: 'Unexpected',
  unreachable: 'Unreachable',
}

export const deviceName = (code: string) => {
  const key = code.toLowerCase()
  if (key === 'desktop') return 'Desktop'
  if (key === 'mobile') return 'Mobile'
  if (key === 'tablet') return 'Tablet'
  return code
}

export const countryLabel = (code: string) => countryName(code)

export const impressionShare = (impressions: number, total: number) => {
  if (!total) return 0
  return (impressions / total) * 100
}
