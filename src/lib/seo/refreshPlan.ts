import { FILE_CACHE_MS, GSC_REFRESH_MIN_MS } from './types'

export type GscPlan = 'fresh' | 'refresh' | 'missing'
export type FilePlan = 'fresh' | 'refresh'

const parsedTime = (value: string | null | undefined) => {
  if (!value) return null
  const time = new Date(value).getTime()
  return Number.isNaN(time) ? null : time
}

/** `force` is the Refresh button and the Excel/PDF download. */
export const gscRefreshPlan = (
  fetchedAt: string | null | undefined,
  now: number,
  force: boolean,
): GscPlan => {
  if (force) return 'refresh'
  const fetched = parsedTime(fetchedAt)
  if (fetched == null) return 'missing'
  if (now - fetched < GSC_REFRESH_MIN_MS) return 'fresh'
  return 'refresh'
}

export const fileRefreshPlan = (checkedAt: string | null | undefined, now: number): FilePlan => {
  const checked = parsedTime(checkedAt)
  if (checked == null) return 'refresh'
  if (now - checked < FILE_CACHE_MS) return 'fresh'
  return 'refresh'
}
